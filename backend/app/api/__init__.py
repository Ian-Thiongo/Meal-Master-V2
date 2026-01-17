"""
API Blueprint Registration
"""
from flask import Blueprint

api_bp = Blueprint('api', __name__)

def register_routes():
    from app.api.auth import auth_bp
    from app.api.foods import food_bp
    from app.api.meals import meals_bp
    from app.api.oauth import oauth_bp
    from app.api.payments import payments_bp
    
    api_bp.register_blueprint(auth_bp)
    api_bp.register_blueprint(food_bp, url_prefix='/food')
    api_bp.register_blueprint(meals_bp, url_prefix='/meals')
    api_bp.register_blueprint(oauth_bp, url_prefix='/oauth')
    api_bp.register_blueprint(payments_bp, url_prefix='/payments')

register_routes()
