'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Phone, CreditCard, Loader2, CheckCircle, Shield } from 'lucide-react';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';

export default function CheckoutPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const planParam = searchParams.get('plan') || 'pro_monthly';

  const [paymentMethod, setPaymentMethod] = useState('mpesa');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(null); // null, 'pending', 'success', 'failed'
  const [reference, setReference] = useState(null);

  const plans = {
    pro_monthly: {
      name: 'Meal Master Pro',
      price: 499,
      period: 'month',
      features: ['Unlimited food search', '342 Kenya foods 🇰🇪', 'AI meal suggestions', 'Priority support'],
    },
    pro_annual: {
      name: 'Meal Master Pro (Annual)',
      price: 4999,
      period: 'year',
      features: ['Everything in monthly', '2 months FREE', 'Early access to features'],
    },
  };

  const selectedPlan = plans[planParam] || plans.pro_monthly;

  // Poll payment status
  useEffect(() => {
    if (reference && paymentStatus === 'pending') {
      const interval = setInterval(async () => {
        try {
          const { data } = await apiClient.get(`/payments/status/${reference}`);
          if (data.status === 'completed') {
            setPaymentStatus('success');
            clearInterval(interval);
            toast.success('Payment successful! Welcome to Pro! 🎉');
            setTimeout(() => router.push('/dashboard'), 2000);
          } else if (data.status === 'failed') {
            setPaymentStatus('failed');
            clearInterval(interval);
            toast.error('Payment failed. Please try again.');
          }
        } catch (error) {
          console.error('Status check error:', error);
        }
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [reference, paymentStatus, router]);

  const formatPhoneNumber = (value) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 4) return numbers;
    if (numbers.length <= 7) return `${numbers.slice(0, 4)} ${numbers.slice(4)}`;
    return `${numbers.slice(0, 4)} ${numbers.slice(4, 7)} ${numbers.slice(7, 10)}`;
  };

  const handleMpesaPayment = async () => {
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    
    if (cleanPhone.length < 9) {
      toast.error('Please enter a valid phone number');
      return;
    }

    setLoading(true);
    try {
      const { data } = await apiClient.post('/payments/checkout/mpesa', {
        phone_number: cleanPhone,
        plan: planParam,
      });

      if (data.status === 'pending') {
        setReference(data.reference);
        setPaymentStatus('pending');
        toast.success('Check your phone for M-Pesa prompt!');
      } else {
        toast.error(data.error || 'Failed to initiate payment');
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCardPayment = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.post('/payments/checkout/card', {
        plan: planParam,
      });

      if (data.authorization_url) {
        window.location.href = data.authorization_url;
      } else {
        toast.error('Failed to initialize card payment');
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  // Payment pending screen
  if (paymentStatus === 'pending') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-slate-800 rounded-2xl p-8 max-w-md w-full text-center border border-slate-700"
        >
          <div className="relative mx-auto w-24 h-24 mb-6">
            <div className="absolute inset-0 bg-green-500/20 rounded-full animate-ping" />
            <div className="relative w-24 h-24 bg-green-500/10 rounded-full flex items-center justify-center">
              <Phone className="w-12 h-12 text-green-400" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-white mb-2">Check Your Phone</h2>
          <p className="text-slate-400 mb-6">
            Enter your M-Pesa PIN to complete the payment of KES {selectedPlan.price}
          </p>

          <div className="flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Waiting for payment confirmation...</span>
          </div>

          <button
            onClick={() => {
              setPaymentStatus(null);
              setReference(null);
            }}
            className="mt-6 text-sm text-violet-400 hover:text-violet-300"
          >
            Cancel and try again
          </button>
        </motion.div>
      </div>
    );
  }

  // Payment success screen
  if (paymentStatus === 'success') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-slate-800 rounded-2xl p-8 max-w-md w-full text-center border border-slate-700"
        >
          <div className="mx-auto w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mb-6">
            <CheckCircle className="w-12 h-12 text-green-400" />
          </div>

          <h2 className="text-2xl font-bold text-white mb-2">Payment Successful! 🎉</h2>
          <p className="text-slate-400 mb-6">
            Welcome to Meal Master Pro! You now have access to all premium features.
          </p>

          <Link
            href="/dashboard"
            className="inline-block w-full py-3 bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-xl font-semibold"
          >
            Go to Dashboard
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="border-b border-slate-800">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/pricing" className="text-slate-400 hover:text-white">
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <h1 className="text-xl font-semibold text-white">Checkout</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Order Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-800 rounded-2xl p-6 border border-slate-700 mb-6"
        >
          <h2 className="text-lg font-semibold text-white mb-4">Order Summary</h2>
          
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="font-medium text-white">{selectedPlan.name}</p>
              <p className="text-sm text-slate-400">Billed {selectedPlan.period}ly</p>
            </div>
            <p className="text-xl font-bold text-white">KES {selectedPlan.price.toLocaleString()}</p>
          </div>

          <ul className="space-y-2">
            {selectedPlan.features.map((feature, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-slate-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                {feature}
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Payment Method */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-slate-800 rounded-2xl p-6 border border-slate-700 mb-6"
        >
          <h2 className="text-lg font-semibold text-white mb-4">Payment Method</h2>

          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              onClick={() => setPaymentMethod('mpesa')}
              className={`p-4 rounded-xl border-2 transition ${
                paymentMethod === 'mpesa'
                  ? 'border-green-500 bg-green-500/10'
                  : 'border-slate-600 hover:border-slate-500'
              }`}
            >
              <div className="text-2xl mb-1">📱</div>
              <p className="font-medium text-white">M-Pesa</p>
              <p className="text-xs text-slate-400">Pay with Safaricom</p>
            </button>

            <button
              onClick={() => setPaymentMethod('card')}
              className={`p-4 rounded-xl border-2 transition ${
                paymentMethod === 'card'
                  ? 'border-violet-500 bg-violet-500/10'
                  : 'border-slate-600 hover:border-slate-500'
              }`}
            >
              <div className="text-2xl mb-1">💳</div>
              <p className="font-medium text-white">Card</p>
              <p className="text-xs text-slate-400">Visa / Mastercard</p>
            </button>
          </div>

          {/* M-Pesa Form */}
          {paymentMethod === 'mpesa' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
            >
              <label className="block text-sm text-slate-400 mb-2">M-Pesa Phone Number</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">+254</span>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(formatPhoneNumber(e.target.value))}
                  placeholder="7XX XXX XXX"
                  className="w-full pl-16 pr-4 py-3 bg-slate-700 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              <p className="text-xs text-slate-500 mt-2">
                You'll receive an STK push to enter your PIN
              </p>
            </motion.div>
          )}

          {paymentMethod === 'card' && (
            <p className="text-sm text-slate-400">
              You'll be redirected to a secure payment page.
            </p>
          )}
        </motion.div>

        {/* Security Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex items-center justify-center gap-2 text-slate-500 mb-6"
        >
          <Shield className="w-4 h-4" />
          <span className="text-sm">Secured by {paymentMethod === 'mpesa' ? 'IntaSend' : 'Paystack'}</span>
        </motion.div>

        {/* Pay Button */}
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          onClick={paymentMethod === 'mpesa' ? handleMpesaPayment : handleCardPayment}
          disabled={loading}
          className="w-full py-4 bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-xl font-semibold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              {paymentMethod === 'mpesa' ? <Phone className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
              Pay KES {selectedPlan.price.toLocaleString()}
            </>
          )}
        </motion.button>
      </main>
    </div>
  );
}
