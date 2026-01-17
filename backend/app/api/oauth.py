"""
Google OAuth routes for Meal Master

FIXES APPLIED:
1. Hardcoded redirect_uri to http://localhost:5000/api/oauth/google/callback
   to prevent 127.0.0.1 vs localhost mismatch errors
2. Redirects to frontend /login?token=... so frontend can capture the session
"""

import os
import secrets
from flask import Blueprint, redirect, request, jsonify, current_app
from flask_jwt_extended import create_access_token
from authlib.integrations.flask_client import OAuth
from app.config import Config
from app.models import db, User

oauth_bp = Blueprint('oauth', __name__)

# Initialize OAuth
oauth = OAuth()


def init_oauth(app):
    """Initialize OAuth with the Flask app"""
    oauth.init_app(app)
    
    oauth.register(
        name='google',
        client_id=Config.GOOGLE_CLIENT_ID,
        client_secret=Config.GOOGLE_CLIENT_SECRET,
        server_metadata_url=Config.GOOGLE_DISCOVERY_URL,
        client_kwargs={
            'scope': 'openid email profile'
        }
    )


def get_redirect_uri():
    """
    Get the OAuth redirect URI.
    
    IMPORTANT: In local development, we MUST use 'localhost' (not '127.0.0.1')
    to match what's configured in Google Cloud Console.
    
    This fixes the redirect_uri_mismatch error that occurs when Flask
    resolves to 127.0.0.1 but Google expects localhost.
    """
    # Check if we're in production
    flask_env = os.getenv('FLASK_ENV', 'development')
    
    if flask_env == 'production':
        # In production, use the configured backend URL
        backend_url = os.getenv('BACKEND_URL', 'https://api.yourdomain.com')
        return f"{backend_url}/api/oauth/google/callback"
    
    # In development, ALWAYS use localhost:5000 (not 127.0.0.1)
    # This must match exactly what's in Google Cloud Console
    return 'http://localhost:5000/api/oauth/google/callback'


def get_frontend_url():
    """
    Get the frontend URL for redirects.
    
    Note: Config.FRONTEND_URL defaults to localhost:5173 (Vite),
    but we're using Next.js on port 3000.
    """
    # First check environment variable, then fall back to config
    frontend_url = os.getenv('FRONTEND_URL')
    
    if frontend_url:
        return frontend_url.rstrip('/')
    
    # Default to Next.js dev server
    return 'http://localhost:3000'


@oauth_bp.route('/google/login')
def google_login():
    """
    Initiate Google OAuth flow.
    
    Forces the redirect_uri to use localhost:5000 to match 
    Google Cloud Console configuration.
    """
    try:
        # Get the explicit redirect URI (localhost, not 127.0.0.1)
        redirect_uri = get_redirect_uri()
        
        current_app.logger.info(f"Starting Google OAuth with redirect_uri: {redirect_uri}")
        
        # Authorize redirect with explicit redirect_uri
        return oauth.google.authorize_redirect(redirect_uri)
    
    except Exception as e:
        current_app.logger.error(f"Google OAuth login error: {str(e)}")
        frontend_url = get_frontend_url()
        return redirect(f"{frontend_url}/login?error=oauth_init_failed&message={str(e)}")


