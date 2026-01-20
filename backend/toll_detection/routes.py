from flask import Blueprint, request, jsonify, send_file, current_app, send_from_directory
from flask_socketio import emit, SocketIO
import os
from datetime import datetime, timedelta
import uuid
import cv2
import threading
import time
import json
import base64
import logging
from .detection import EnhancedTollDetectionSystem
from .models import db, VehicleDetection, Anomaly, SystemSettings, VideoProcessingJob

logger = logging.getLogger(__name__)

# Create blueprint
toll_bp = Blueprint('toll', __name__)

# Global instances
detection_system = None
processing_threads = {}
video_capture = None
socketio = None

def init_socketio(sio):
    """Initialize socketio instance"""
    global socketio
    socketio = sio

def get_detection_system():
    """Get or create detection system instance with proper config"""
    global detection_system
    if detection_system is None:
        # Extract relevant config values from Flask app config
        config_dict = {
            'CONFIDENCE_THRESHOLD': current_app.config.get('CONFIDENCE_THRESHOLD', 0.4),
            'TRACKING_IOU_THRESHOLD': current_app.config.get('TRACKING_IOU_THRESHOLD', 0.3),
            'TOLL_RATES': current_app.config.get('TOLL_RATES', {
                'motorcycle': 20,
                'bicycle': 10,
                'car': 80,
                'truck': 200,
                'bus': 150,
                'other': 150
            }),
            'VEHICLE_CLASSES': current_app.config.get('VEHICLE_CLASSES', {
                0: 'person',
                1: 'bicycle',
                2: 'car',
                3: 'motorcycle',
                5: 'bus',
                7: 'truck'
            })
        }
        detection_system = EnhancedTollDetectionSystem(config_dict)
        logger.info("Detection system initialized with config")
    return detection_system

@toll_bp.route('/api/upload', methods=['POST'])
def upload_video():
    """Upload video for processing"""
    try:
        if 'video' not in request.files:
            return jsonify({'error': 'No video file provided'}), 400
        
        video_file = request.files['video']
        if video_file.filename == '':
            return jsonify({'error': 'No selected file'}), 400
        
        # Validate file extension
        allowed_extensions = current_app.config.get('ALLOWED_VIDEO_EXTENSIONS', {'mp4', 'avi', 'mov', 'mkv', 'webm'})
        file_ext = video_file.filename.split('.')[-1].lower()
        if '.' not in video_file.filename or file_ext not in allowed_extensions:
            return jsonify({'error': f'Invalid file type. Allowed: {", ".join(allowed_extensions)}'}), 400
        
        # Save video
        video_id = str(uuid.uuid4())
        filename = f"{video_id}_{video_file.filename}"
        upload_folder = current_app.config.get('UPLOAD_FOLDER', 'uploads')
        filepath = os.path.join(upload_folder, filename)
        
        # Ensure upload directory exists
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        video_file.save(filepath)
        
        # Validate video file
        cap = cv2.VideoCapture(filepath)
        if not cap.isOpened():
            os.remove(filepath)
            return jsonify({'error': 'Invalid video file'}), 400
        cap.release()
        
        # Create processing job
        job = VideoProcessingJob(
            video_path=filepath,
            status='pending'
        )
        db.session.add(job)
        db.session.commit()
        
        return jsonify({
            'video_id': video_id,
            'job_id': job.id,
            'filename': filename,
            'message': 'Video uploaded successfully'
        }), 200
        
    except Exception as e:
        logger.error(f"Upload error: {str(e)}")
        return jsonify({'error': str(e)}), 500

