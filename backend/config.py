import os
from datetime import timedelta

class Config:
    # Flask settings
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'toll-revenue-secret-key-2024'
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or 'sqlite:///toll_system.db'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # File upload settings
    MAX_CONTENT_LENGTH = 100 * 1024 * 1024  # 100MB max file size
    UPLOAD_FOLDER = 'uploads'
    PROCESSED_FOLDER = 'processed'
    LOGS_FOLDER = 'logs'
    EXPORTS_FOLDER = 'exports'
    ALLOWED_VIDEO_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm'}
    
    # Detection system configuration
    CONFIDENCE_THRESHOLD = 0.4
    TRACKING_IOU_THRESHOLD = 0.3
    MAX_MISSED_FRAMES = 30  # Remove tracks after 30 frames of no detection
    
    # Toll rates (in INR)
    TOLL_RATES = {
        'motorcycle': 20,
        'bicycle': 10,
        'car': 80,
        'truck': 200,
        'bus': 150,
        'other': 150
    }
    
    # Vehicle classes (COCO dataset) - YOLOv8
    VEHICLE_CLASSES = {
        0: 'person',
        1: 'bicycle',
        2: 'car',
        3: 'motorcycle',
        5: 'bus',
        7: 'truck'
    }
    
    # WebSocket settings
    SOCKETIO_ASYNC_MODE = 'threading'
    SOCKETIO_PING_TIMEOUT = 60
    SOCKETIO_PING_INTERVAL = 25
    
    # Processing settings
    PROCESSING_FPS = 30
    FRAME_RESIZE_WIDTH = 640
    FRAME_RESIZE_HEIGHT = 480
    
    @staticmethod
    def init_app(app):
        # Create necessary directories
        for folder in [app.config['UPLOAD_FOLDER'], 
                      app.config['PROCESSED_FOLDER'], 
                      app.config['LOGS_FOLDER'],
                      app.config['EXPORTS_FOLDER']]:
            os.makedirs(folder, exist_ok=True)


class DevelopmentConfig(Config):
    DEBUG = True
    CORS_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"]
    SQLALCHEMY_ECHO = True  # Log SQL queries


class ProductionConfig(Config):
    DEBUG = False
    CORS_ORIGINS = ["http://your-domain.com"]
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or 'postgresql://user:password@localhost/toll_system'
    CONFIDENCE_THRESHOLD = 0.5  # Higher threshold for production


class TestingConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    WTF_CSRF_ENABLED = False
    CONFIDENCE_THRESHOLD = 0.3  # Lower threshold for testing