import cv2
import numpy as np
from datetime import datetime
import base64
import os

def encode_frame(frame, quality=70):
    """Encode frame to base64 for WebSocket transmission"""
    if frame is None:
        return None
    
    # Resize frame for efficient transmission
    frame = cv2.resize(frame, (640, 360))
    
    # Encode as JPEG
    success, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, quality])
    
    if not success:
        return None
    
    # Convert to base64
    jpg_as_text = base64.b64encode(buffer).decode('utf-8')
    
    return jpg_as_text

def decode_frame(encoded_frame):
    """Decode base64 frame back to image"""
    if not encoded_frame:
        return None
    
    try:
        # Decode base64
        img_data = base64.b64decode(encoded_frame)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img
    except Exception as e:
        print(f"Error decoding frame: {e}")
        return None

def generate_timestamp():
    """Generate formatted timestamp"""
    return datetime.now().strftime('%Y-%m-%d %H:%M:%S.%f')[:-3]

def calculate_distance(box1, box2):
    """Calculate distance between two bounding boxes"""
    center1_x = (box1[0] + box1[2]) / 2
    center1_y = (box1[1] + box1[3]) / 2
    center2_x = (box2[0] + box2[2]) / 2
    center2_y = (box2[1] + box2[3]) / 2
    
    distance = np.sqrt((center2_x - center1_x)**2 + (center2_y - center1_y)**2)
    return distance

def calculate_speed(prev_bbox, curr_bbox, time_diff, pixels_per_meter=10):
    """Calculate speed in km/h between two detections"""
    if time_diff <= 0:
        return 0
    
    prev_center = [(prev_bbox[0] + prev_bbox[2]) / 2, (prev_bbox[1] + prev_bbox[3]) / 2]
    curr_center = [(curr_bbox[0] + curr_bbox[2]) / 2, (curr_bbox[1] + curr_bbox[3]) / 2]
    
    # Calculate distance in pixels
    distance_pixels = np.sqrt((curr_center[0] - prev_center[0])**2 + (curr_center[1] - prev_center[1])**2)
    
    # Convert to meters
    distance_meters = distance_pixels / pixels_per_meter
    
    # Calculate speed in m/s
    speed_mps = distance_meters / time_diff
    
    # Convert to km/h
    speed_kmh = speed_mps * 3.6
    
    return speed_kmh

def get_vehicle_color(class_id):
    """Get color for vehicle class"""
    colors = {
        0: (255, 0, 0),     # person - red
        1: (0, 255, 0),     # bicycle - green
        2: (0, 0, 255),     # car - blue
        3: (255, 255, 0),   # motorcycle - cyan
        5: (255, 0, 255),   # bus - magenta
        7: (0, 255, 255),   # truck - yellow
    }
    return colors.get(class_id, (128, 128, 128))

def create_directory_if_not_exists(directory):
    """Create directory if it doesn't exist"""
    if not os.path.exists(directory):
        os.makedirs(directory, exist_ok=True)
        return True
    return False

def get_file_size_mb(filepath):
    """Get file size in MB"""
    if os.path.exists(filepath):
        return os.path.getsize(filepath) / (1024 * 1024)
    return 0