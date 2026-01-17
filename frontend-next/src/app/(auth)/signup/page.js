'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Mail, Lock, User, ArrowLeft, ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '@/lib/api';

/**
 * SignupPage with improved OTP UX
 * 
 * FIXES APPLIED:
 * 1. Paste Support: Paste full 6-digit code into first input, auto-fills all boxes
 * 2. Auto-Submit: Automatically verifies when 6th digit is entered
 * 3. Resend Timer: 30-second countdown prevents spam
 * 4. State Persistence: Email saved to sessionStorage survives page refresh
 */
export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1); // 1: Email, 2: Verify Code, 3: Create Account
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Form data
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
  });
  
  // OTP state - 6 separate digits
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef([]);
  
  // Resend timer state
  const [resendTimer, setResendTimer] = useState(0);
  const [canResend, setCanResend] = useState(true);

  // ============================================
  // SESSION STORAGE PERSISTENCE
  // ============================================
  
  // Restore state from sessionStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedEmail = sessionStorage.getItem('signup_email');
      const savedStep = sessionStorage.getItem('signup_step');
      
      if (savedEmail) {
        setFormData(prev => ({ ...prev, email: savedEmail }));
      }
      
      if (savedStep) {
        const stepNum = parseInt(savedStep, 10);
        // Only restore to step 2 if email exists (don't restore to step 3)
        if (stepNum === 2 && savedEmail) {
          setStep(2);
          startResendTimer(); // Start timer since they're on OTP step
        }
      }
    }
  }, []);
  
  // Save email and step to sessionStorage when they change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (formData.email) {
        sessionStorage.setItem('signup_email', formData.email);
      }
      sessionStorage.setItem('signup_step', step.toString());
    }
  }, [formData.email, step]);
  
  // Clear sessionStorage on successful signup
  const clearSessionStorage = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('signup_email');
      sessionStorage.removeItem('signup_step');
    }
  };

  // ============================================
  // RESEND TIMER LOGIC
  // ============================================
  
  const startResendTimer = useCallback(() => {
    setCanResend(false);
    setResendTimer(30);
  }, []);
  
  // Countdown effect
  useEffect(() => {
    if (resendTimer > 0) {
      const interval = setInterval(() => {
        setResendTimer(prev => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [resendTimer]);

  // ============================================
  // OTP INPUT HANDLERS
  // ============================================
  
  // Handle individual digit input
  const handleOtpChange = (index, value) => {
    // Only allow digits
    const digit = value.replace(/\D/g, '').slice(-1);
    
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    
    // Auto-focus next input
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
    
    // Auto-submit when all 6 digits are filled
    const fullCode = newOtp.join('');
    if (fullCode.length === 6 && !newOtp.includes('')) {
      // Small delay to let the UI update
      setTimeout(() => {
        handleVerifyCode(null, fullCode);
      }, 100);
    }
  };
  
  // Handle paste - auto-fill all 6 boxes
  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text');
    const digits = pastedData.replace(/\D/g, '').slice(0, 6);
    
    if (digits.length > 0) {
      const newOtp = ['', '', '', '', '', ''];
      for (let i = 0; i < digits.length && i < 6; i++) {
        newOtp[i] = digits[i];
      }
      setOtp(newOtp);
      
      // Focus the next empty input or the last one
      const nextEmptyIndex = newOtp.findIndex(d => d === '');
      if (nextEmptyIndex !== -1) {
        otpRefs.current[nextEmptyIndex]?.focus();
      } else {
        otpRefs.current[5]?.focus();
        
        // Auto-submit if all 6 digits were pasted
        if (digits.length === 6) {
          setTimeout(() => {
            handleVerifyCode(null, digits);
          }, 100);
        }
      }
    }
  };
  
  // Handle backspace - move to previous input
  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };
  
  // Get complete OTP code
  const getOtpCode = () => otp.join('');

  // ============================================
  // FORM HANDLERS
  // ============================================
  
  // Step 1: Send verification code
  const handleSendCode = async (e) => {
    if (e) e.preventDefault();
    
    if (!formData.email) {
      toast.error('Please enter your email');
      return;
    }
    
    setLoading(true);
    try {
      await apiClient.post('/send-code', {
        email: formData.email,
        purpose: 'signup'
      });
      toast.success('Verification code sent to your email!');
      setStep(2);
      startResendTimer();
      
      // Reset OTP inputs
      setOtp(['', '', '', '', '', '']);
      
      // Focus first OTP input after transition
      setTimeout(() => {
        otpRefs.current[0]?.focus();
      }, 300);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to send code');
    } finally {
      setLoading(false);
    }
  };
  
  // Resend code handler
  const handleResendCode = async () => {
    if (!canResend) return;
    
    setLoading(true);
    try {
      await apiClient.post('/send-code', {
        email: formData.email,
        purpose: 'signup'
      });
      toast.success('New code sent!');
      startResendTimer();
      
      // Reset OTP inputs
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to resend code');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify code (can be called with code parameter for auto-submit)
  const handleVerifyCode = async (e, codeOverride = null) => {
    if (e) e.preventDefault();
    
    const code = codeOverride || getOtpCode();
    
    if (code.length !== 6) {
      toast.error('Please enter the complete 6-digit code');
      return;
    }
    
    setLoading(true);
    try {
      await apiClient.post('/verify-code', {
        email: formData.email,
        code: code,
        purpose: 'signup'
      });
      toast.success('Code verified!');
      setStep(3);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Invalid code');
      // Clear OTP on error
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Create account
  const handleSignup = async (e) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    
    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    
    setLoading(true);
    try {
      const { data } = await apiClient.post('/signup', {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        code: getOtpCode()
      });
      
      // Clear sessionStorage
      clearSessionStorage();
      
      // Save token and redirect
      localStorage.setItem('token', data.access_token);
      toast.success('Account created successfully!');
      router.push('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };
  
  // Go back handler
  const handleBack = () => {
    if (step === 2) {
      setStep(1);
      setOtp(['', '', '', '', '', '']);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-900">
      {/* Left side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold text-white mb-2">
              <span>🍽️</span> Meal Master
            </Link>
            <p className="text-slate-400">Create your free account</p>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center justify-center gap-2 mb-8">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
                  step >= s 
                    ? 'bg-violet-600 text-white' 
                    : 'bg-slate-700 text-slate-400'
                }`}>
                  {step > s ? <CheckCircle className="w-5 h-5" /> : s}
                </div>
                {s < 3 && (
                  <div className={`w-12 h-1 mx-1 transition-all ${step > s ? 'bg-violet-600' : 'bg-slate-700'}`} />
                )}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {/* Step 1: Email */}
            {step === 1 && (
              <motion.form
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleSendCode}
                className="space-y-6"
              >
                <div className="text-center mb-4">
                  <h2 className="text-xl font-semibold text-white">Enter your email</h2>
                  <p className="text-sm text-slate-400">We'll send you a verification code</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      placeholder="you@example.com"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-xl font-semibold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      Send Code
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              </motion.form>
            )}

            {/* Step 2: Verify Code - IMPROVED OTP UX */}
            {step === 2 && (
              <motion.form
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleVerifyCode}
                className="space-y-6"
              >
                <div className="text-center mb-4">
                  <h2 className="text-xl font-semibold text-white">Check your email</h2>
                  <p className="text-sm text-slate-400">
                    Enter the 6-digit code sent to <span className="text-violet-400">{formData.email}</span>
                  </p>
                </div>
                
                {/* OTP Input Boxes */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-3 text-center">
                    Verification Code
                  </label>
                  <div className="flex justify-center gap-2">
                    {otp.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => (otpRefs.current[index] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        onPaste={index === 0 ? handleOtpPaste : undefined}
                        className="w-12 h-14 text-center text-2xl font-bold bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all"
                        autoFocus={index === 0}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 mt-2 text-center">
                    Tip: You can paste the full code
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleBack}
                    className="flex-1 py-3 bg-slate-700 text-white rounded-xl font-semibold hover:bg-slate-600 transition flex items-center justify-center gap-2"
                  >
                    <ArrowLeft className="w-5 h-5" />
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading || getOtpCode().length !== 6}
                    className="flex-1 py-3 bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-xl font-semibold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        Verify
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>

                {/* Resend Code with Timer */}
                <div className="text-center">
                  {canResend ? (
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={loading}
                      className="text-sm text-violet-400 hover:text-violet-300 transition disabled:opacity-50"
                    >
                      Didn't receive code? Resend
                    </button>
                  ) : (
                    <p className="text-sm text-slate-500">
                      Resend code in <span className="text-violet-400 font-medium">{resendTimer}s</span>
                    </p>
                  )}
                </div>
              </motion.form>
            )}

            {/* Step 3: Account Details */}
            {step === 3 && (
              <motion.form
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleSignup}
                className="space-y-5"
              >
                <div className="text-center mb-4">
                  <h2 className="text-xl font-semibold text-white">Create your account</h2>
                  <p className="text-sm text-slate-400">Just a few more details</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Username</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      placeholder="johndoe"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full pl-10 pr-12 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-xl font-semibold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    'Create Account'
                  )}
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          <p className="mt-8 text-center text-slate-400">
            Already have an account?{' '}
            <Link href="/login" className="text-violet-400 hover:text-violet-300 font-medium">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>

      {/* Right side - Gradient */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-violet-600 items-center justify-center p-12">
        <div className="text-center text-white">
          <div className="text-8xl mb-6">🥗</div>
          <h2 className="text-4xl font-bold mb-4">Start Your Journey</h2>
          <p className="text-xl text-blue-100">Join thousands eating healthier</p>
        </div>
      </div>
    </div>
  );
}