def process_video_worker(app, job_id, video_path):
    """Worker function to process video in background"""
    # Use the Flask app context passed from the main thread
    with app.app_context():
        try:
            job = VideoProcessingJob.query.get(job_id)
            if not job:
                logger.error(f"Job {job_id} not found")
                return
            
            job.status = 'processing'
            job.started_at = datetime.utcnow()
            db.session.commit()
            
            detection_system = get_detection_system()
            cap = cv2.VideoCapture(video_path)
            
            if not cap.isOpened():
                job.status = 'failed'
                job.error_message = 'Cannot open video file'
                db.session.commit()
                return
            
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            fps = cap.get(cv2.CAP_PROP_FPS)
            
            logger.info(f"Processing video: {total_frames} frames, {fps} FPS")
            
            frame_count = 0
            results = []
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                # Process frame
                processed_frame, detections = detection_system.process_frame(frame, frame_count)
                
                # Save processed frame
                processed_folder = current_app.config.get('PROCESSED_FOLDER', 'processed')
                frame_filename = save_processed_frame(processed_frame, processed_folder, str(job_id), frame_count)
                
                # Collect results
                for det in detections:
                    results.append({
                        'frame': frame_count,
                        'detection': det,
                        'frame_path': frame_filename
                    })
                
                frame_count += 1
                job.progress = (frame_count / total_frames) * 100 if total_frames > 0 else 0
                db.session.commit()
                
                # Emit progress via WebSocket
                if socketio:
                    socketio.emit('processing_progress', {
                        'job_id': job_id,
                        'progress': job.progress,
                        'frame': frame_count,
                        'total_frames': total_frames
                    })
                
                # Limit processing speed
                time.sleep(0.03)  # ~30 FPS processing
            
            cap.release()
            
            # Update job status
            job.status = 'completed'
            job.completed_at = datetime.utcnow()
            job.result = {
                'total_frames': frame_count,
                'total_vehicles': len(results),
                'total_revenue': detection_system.revenue_counter,
                'anomalies': detection_system.detected_anomalies
            }
            db.session.commit()
            
            logger.info(f"Video processing completed: {job_id}")
            
        except Exception as e:
            logger.error(f"Error processing video: {str(e)}")
            try:
                job = VideoProcessingJob.query.get(job_id)
                if job:
                    job.status = 'failed'
                    job.error_message = str(e)
                    db.session.commit()
            except:
                pass
            
            if socketio:
                socketio.emit('processing_error', {'job_id': job_id, 'error': str(e)})

def save_processed_frame(frame, processed_folder, video_id, frame_number):
    """Save processed frame for later reference"""
    folder = os.path.join(processed_folder, video_id)
    os.makedirs(folder, exist_ok=True)
    
    filename = os.path.join(folder, f"frame_{frame_number:06d}.jpg")
    cv2.imwrite(filename, frame)
    
    return filename

