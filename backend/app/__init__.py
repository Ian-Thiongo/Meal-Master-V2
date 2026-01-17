"""
Meal Master v2.0 - Flask Application Factory
"""

from flask import Flask
from flask_cors import CORS
from app.extensions import db, bcrypt, jwt, migrate
from app.config import Config
from app.api.oauth import init_oauth

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Initialize extensions
    db.init_app(app)
    bcrypt.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)
    init_oauth(app)
    
    # CORS - Allow all for development
    CORS(app, 
         resources={r"/api/*": {"origins": "*"}},
         supports_credentials=True,
         allow_headers=["Content-Type", "Authorization"],
         methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"])
    
    # Register blueprints
    from app.api import api_bp
    app.register_blueprint(api_bp, url_prefix='/api')
    
    # Health check
    @app.route('/api/health')
    def health_check():
        return {'status': 'ok', 'message': 'Meal Master API v2.0'}
    
    # Create tables
    with app.app_context():
        db.create_all()
    
    return app


if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, port=5000)
