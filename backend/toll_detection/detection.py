import cv2
import numpy as np
import time
from datetime import datetime
import os
import json
from pathlib import Path
from collections import defaultdict
import threading
from ultralytics import YOLO
import logging
from .models import db, VehicleDetection, Anomaly

logger = logging.getLogger(__name__)

class EnhancedTollDetectionSystem:
    def __init__(self, config_dict=None):
        """Initialize the Enhanced Toll Detection System"""
        # Use provided config or default values
        self.config = config_dict or {}
        
        # Set default values if not provided
        self.confidence_threshold = self.config.get('CONFIDENCE_THRESHOLD', 0.4)
        self.tracking_iou_threshold = self.config.get('TRACKING_IOU_THRESHOLD', 0.3)
        self.toll_rates = self.config.get('TOLL_RATES', {
            'motorcycle': 20,
            'bicycle': 10,
            'car': 80,
            'truck': 200,
            'bus': 150,
            'other': 150
        })
        self.vehicle_classes = self.config.get('VEHICLE_CLASSES', {
            0: 'person',
            1: 'bicycle',
            2: 'car',
            3: 'motorcycle',
            5: 'bus',
            7: 'truck'
        })
        
        try:
            self.model = YOLO('yolov8n.pt')
            logger.info("YOLO model loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load YOLO model: {e}")
            # Try to download model if not exists
            try:
                from ultralytics import download
                download('yolov8n.pt')
                self.model = YOLO('yolov8n.pt')
                logger.info("YOLO model downloaded and loaded successfully")
            except Exception as download_error:
                logger.error(f"Failed to download YOLO model: {download_error}")
                raise
        
        # Initialize data structures
        self.vehicle_counters = defaultdict(int)
        self.revenue_counter = 0
        self.detected_anomalies = []
        self.lanes = {}
        self.tracked_vehicles = {}
        self.next_track_id = 1
        self.frame_count = 0
        self.start_time = time.time()
        
        # Real-time data for WebSocket
        self.realtime_data = {
            'vehicle_counts': defaultdict(int),
            'revenue': 0,
            'active_vehicles': [],
            'anomalies': [],
            'fps': 0,
            'processing': False
        }
        
        self.processing_lock = threading.Lock()
        logger.info("✅ Enhanced Toll Detection System initialized")
    
    def setup_lanes(self, frame_width, lane_count=2):
        """Setup lane configuration"""
        lane_width = frame_width // lane_count
        self.lanes = {}
        
        for i in range(lane_count):
            lane_name = f'lane{i+1}'
            x_start = i * lane_width
            x_end = (i + 1) * lane_width if i < lane_count - 1 else frame_width
            self.lanes[lane_name] = {
                'x_range': (x_start, x_end), 
                'count': 0, 
                'revenue': 0,
                'current_vehicles': []
            }
    
    def calculate_iou(self, box1, box2):
        """Calculate Intersection over Union"""
        x1 = max(box1[0], box2[0])
        y1 = max(box1[1], box2[1])
        x2 = min(box1[2], box2[2])
        y2 = min(box1[3], box2[3])
        
        intersection = max(0, x2 - x1) * max(0, y2 - y1)
        area1 = (box1[2] - box1[0]) * (box1[3] - box1[1])
        area2 = (box2[2] - box2[0]) * (box2[3] - box2[1])
        union = area1 + area2 - intersection
        
        return intersection / union if union > 0 else 0
    
    def update_tracking(self, detections):
        """Enhanced vehicle tracking"""
        current_tracks = {}
        matched_ids = set()
        
        for det in detections:
            bbox = det['bbox']
            class_id = det['class_id']
            confidence = det['confidence']
            best_match_id = None
            best_iou = 0
            
            # Find best match
            for track_id, track_info in self.tracked_vehicles.items():
                iou = self.calculate_iou(bbox, track_info['bbox'])
                if iou > best_iou and iou > self.tracking_iou_threshold:
                    best_iou = iou
                    best_match_id = track_id
            
            if best_match_id and best_match_id not in matched_ids:
                # Update existing track
                track_info = self.tracked_vehicles[best_match_id]
                track_info.update({
                    'bbox': bbox,
                    'class_id': class_id,
                    'confidence': confidence,
                    'last_seen': time.time(),
                    'frames_since_update': 0
                })
                det['track_id'] = best_match_id
                matched_ids.add(best_match_id)
                
                # Check for anomalies
                self.check_anomalies(best_match_id, track_info, det)
            else:
                # New track
                track_id = self.next_track_id
                self.next_track_id += 1
                self.tracked_vehicles[track_id] = {
                    'bbox': bbox,
                    'class_id': class_id,
                    'confidence': confidence,
                    'first_seen': time.time(),
                    'last_seen': time.time(),
                    'frames_since_update': 0,
                    'lane': None,
                    'counted': False,
                    'positions': [bbox],
                    'class_history': [class_id]
                }
                det['track_id'] = track_id
        
        # Cleanup old tracks
        current_time = time.time()
        tracks_to_remove = []
        for track_id, track_info in self.tracked_vehicles.items():
            if track_id not in matched_ids:
                track_info['frames_since_update'] += 1
                if track_info['frames_since_update'] > 30:  # Remove after 30 frames
                    tracks_to_remove.append(track_id)
        
        for track_id in tracks_to_remove:
            if track_id in self.tracked_vehicles:
                del self.tracked_vehicles[track_id]
        
        return detections
    
    def check_anomalies(self, track_id, track_info, detection):
        """Check for various types of anomalies"""
        anomalies = []
        
        # Speed anomaly
        if len(track_info['positions']) > 1:
            time_diff = time.time() - track_info['last_seen']
            if time_diff > 0:
                prev_center = self.get_bbox_center(track_info['positions'][-2])
                curr_center = self.get_bbox_center(detection['bbox'])
                distance = np.sqrt((curr_center[0] - prev_center[0])**2 + 
                                 (curr_center[1] - prev_center[1])**2)
                speed = distance / time_diff
                if speed > 50:  # pixels per second threshold
                    anomalies.append('speeding')
        
        # Class switching anomaly
        if 'class_history' in track_info:
            track_info['class_history'].append(detection['class_id'])
            if len(track_info['class_history']) > 2:
                unique_classes = len(set(track_info['class_history'][-3:]))
                if unique_classes > 1:
                    anomalies.append('class_switching')
        
        if anomalies:
            detection['anomalies'] = anomalies
            self.log_anomaly(track_id, anomalies, detection)
    
    def get_bbox_center(self, bbox):
        """Get center of bounding box"""
        return [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2]
    
    def log_anomaly(self, vehicle_id, anomalies, detection):
        """Log anomaly to database"""
        anomaly_record = {
            'timestamp': datetime.now().isoformat(),
            'vehicle_id': vehicle_id,
            'anomaly_type': ','.join(anomalies),
            'resolved': False,
            'details': detection
        }
        self.detected_anomalies.append(anomaly_record)
        
        # Save to database
        try:
            anomaly = Anomaly(
                vehicle_id=vehicle_id,
                anomaly_type=','.join(anomalies),
                description=f"Anomaly detected for vehicle {vehicle_id}",
                resolved=False,
                lane=detection.get('lane', 'unknown'),
                confidence=detection.get('confidence', 0),
                details=json.dumps(detection)
            )
            db.session.add(anomaly)
            db.session.commit()
        except Exception as e:
            logger.error(f"Error saving anomaly to database: {e}")
    
    def process_frame(self, frame, frame_id=0):
        """Process a single frame"""
        if frame is None:
            return None, []
        
        with self.processing_lock:
            self.frame_count += 1
            frame_height, frame_width = frame.shape[:2]
            
            if not self.lanes:
                self.setup_lanes(frame_width)
            
            # Run detection
            try:
                results = self.model(frame, conf=self.confidence_threshold, verbose=False)
            except Exception as e:
                logger.error(f"Error in YOLO detection: {e}")
                return frame, []
            
            # Extract detections
            detections = []
            if results[0].boxes is not None:
                for box in results[0].boxes:
                    class_id = int(box.cls.item())
                    confidence = float(box.conf.item())
                    bbox = box.xyxy[0].tolist()
                    
                    if class_id in self.vehicle_classes:
                        detections.append({
                            'class_id': class_id,
                            'confidence': confidence,
                            'bbox': bbox,
                            'frame_id': frame_id
                        })
            
            # Update tracking
            tracked_detections = self.update_tracking(detections)
            
            # Process each vehicle
            for det in tracked_detections:
                self.process_vehicle(det, frame_width)
            
            # Update real-time data
            self.update_realtime_data()
            
            # Calculate FPS
            elapsed_time = time.time() - self.start_time
            self.realtime_data['fps'] = self.frame_count / elapsed_time if elapsed_time > 0 else 0
            
            # Draw on frame
            annotated_frame = self.annotate_frame(frame.copy(), tracked_detections)
            
            return annotated_frame, tracked_detections
    
    def process_vehicle(self, detection, frame_width):
        """Process individual vehicle"""
        track_id = detection.get('track_id')
        if not track_id or track_id not in self.tracked_vehicles:
            return
        
        vehicle = self.tracked_vehicles[track_id]
        class_id = detection['class_id']
        vehicle_type = self.vehicle_classes.get(class_id, 'other')
        
        # Assign lane
        center_x = (detection['bbox'][0] + detection['bbox'][2]) / 2
        for lane_name, lane_info in self.lanes.items():
            if lane_info['x_range'][0] <= center_x <= lane_info['x_range'][1]:
                vehicle['lane'] = lane_name
                detection['lane'] = lane_name
                break
        
        # Count vehicle if not already counted
        if not vehicle.get('counted', False):
            self.vehicle_counters[vehicle_type] += 1
            toll_amount = self.toll_rates.get(vehicle_type, 0)
            self.revenue_counter += toll_amount
            
            # Update lane revenue
            if vehicle['lane'] and vehicle['lane'] in self.lanes:
                self.lanes[vehicle['lane']]['count'] += 1
                self.lanes[vehicle['lane']]['revenue'] += toll_amount
            
            vehicle['counted'] = True
            vehicle['toll_amount'] = toll_amount
            vehicle['counted_at'] = datetime.now().isoformat()
            
            # Log to database
            self.log_vehicle_to_db(vehicle, detection)
    
    def log_vehicle_to_db(self, vehicle, detection):
        """Log vehicle data to database"""
        try:
            vehicle_det = VehicleDetection(
                track_id=vehicle.get('track_id'),
                vehicle_type=self.vehicle_classes.get(detection['class_id'], 'other'),
                confidence=detection['confidence'],
                lane=vehicle.get('lane'),
                toll_amount=vehicle.get('toll_amount', 0),
                counted=vehicle.get('counted', False),
                bbox=json.dumps(detection['bbox'])
            )
            db.session.add(vehicle_det)
            db.session.commit()
        except Exception as e:
            logger.error(f"Error saving vehicle to database: {e}")
    
    def annotate_frame(self, frame, detections):
        """Annotate frame with detection results"""
        frame_height, frame_width = frame.shape[:2]
        
        # Draw lane dividers
        for lane_name, lane_info in self.lanes.items():
            x_start, x_end = lane_info['x_range']
            x_mid = (x_start + x_end) // 2
            cv2.line(frame, (x_mid, 0), (x_mid, frame_height), (255, 255, 255), 1)
            cv2.putText(frame, lane_name, (x_mid - 20, 30), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
        
        # Draw vehicle bounding boxes
        for det in detections:
            bbox = det['bbox']
            track_id = det.get('track_id', 0)
            class_id = det['class_id']
            vehicle_type = self.vehicle_classes.get(class_id, 'other')
            
            # Color coding
            colors = {
                'car': (0, 255, 0),      # Green
                'truck': (255, 0, 0),    # Red
                'bus': (255, 255, 0),    # Cyan
                'motorcycle': (0, 255, 255),  # Yellow
                'bicycle': (0, 200, 255),     # Orange
                'other': (128, 128, 128)      # Gray
            }
            color = colors.get(vehicle_type, (128, 128, 128))
            
            # Draw bounding box
            x1, y1, x2, y2 = map(int, bbox)
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
            
            # Draw label
            label = f"{vehicle_type} ID:{track_id} {det['confidence']:.2f}"
            if 'anomalies' in det:
                label += " [ALERT]"
                cv2.rectangle(frame, (x1, y1-25), (x1+120, y1), (0, 0, 255), -1)
                cv2.putText(frame, "ALERT", (x1+5, y1-8), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
            
            cv2.rectangle(frame, (x1, y1-25), (x1+200, y1), color, -1)
            cv2.putText(frame, label, (x1+5, y1-8), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
            
            # Draw direction arrow
            if 'positions' in self.tracked_vehicles.get(track_id, {}) and len(self.tracked_vehicles[track_id]['positions']) > 1:
                prev_pos = self.tracked_vehicles[track_id]['positions'][-2]
                prev_center = self.get_bbox_center(prev_pos)
                curr_center = self.get_bbox_center(bbox)
                cv2.arrowedLine(frame, 
                              (int(prev_center[0]), int(prev_center[1])),
                              (int(curr_center[0]), int(curr_center[1])),
                              (255, 255, 0), 2)
        
        # Add statistics overlay
        self.add_statistics_overlay(frame)
        
        return frame
    
    def add_statistics_overlay(self, frame):
        """Add statistics overlay to frame"""
        height, width = frame.shape[:2]
        
        # Create semi-transparent overlay
        overlay = frame.copy()
        cv2.rectangle(overlay, (10, 10), (350, 250), (0, 0, 0), -1)
        frame = cv2.addWeighted(overlay, 0.7, frame, 0.3, 0)
        
        # Add text
        y_offset = 40
        cv2.putText(frame, f"🚀 FPS: {self.realtime_data['fps']:.1f}", 
                   (20, y_offset), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
        y_offset += 30
        
        cv2.putText(frame, f"💰 Revenue: ₹{self.revenue_counter:,}", 
                   (20, y_offset), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        y_offset += 30
        
        # Vehicle counts
        cv2.putText(frame, "🚗 Vehicles:", 
                   (20, y_offset), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1)
        y_offset += 25
        
        vehicle_types = ['car', 'truck', 'bus', 'motorcycle', 'bicycle']
        for vehicle_type in vehicle_types:
            count = self.vehicle_counters.get(vehicle_type, 0)
            cv2.putText(frame, f"{vehicle_type}: {count}", 
                       (20, y_offset), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
            y_offset += 20
        
        y_offset += 10
        cv2.putText(frame, f"🚦 Active: {len(self.tracked_vehicles)}", 
                   (20, y_offset), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 0), 2)
        y_offset += 30
        
        cv2.putText(frame, f"⚠️ Alerts: {len(self.detected_anomalies)}", 
                   (20, y_offset), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
        
        return frame
    
    def update_realtime_data(self):
        """Update real-time data for WebSocket"""
        self.realtime_data['vehicle_counts'] = dict(self.vehicle_counters)
        self.realtime_data['revenue'] = self.revenue_counter
        self.realtime_data['active_vehicles'] = len(self.tracked_vehicles)
        self.realtime_data['anomalies'] = self.detected_anomalies[-5:]
    
    def get_statistics(self):
        """Get comprehensive statistics"""
        return {
            'vehicle_counts': dict(self.vehicle_counters),
            'total_revenue': self.revenue_counter,
            'lane_statistics': self.lanes,
            'total_anomalies': len(self.detected_anomalies),
            'active_tracks': len(self.tracked_vehicles),
            'recent_anomalies': self.detected_anomalies[-10:],
            'fps': self.realtime_data['fps'],
            'tracked_vehicles_count': len(self.tracked_vehicles),
            'timestamp': datetime.now().isoformat()
        }
    
    def reset_counters(self):
        """Reset all counters"""
        self.vehicle_counters.clear()
        self.revenue_counter = 0
        self.detected_anomalies.clear()
        self.tracked_vehicles.clear()
        self.next_track_id = 1
        self.frame_count = 0
        self.start_time = time.time()
        
        for lane in self.lanes.values():
            lane['count'] = 0
            lane['revenue'] = 0
        
        self.update_realtime_data()