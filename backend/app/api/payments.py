"""
Payments API - M-Pesa and Card Payments
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, User, Payment
from app.services.payment_service import intasend_service, subscription_manager
import uuid

payments_bp = Blueprint('payments', __name__)


@payments_bp.route('/plans', methods=['GET'])
def get_plans():
    return jsonify({'plans': subscription_manager.PLANS})


@payments_bp.route('/subscription', methods=['GET'])
@jwt_required()
def get_subscription():
    user_id = int(get_jwt_identity())
    subscription = subscription_manager.get_user_subscription(user_id)
    return jsonify(subscription)


@payments_bp.route('/checkout/mpesa', methods=['POST'])
@jwt_required()
def checkout_mpesa():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.json or {}
    phone_number = data.get('phone_number')
    plan = data.get('plan', 'pro_monthly')
    
    if not phone_number:
        return jsonify({'error': 'Phone number required'}), 400
    
    if plan not in subscription_manager.PLANS:
        return jsonify({'error': 'Invalid plan'}), 400
    
    plan_details = subscription_manager.PLANS[plan]
    amount = plan_details['price_kes']
    
    if amount == 0:
        return jsonify({'error': 'Cannot purchase free plan'}), 400
    
    reference = f"MM-{user_id}-{uuid.uuid4().hex[:8].upper()}"
    
    try:
        result = intasend_service.initiate_stk_push(
            phone_number=phone_number,
            amount=amount,
            reference=reference,
            narrative=f"Meal Master {plan_details['name']}"
        )
        
        if result.get('invoice'):
            payment = Payment(
                user_id=user_id,
                reference=reference,
                amount=amount,
                currency='KES',
                method='mpesa',
                status='pending',
                invoice_id=result['invoice'].get('invoice_id'),
                plan=plan
            )
            db.session.add(payment)
            db.session.commit()
            
            return jsonify({
                'status': 'pending',
                'message': 'Check your phone for M-Pesa prompt',
                'reference': reference
            })
        
        return jsonify({'error': 'Failed to initiate payment'}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@payments_bp.route('/status/<reference>', methods=['GET'])
@jwt_required()
def check_status(reference):
    user_id = int(get_jwt_identity())
    payment = Payment.query.filter_by(reference=reference, user_id=user_id).first()
    
    if not payment:
        return jsonify({'error': 'Payment not found'}), 404
    
    if payment.status == 'pending' and payment.invoice_id:
        try:
            result = intasend_service.check_stk_status(payment.invoice_id)
            state = result.get('invoice', {}).get('state')
            
            if state == 'COMPLETE':
                payment.status = 'completed'
                subscription_manager.create_subscription(
                    user_id=user_id,
                    plan=payment.plan,
                    payment_reference=reference
                )
                db.session.commit()
            elif state == 'FAILED':
                payment.status = 'failed'
                db.session.commit()
        except:
            pass
    
    return jsonify({
        'reference': payment.reference,
        'status': payment.status,
        'amount': payment.amount,
        'plan': payment.plan
    })


@payments_bp.route('/webhook/intasend', methods=['POST'])
def intasend_webhook():
    data = request.json
    api_ref = data.get('api_ref')
    state = data.get('state')
    
    if api_ref:
        payment = Payment.query.filter_by(reference=api_ref).first()
        if payment and payment.status == 'pending':
            if state == 'COMPLETE':
                payment.status = 'completed'
                subscription_manager.create_subscription(
                    user_id=payment.user_id,
                    plan=payment.plan,
                    payment_reference=api_ref
                )
            elif state == 'FAILED':
                payment.status = 'failed'
            db.session.commit()
    
    return jsonify({'status': 'received'}), 200
