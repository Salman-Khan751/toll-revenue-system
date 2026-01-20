from datetime import datetime
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
import json

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), default='operator')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class VehicleDetection(db.Model):
    __tablename__ = 'vehicle_detections'
    
    id = db.Column(db.Integer, primary_key=True)
    track_id = db.Column(db.Integer)
    vehicle_type = db.Column(db.String(50))
    confidence = db.Column(db.Float)
    lane = db.Column(db.String(20))
    toll_amount = db.Column(db.Float)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    counted = db.Column(db.Boolean, default=False)
    video_source = db.Column(db.String(200))
    frame_number = db.Column(db.Integer)
    bbox = db.Column(db.Text)  # Store as JSON string
    
    def get_bbox(self):
        """Get bbox as dictionary"""
        if self.bbox:
            return json.loads(self.bbox)
        return None
    
    def set_bbox(self, bbox_dict):
        """Set bbox from dictionary"""
        if bbox_dict:
            self.bbox = json.dumps(bbox_dict)

class Anomaly(db.Model):
    __tablename__ = 'anomalies'
    
    id = db.Column(db.Integer, primary_key=True)
    vehicle_id = db.Column(db.Integer)
    anomaly_type = db.Column(db.String(100))
    description = db.Column(db.Text)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    resolved = db.Column(db.Boolean, default=False)
    resolved_at = db.Column(db.DateTime)
    resolved_by = db.Column(db.String(100))
    lane = db.Column(db.String(20))
    confidence = db.Column(db.Float)
    details = db.Column(db.Text)  # Store as JSON string
    
    def get_details(self):
        """Get details as dictionary"""
        if self.details:
            return json.loads(self.details)
        return None
    
    def set_details(self, details_dict):
        """Set details from dictionary"""
        if details_dict:
            self.details = json.dumps(details_dict)

class SystemSettings(db.Model):
    __tablename__ = 'system_settings'
    
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(100), unique=True, nullable=False)
    value = db.Column(db.Text)
    data_type = db.Column(db.String(20))
    category = db.Column(db.String(50))
    description = db.Column(db.Text)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class VideoProcessingJob(db.Model):
    __tablename__ = 'video_processing_jobs'
    
    id = db.Column(db.Integer, primary_key=True)
    video_path = db.Column(db.String(500))
    status = db.Column(db.String(50), default='pending')
    progress = db.Column(db.Float, default=0)
    result = db.Column(db.Text)  # Store as JSON string
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    started_at = db.Column(db.DateTime)
    completed_at = db.Column(db.DateTime)
    error_message = db.Column(db.Text)
    
    def get_result(self):
        """Get result as dictionary"""
        if self.result:
            return json.loads(self.result)
        return None
    
    def set_result(self, result_dict):
        """Set result from dictionary"""
        if result_dict:
            self.result = json.dumps(result_dict)