from flask import Flask, render_template, send_from_directory
from flask_cors import CORS
from flask_socketio import SocketIO
import os
from datetime import datetime
import logging
from config import Config, DevelopmentConfig, ProductionConfig, TestingConfig

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize extensions
socketio = SocketIO(cors_allowed_origins="*")

def create_app(config_name='development'):
    """Create Flask application"""
    app = Flask(__name__, 
                static_folder='../frontend/dist' if os.path.exists('../frontend/dist') else 'static',
                template_folder='../frontend/dist' if os.path.exists('../frontend/dist') else 'templates')
    
    # Load configuration based on environment
    config_map = {
        'development': DevelopmentConfig,
        'production': ProductionConfig,
        'testing': TestingConfig,
        'default': DevelopmentConfig
    }
    
    config_class = config_map.get(config_name, DevelopmentConfig)
    app.config.from_object(config_class)
    
    # Initialize CORS
    CORS(app, resources={
        r"/api/*": {
            "origins": ["http://localhost:3000", "http://127.0.0.1:3000"],
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"],
            "supports_credentials": True
        }
    })
    
    # Initialize database
    from toll_detection.models import db
    db.init_app(app)
    
    # Initialize SocketIO
    socketio.init_app(app, 
                     async_mode='threading',
                     cors_allowed_origins="*",
                     ping_timeout=60,
                     ping_interval=25,
                     logger=True,
                     engineio_logger=False)
    
    # Register blueprints
    from toll_detection.routes import toll_bp, register_socket_events
    app.register_blueprint(toll_bp)
    
    # Register WebSocket events
    register_socket_events(socketio)
    
    # Create database tables
    with app.app_context():
        db.create_all()
        logger.info("✅ Database tables created/verified")
        
        # Initialize default settings
        initialize_default_settings(app)
    
    # Serve frontend
    @app.route('/')
    def index():
        """Serve React app"""
        return render_template('index.html')
    
    @app.route('/<path:path>')
    def serve_static(path):
        """Serve static files"""
        static_folder = app.static_folder
        if not os.path.exists(os.path.join(static_folder, path)):
            return '', 404
        return send_from_directory(static_folder, path)
    
    @app.errorhandler(404)
    def not_found(error):
        return {'error': 'Not found'}, 404
    
    @app.errorhandler(500)
    def internal_error(error):
        logger.error(f"Internal server error: {error}")
        return {'error': 'Internal server error'}, 500
    
    return app

def initialize_default_settings(app):
    """Initialize default system settings"""
    from toll_detection.models import SystemSettings, db
    from datetime import datetime
    
    default_settings = [
        {'key': 'detection_model', 'value': 'yolov8n', 'data_type': 'string', 'category': 'detection'},
        {'key': 'enable_live_feed', 'value': 'true', 'data_type': 'bool', 'category': 'system'},
        {'key': 'auto_save_frames', 'value': 'false', 'data_type': 'bool', 'category': 'storage'},
        {'key': 'notification_enabled', 'value': 'true', 'data_type': 'bool', 'category': 'notifications'},
        {'key': 'max_video_size', 'value': '104857600', 'data_type': 'int', 'category': 'storage'},
        {'key': 'retention_days', 'value': '30', 'data_type': 'int', 'category': 'storage'},
    ]
    
    for setting_data in default_settings:
        existing = SystemSettings.query.filter_by(key=setting_data['key']).first()
        if not existing:
            setting = SystemSettings(
                key=setting_data['key'],
                value=setting_data['value'],
                data_type=setting_data['data_type'],
                category=setting_data['category'],
                description='Auto-generated default setting',
                updated_at=datetime.utcnow()
            )
            db.session.add(setting)
    
    db.session.commit()
    logger.info("✅ Default settings initialized")

if __name__ == '__main__':
    app = create_app('development')
    
    # Create necessary directories
    directories = ['uploads', 'processed', 'logs', 'models', 'exports']
    for directory in directories:
        os.makedirs(directory, exist_ok=True)
        logger.info(f"📁 Created directory: {directory}")
    
    print("=" * 60)
    print("🚀 Starting Toll Revenue Protection System...")
    print(f"🔧 Debug mode: {app.config['DEBUG']}")
    print(f"🗄️  Database: {app.config['SQLALCHEMY_DATABASE_URI']}")
    print(f"🌐 Server: http://localhost:5000")
    print(f"📡 API: http://localhost:5000/api/health")
    print(f"📡 WebSocket: ws://localhost:5000")
    print("=" * 60)
    
    # Run the application
    socketio.run(app, 
                host='0.0.0.0', 
                port=5000, 
                debug=True,
                use_reloader=False,
                allow_unsafe_werkzeug=True)