@toll_bp.route('/api/process', methods=['POST'])
def process_video():
    """Process uploaded video"""
    try:
        data = request.json
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        job_id = data.get('job_id')
        if not job_id:
            return jsonify({'error': 'Job ID required'}), 400
        
        job = VideoProcessingJob.query.get(job_id)
        if not job:
            return jsonify({'error': 'Job not found'}), 404
        
        # Get the Flask app instance from current_app
        from flask import current_app
        
        # Start processing in background thread
        thread = threading.Thread(
            target=process_video_worker,
            args=(current_app._get_current_object(), job_id, job.video_path),
            daemon=True
        )
        thread.start()
        processing_threads[job_id] = thread
        
        return jsonify({
            'message': 'Processing started',
            'job_id': job_id,
            'status': 'processing'
        }), 200
        
    except Exception as e:
        logger.error(f"Process error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@toll_bp.route('/api/statistics', methods=['GET'])
def get_statistics():
    """Get current statistics"""
    try:
        detection_system = get_detection_system()
        stats = detection_system.get_statistics()
        
        # Get database statistics
        total_vehicles = VehicleDetection.query.count()
        total_revenue = db.session.query(db.func.sum(VehicleDetection.toll_amount)).scalar() or 0
        total_anomalies = Anomaly.query.filter_by(resolved=False).count()
        
        stats.update({
            'db_total_vehicles': total_vehicles,
            'db_total_revenue': total_revenue,
            'db_total_anomalies': total_anomalies,
            'timestamp': datetime.utcnow().isoformat()
        })
        
        return jsonify(stats), 200
        
    except Exception as e:
        logger.error(f"Statistics error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@toll_bp.route('/api/anomalies', methods=['GET'])
def get_anomalies():
    """Get detected anomalies"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        resolved = request.args.get('resolved', type=str)
        
        query = Anomaly.query
        
        if resolved:
            if resolved.lower() == 'true':
                query = query.filter_by(resolved=True)
            elif resolved.lower() == 'false':
                query = query.filter_by(resolved=False)
        
        query = query.order_by(Anomaly.timestamp.desc())
        
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        anomalies = []
        for anomaly in pagination.items:
            anomalies.append({
                'id': anomaly.id,
                'vehicle_id': anomaly.vehicle_id,
                'anomaly_type': anomaly.anomaly_type,
                'description': anomaly.description,
                'timestamp': anomaly.timestamp.isoformat() if anomaly.timestamp else None,
                'resolved': anomaly.resolved,
                'resolved_at': anomaly.resolved_at.isoformat() if anomaly.resolved_at else None,
                'lane': anomaly.lane,
                'confidence': anomaly.confidence
            })
        
        return jsonify({
            'anomalies': anomalies,
            'total': pagination.total,
            'pages': pagination.pages,
            'page': page,
            'per_page': per_page,
            'has_next': pagination.has_next,
            'has_prev': pagination.has_prev
        }), 200
        
    except Exception as e:
        logger.error(f"Anomalies error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@toll_bp.route('/api/settings', methods=['GET', 'POST'])
def manage_settings():
    """Get or update system settings"""
    try:
        if request.method == 'GET':
            settings = SystemSettings.query.all()
            settings_dict = {}
            for setting in settings:
                # Convert value based on data_type
                if setting.data_type == 'int':
                    value = int(setting.value) if setting.value else 0
                elif setting.data_type == 'float':
                    value = float(setting.value) if setting.value else 0.0
                elif setting.data_type == 'bool':
                    value = setting.value.lower() == 'true' if setting.value else False
                elif setting.data_type == 'json':
                    value = json.loads(setting.value) if setting.value else {}
                else:
                    value = setting.value
                
                settings_dict[setting.key] = value
            
            # Merge with default config
            default_settings = {
                'toll_rates': current_app.config.get('TOLL_RATES', {}),
                'confidence_threshold': current_app.config.get('CONFIDENCE_THRESHOLD', 0.4),
                'tracking_iou_threshold': current_app.config.get('TRACKING_IOU_THRESHOLD', 0.3),
                'vehicle_classes': current_app.config.get('VEHICLE_CLASSES', {})
            }
            
            settings_dict.update(default_settings)
            
            return jsonify(settings_dict), 200
        
        else:  # POST
            data = request.json
            
            if not data:
                return jsonify({'error': 'No data provided'}), 400
            
            for key, value in data.items():
                setting = SystemSettings.query.filter_by(key=key).first()
                
                if not setting:
                    # Determine data type
                    if isinstance(value, bool):
                        data_type = 'bool'
                    elif isinstance(value, int):
                        data_type = 'int'
                    elif isinstance(value, float):
                        data_type = 'float'
                    elif isinstance(value, dict) or isinstance(value, list):
                        data_type = 'json'
                        value = json.dumps(value)
                    else:
                        data_type = 'string'
                    
                    setting = SystemSettings(
                        key=key,
                        value=str(value),
                        data_type=data_type,
                        category='user'
                    )
                    db.session.add(setting)
                else:
                    if setting.data_type == 'json':
                        setting.value = json.dumps(value)
                    else:
                        setting.value = str(value)
                
                setting.updated_at = datetime.utcnow()
            
            db.session.commit()
            
            return jsonify({'message': 'Settings updated successfully'}), 200
            
    except Exception as e:
        logger.error(f"Settings error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@toll_bp.route('/api/reset', methods=['POST'])
def reset_counters():
    """Reset all counters"""
    try:
        detection_system = get_detection_system()
        detection_system.reset_counters()
        
        return jsonify({'message': 'Counters reset successfully'}), 200
    except Exception as e:
        logger.error(f"Reset error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@toll_bp.route('/api/live/start', methods=['POST'])
def start_live_feed():
    """Start live camera feed"""
    global video_capture
    
    try:
        data = request.json or {}
        camera_source = data.get('camera_source', 0)
        
        # Stop existing feed
        if video_capture is not None:
            video_capture.release()
            video_capture = None
        
        # Start new feed
        if isinstance(camera_source, int) or camera_source.isdigit():
            video_capture = cv2.VideoCapture(int(camera_source))
        else:
            video_capture = cv2.VideoCapture(camera_source)
        
        if not video_capture.isOpened():
            return jsonify({'error': f'Cannot open camera source: {camera_source}'}), 500
        
        # Start processing thread with app context
        def live_feed_worker():
            # Create a new app context for this thread
            with current_app.app_context():
                try:
                    detection_system = get_detection_system()
                    
                    while video_capture is not None and video_capture.isOpened():
                        ret, frame = video_capture.read()
                        if not ret:
                            break
                        
                        # Resize frame for processing
                        frame = cv2.resize(frame, (640, 480))
                        
                        # Process frame
                        processed_frame, detections = detection_system.process_frame(frame)
                        
                        # Encode frame for WebSocket
                        _, buffer = cv2.imencode('.jpg', processed_frame, 
                                               [cv2.IMWRITE_JPEG_QUALITY, 70])
                        encoded_frame = base64.b64encode(buffer).decode('utf-8')
                        
                        # Emit via WebSocket
                        if socketio:
                            socketio.emit('video_frame', {
                                'frame': encoded_frame,
                                'detections': detections,
                                'stats': detection_system.get_statistics(),
                                'timestamp': datetime.utcnow().isoformat()
                            })
                        
                        # Control FPS
                        time.sleep(1/30)  # 30 FPS
                        
                except Exception as e:
                    logger.error(f"Live feed worker error: {e}")
        
        thread = threading.Thread(target=live_feed_worker, daemon=True)
        thread.start()
        
        return jsonify({
            'message': 'Live feed started',
            'camera_source': camera_source
        }), 200
        
    except Exception as e:
        logger.error(f"Start live error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@toll_bp.route('/api/live/stop', methods=['POST'])
def stop_live_feed():
    """Stop live camera feed"""
    global video_capture
    
    try:
        if video_capture is not None:
            video_capture.release()
            video_capture = None
        
        return jsonify({'message': 'Live feed stopped'}), 200
        
    except Exception as e:
        logger.error(f"Stop live error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@toll_bp.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat(),
        'detection_system_initialized': detection_system is not None,
        'upload_folder': current_app.config.get('UPLOAD_FOLDER'),
        'processed_folder': current_app.config.get('PROCESSED_FOLDER')
    }), 200

# WebSocket event handlers
def handle_connect():
    """Handle WebSocket connection"""
    logger.info('Client connected')
    emit('connected', {
        'message': 'Connected to Toll System',
        'timestamp': datetime.utcnow().isoformat()
    })

def handle_disconnect():
    """Handle WebSocket disconnection"""
    logger.info('Client disconnected')

def handle_request_statistics():
    """Handle statistics request via WebSocket"""
    detection_system = get_detection_system()
    stats = detection_system.get_statistics()
    emit('statistics_update', stats)

def handle_reset_request():
    """Handle reset request via WebSocket"""
    detection_system = get_detection_system()
    detection_system.reset_counters()
    emit('reset_confirmation', {'message': 'Counters reset'})

def handle_start_live(data):
    """Handle start live feed request via WebSocket"""
    camera_source = data.get('camera_source', 0)
    # This would trigger the live feed via HTTP API
    return jsonify({'message': 'Use HTTP API for live feed'})

# Register WebSocket events
def register_socket_events(sio):
    """Register WebSocket event handlers"""
    global socketio
    socketio = sio
    
    sio.on_event('connect', handle_connect)
    sio.on_event('disconnect', handle_disconnect)
    sio.on_event('request_statistics', handle_request_statistics)
    sio.on_event('reset_counters', handle_reset_request)
    sio.on_event('start_live', handle_start_live)