@oauth_bp.route('/google/callback')
def google_callback():
    """
    Handle Google OAuth callback.
    
    Flow:
    1. Exchange auth code for tokens
    2. Get user info from Google
    3. Create or find user in database
    4. Generate JWT access token
    5. Redirect to frontend with token in URL: /login?token=...
    
    The frontend will capture the token from the URL and store it.
    """
    frontend_url = get_frontend_url()
    
    try:
        # Exchange the authorization code for tokens
        token = oauth.google.authorize_access_token()
        
        if not token:
            current_app.logger.error("No token received from Google")
            return redirect(f"{frontend_url}/login?error=no_token")
        
        # Get user info from the token or fetch it
        user_info = token.get('userinfo')
        
        if not user_info:
            # Fetch user info from Google's userinfo endpoint
            resp = oauth.google.get('https://openidconnect.googleapis.com/v1/userinfo')
            user_info = resp.json()
        
        # Extract user data
        google_id = user_info.get('sub')
        email = user_info.get('email')
        name = user_info.get('name', '')
        
        if not email:
            current_app.logger.error("No email provided by Google")
            return redirect(f"{frontend_url}/login?error=no_email")
        
        current_app.logger.info(f"Google OAuth for email: {email}")
        
        # Check if user exists by email
        user = User.query.filter_by(email=email).first()
        
        if not user:
            # Create new user
            # Generate username from name or email
            if name:
                base_username = name.replace(' ', '_').lower()
            else:
                base_username = email.split('@')[0].lower()
            
            # Remove special characters
            base_username = ''.join(c for c in base_username if c.isalnum() or c == '_')
            
            username = base_username
            counter = 1
            
            # Ensure unique username
            while User.query.filter_by(username=username).first():
                username = f"{base_username}{counter}"
                counter += 1
            
            # Create the user
            user = User(
                username=username,
                email=email
            )
            
            # Set a random password (user won't use it - they'll login with Google)
            user.set_password(secrets.token_urlsafe(32))
            
            db.session.add(user)
            db.session.commit()
            
            current_app.logger.info(f"Created new user via Google OAuth: {username}")
        else:
            current_app.logger.info(f"Existing user logged in via Google OAuth: {user.username}")
        
        # Create JWT access token
        access_token = create_access_token(identity=str(user.id))
        
        # Redirect to frontend with token
        # The frontend /login page will check for ?token= and store it
        redirect_url = f"{frontend_url}/login?token={access_token}"
        
        current_app.logger.info(f"Redirecting to frontend with token")
        return redirect(redirect_url)
        
    except Exception as e:
        current_app.logger.error(f"Google OAuth callback error: {str(e)}")
        import traceback
        traceback.print_exc()
        
        # Redirect to frontend with error
        error_message = str(e).replace(' ', '_')[:100]  # Truncate and URL-safe
        return redirect(f"{frontend_url}/login?error=oauth_failed&message={error_message}")


@oauth_bp.route('/google/token', methods=['POST'])
def google_token_login():
    """
    Alternative: Login with Google ID token from frontend.
    
    This is for the popup/redirect flow handled by frontend
    (e.g., using @react-oauth/google or similar).
    
    The frontend sends the Google credential/ID token, and we verify it.
    """
    data = request.json
    credential = data.get('credential') or data.get('token')
    
    if not credential:
        return jsonify({'error': 'No credential provided'}), 400
    
    try:
        import requests
        
        # Verify the token with Google
        google_response = requests.get(
            f'https://oauth2.googleapis.com/tokeninfo?id_token={credential}',
            timeout=10
        )
        
        if google_response.status_code != 200:
            return jsonify({'error': 'Invalid Google token'}), 401
        
        user_info = google_response.json()
        
        # Verify the token is for our app
        if user_info.get('aud') != Config.GOOGLE_CLIENT_ID:
            return jsonify({'error': 'Token not intended for this app'}), 401
        
        email = user_info.get('email')
        name = user_info.get('name', '')
        
        if not email:
            return jsonify({'error': 'No email in Google account'}), 400
        
        # Find or create user
        user = User.query.filter_by(email=email).first()
        
        if not user:
            # Create new user
            if name:
                base_username = name.replace(' ', '_').lower()
            else:
                base_username = email.split('@')[0].lower()
            
            base_username = ''.join(c for c in base_username if c.isalnum() or c == '_')
            
            username = base_username
            counter = 1
            
            while User.query.filter_by(username=username).first():
                username = f"{base_username}{counter}"
                counter += 1
            
            user = User(
                username=username,
                email=email
            )
            user.set_password(secrets.token_urlsafe(32))
            
            db.session.add(user)
            db.session.commit()
        
        # Create JWT token
        access_token = create_access_token(identity=str(user.id))
        
        return jsonify({
            'message': 'Login successful',
            'access_token': access_token,
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        current_app.logger.error(f"Google token login error: {str(e)}")
        return jsonify({'error': 'Google login failed'}), 500