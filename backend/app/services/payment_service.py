"""
Payment Service - Paystack & IntaSend (M-Pesa)
"""
import requests
import hmac
import hashlib
import os
from datetime import datetime, timedelta


class PaystackService:
    BASE_URL = "https://api.paystack.co"
    
    def __init__(self):
        self.secret_key = os.getenv('PAYSTACK_SECRET_KEY', '')
        self.public_key = os.getenv('PAYSTACK_PUBLIC_KEY', '')
    
    @property
    def headers(self):
        return {
            'Authorization': f'Bearer {self.secret_key}',
            'Content-Type': 'application/json'
        }
    
    def initialize_transaction(self, email, amount, reference, callback_url, metadata=None):
        payload = {
            'email': email,
            'amount': amount,
            'currency': 'KES',
            'reference': reference,
            'callback_url': callback_url,
            'metadata': metadata or {}
        }
        response = requests.post(
            f"{self.BASE_URL}/transaction/initialize",
            json=payload,
            headers=self.headers,
            timeout=30
        )
        return response.json()
    
    def verify_transaction(self, reference):
        response = requests.get(
            f"{self.BASE_URL}/transaction/verify/{reference}",
            headers=self.headers,
            timeout=30
        )
        return response.json()
    
    def verify_webhook_signature(self, payload, signature):
        computed = hmac.new(
            self.secret_key.encode(),
            payload,
            hashlib.sha512
        ).hexdigest()
        return hmac.compare_digest(computed, signature)


class IntaSendService:
    SANDBOX_URL = "https://sandbox.intasend.com"
    PRODUCTION_URL = "https://payment.intasend.com"
    
    def __init__(self):
        self.api_key = os.getenv('INTASEND_API_KEY', '')
        self.publishable_key = os.getenv('INTASEND_PUBLISHABLE_KEY', '')
        self.is_production = os.getenv('FLASK_ENV') == 'production'
    
    @property
    def base_url(self):
        return self.PRODUCTION_URL if self.is_production else self.SANDBOX_URL
    
    @property
    def headers(self):
        return {
            'Authorization': f'Bearer {self.api_key}',
            'Content-Type': 'application/json'
        }
    
    def initiate_stk_push(self, phone_number, amount, reference, narrative="Meal Master"):
        phone = self._normalize_phone(phone_number)
        payload = {
            'public_key': self.publishable_key,
            'currency': 'KES',
            'amount': amount,
            'phone_number': phone,
            'api_ref': reference,
            'narrative': narrative
        }
        response = requests.post(
            f"{self.base_url}/api/v1/payment/mpesa-stk-push/",
            json=payload,
            headers=self.headers,
            timeout=30
        )
        return response.json()
    
    def check_stk_status(self, invoice_id):
        response = requests.get(
            f"{self.base_url}/api/v1/payment/status/{invoice_id}/",
            headers=self.headers,
            timeout=30
        )
        return response.json()
    
    def _normalize_phone(self, phone):
        phone = phone.strip().replace(' ', '').replace('-', '')
        if phone.startswith('+'):
            phone = phone[1:]
        elif phone.startswith('0'):
            phone = '254' + phone[1:]
        elif not phone.startswith('254'):
            phone = '254' + phone
        return phone


class SubscriptionManager:
    PLANS = {
        'free': {
            'name': 'Free',
            'price_kes': 0,
            'features': ['Basic food search (20/day)', 'Manual meal tracking', 'Daily calorie target'],
            'limits': {'searches_per_day': 20, 'ai_suggestions': False}
        },
        'pro_monthly': {
            'name': 'Meal Master Pro',
            'price_kes': 499,
            'features': ['Unlimited food search', 'AI meal suggestions', 'Detailed macro tracking', 'Priority support'],
            'limits': {'searches_per_day': -1, 'ai_suggestions': True}
        },
        'pro_annual': {
            'name': 'Meal Master Pro (Annual)',
            'price_kes': 4999,
            'features': ['Everything in Pro', '2 months FREE'],
            'limits': {'searches_per_day': -1, 'ai_suggestions': True}
        }
    }
    
    def __init__(self):
        self.paystack = PaystackService()
        self.intasend = IntaSendService()
    
    def get_user_subscription(self, user_id):
        from app.models import Subscription
        subscription = Subscription.query.filter_by(user_id=user_id, status='active').first()
        
        if not subscription or subscription.is_expired():
            return {'plan': 'free', **self.PLANS['free']}
        
        return {
            'plan': subscription.plan,
            'expires_at': subscription.expires_at.isoformat(),
            'days_remaining': subscription.days_remaining(),
            **self.PLANS.get(subscription.plan, self.PLANS['free'])
        }
    
    def create_subscription(self, user_id, plan, payment_reference, payment_method='mpesa'):
        from app.models import db, Subscription
        
        if 'annual' in plan:
            expires_at = datetime.utcnow() + timedelta(days=365)
        else:
            expires_at = datetime.utcnow() + timedelta(days=30)
        
        subscription = Subscription(
            user_id=user_id,
            plan=plan,
            status='active',
            starts_at=datetime.utcnow(),
            expires_at=expires_at,
            payment_method=payment_method,
            payment_reference=payment_reference
        )
        db.session.add(subscription)
        db.session.commit()
        return subscription


paystack_service = PaystackService()
intasend_service = IntaSendService()
subscription_manager = SubscriptionManager()
