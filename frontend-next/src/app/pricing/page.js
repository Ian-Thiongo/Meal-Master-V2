'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check, ArrowLeft } from 'lucide-react';

export default function PricingPage() {
  const [billing, setBilling] = useState('monthly');

  const plans = [
    {
      name: 'Free',
      price: 0,
      period: 'forever',
      description: 'Get started with basic tracking',
      features: [
        'Basic food search (20/day)',
        'Manual meal tracking',
        'Daily calorie target',
        'TDEE calculator',
      ],
      cta: 'Get Started',
      href: '/signup',
      popular: false,
    },
    {
      name: 'Pro',
      price: billing === 'monthly' ? 499 : 4999,
      period: billing === 'monthly' ? '/month' : '/year',
      description: 'Everything you need for success',
      features: [
        'Unlimited food search',
        'AI-powered meal suggestions',
        'Detailed macro tracking',
        'Weekly meal prep plans',
        'Export your data',
        'Priority support',
        '300K+ Kenya foods',
      ],
      cta: 'Start Pro',
      href: '/checkout?plan=' + (billing === 'monthly' ? 'pro_monthly' : 'pro_annual'),
      popular: true,
      savings: billing === 'annual' ? 'Save KES 990!' : null,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <nav className="border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="flex items-center gap-2 text-white">
              <ArrowLeft className="w-5 h-5" />
              <span>Back</span>
            </Link>
            <Link href="/" className="flex items-center gap-2">
              <span className="text-2xl">🍽️</span>
              <span className="text-xl font-bold text-white">Meal Master</span>
            </Link>
            <div className="w-20"></div>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-12">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-white mb-4"
          >
            Simple, Transparent Pricing
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-slate-400"
          >
            Choose the plan that fits your goals
          </motion.p>
        </div>

        {/* Billing Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex justify-center mb-12"
        >
          <div className="bg-slate-800 p-1 rounded-full flex">
            <button
              onClick={() => setBilling('monthly')}
              className={`px-6 py-2 rounded-full font-medium transition ${
                billing === 'monthly'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBilling('annual')}
              className={`px-6 py-2 rounded-full font-medium transition flex items-center gap-2 ${
                billing === 'annual'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Annual
              <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">
                -17%
              </span>
            </button>
          </div>
        </motion.div>

        {/* Plans */}
        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className={`relative bg-slate-800 rounded-xl p-5 border ${
                plan.popular ? 'border-violet-500' : 'border-slate-700'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-gradient-to-r from-violet-600 to-blue-600 text-white text-xs font-medium px-3 py-1 rounded-full">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="mb-4">
                <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>
                <p className="text-sm text-slate-400">{plan.description}</p>
              </div>

              <div className="mb-4">
                <span className="text-3xl font-bold text-white">
                  {plan.price === 0 ? 'Free' : `KES ${plan.price.toLocaleString()}`}
                </span>
                {plan.price > 0 && (
                  <span className="text-sm text-slate-400">{plan.period}</span>
                )}
                {plan.savings && (
                  <p className="text-green-400 text-xs mt-1">{plan.savings}</p>
                )}
              </div>

              <ul className="space-y-2 mb-5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-slate-300">{feature}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={plan.href}
                className={`block w-full py-2.5 rounded-lg font-semibold text-center text-sm transition ${
                  plan.popular
                    ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white hover:opacity-90'
                    : 'bg-slate-700 text-white hover:bg-slate-600'
                }`}
              >
                {plan.cta}
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Trust badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 flex flex-wrap justify-center gap-8 text-slate-400"
        >
          <div className="flex items-center gap-2">
            <span>🔒</span>
            <span>Secure Payments</span>
          </div>
          <div className="flex items-center gap-2">
            <span>📱</span>
            <span>M-Pesa Supported</span>
          </div>
          <div className="flex items-center gap-2">
            <span>↩️</span>
            <span>Cancel Anytime</span>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
