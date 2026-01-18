'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Utensils, Target, TrendingUp, Smartphone, Calculator, Database, Calendar, PieChart, Save } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 transition-colors">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🍽️</span>
              <span className="text-xl font-bold text-slate-900 dark:text-white">Meal Master</span>
            </div>
            <div className="flex items-center gap-4">
              <ThemeToggle />
              <Link href="/login" className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition">
                Login
              </Link>
              <Link
                href="/signup"
                className="bg-gradient-to-r from-violet-600 to-blue-600 text-white px-4 py-2 rounded-full font-medium hover:shadow-lg hover:shadow-violet-500/25 transition"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-5xl md:text-7xl font-bold text-slate-900 dark:text-white mb-6">
              Master Your
              <span className="bg-gradient-to-r from-violet-600 to-blue-600 dark:from-violet-400 dark:to-blue-400 bg-clip-text text-transparent"> Nutrition</span>
            </h1>
            <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto mb-8">
              Track your meals, calculate your TDEE, and reach your health goals with Kenya&apos;s smartest nutrition app.
            </p>
            <div className="flex gap-4 justify-center">
              <Link
                href="/signup"
                className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-blue-600 text-white px-8 py-4 rounded-full font-semibold text-lg hover:shadow-xl hover:shadow-violet-500/25 transition transform hover:-translate-y-1"
              >
                Start Free <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href="/pricing"
                className="flex items-center gap-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-8 py-4 rounded-full font-semibold text-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition border border-slate-300 dark:border-slate-600"
              >
                View Pricing
              </Link>
            </div>
          </motion.div>

          {/* Floating food emojis */}
          <div className="relative h-20 mt-12">
            {['🥗', '🍗', '🥑', '🍳', '🥩', '🍌'].map((emoji, i) => (
              <motion.span
                key={i}
                className="absolute text-4xl"
                style={{ left: `${15 + i * 14}%` }}
                animate={{ y: [0, -15, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: i * 0.2 }}
              >
                {emoji}
              </motion.span>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Meal Master Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">
              Why Choose <span className="bg-gradient-to-r from-violet-600 to-blue-600 dark:from-violet-400 dark:to-blue-400 bg-clip-text text-transparent">Meal Master</span>
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
              The most comprehensive nutrition tracking app built specifically for Kenya
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Calculator,
                title: 'Precision TDEE Calculation',
                desc: 'Scientifically accurate calorie targets using the Mifflin-St Jeor equation, customized to your body and activity level.',
                color: 'violet'
              },
              {
                icon: Database,
                title: 'Over 300K+ Foods Available',
                desc: 'Access our extensive database including 342 verified Kenyan local foods plus the complete USDA nutrition database.',
                color: 'blue'
              },
              {
                icon: Calendar,
                title: 'Daily Meal Plans',
                desc: 'Automatically generated meal plans that track your breakfast, lunch, dinner, and snacks throughout the day.',
                color: 'green'
              },
              {
                icon: PieChart,
                title: 'Macro Tracking',
                desc: 'Monitor your protein, carbohydrates, and fats to ensure a balanced diet that matches your fitness goals.',
                color: 'orange'
              },
              {
                icon: Save,
                title: 'Save Your Progress',
                desc: 'Your nutrition history is securely stored and accessible anytime. Track your journey from day one.',
                color: 'pink'
              },
              {
                icon: Smartphone,
                title: 'M-Pesa Integration',
                desc: 'Upgrade to Pro seamlessly with M-Pesa STK Push - no card needed. Built for the Kenyan market.',
                color: 'cyan'
              },
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm p-6 rounded-2xl border border-slate-200 dark:border-slate-700/50 hover:border-violet-300 dark:hover:border-violet-500/30 hover:bg-white/80 dark:hover:bg-slate-800/80 transition-all group"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
                  feature.color === 'violet' ? 'bg-violet-500/20' :
                  feature.color === 'blue' ? 'bg-blue-500/20' :
                  feature.color === 'green' ? 'bg-green-500/20' :
                  feature.color === 'orange' ? 'bg-orange-500/20' :
                  feature.color === 'pink' ? 'bg-pink-500/20' :
                  'bg-cyan-500/20'
                }`}>
                  <feature.icon className={`w-6 h-6 ${
                    feature.color === 'violet' ? 'text-violet-600 dark:text-violet-400' :
                    feature.color === 'blue' ? 'text-blue-600 dark:text-blue-400' :
                    feature.color === 'green' ? 'text-green-600 dark:text-green-400' :
                    feature.color === 'orange' ? 'text-orange-600 dark:text-orange-400' :
                    feature.color === 'pink' ? 'text-pink-600 dark:text-pink-400' :
                    'text-cyan-600 dark:text-cyan-400'
                  }`} />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2 group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-slate-100 dark:bg-slate-800/50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white text-center mb-12">
            Everything you need to eat healthier
          </h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Utensils, title: '300K+ Foods', desc: 'Search local Kenya foods and international dishes' },
              { icon: Target, title: 'TDEE Calculator', desc: 'Personalized calorie targets based on your goals' },
              { icon: TrendingUp, title: 'Track Progress', desc: 'Visual charts to monitor your nutrition journey' },
              { icon: Smartphone, title: 'M-Pesa Payments', desc: 'Easy subscription with M-Pesa STK Push' },
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-violet-300 dark:hover:border-violet-500/50 transition"
              >
                <feature.icon className="w-10 h-10 text-violet-600 dark:text-violet-400 mb-4" />
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">{feature.title}</h3>
                <p className="text-slate-600 dark:text-slate-400">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-6">
            Ready to transform your health?
          </h2>
          <p className="text-xl text-slate-600 dark:text-slate-400 mb-8">
            Join thousands of Kenyans already using Meal Master
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-violet-600 to-blue-600 text-white px-8 py-4 rounded-full font-semibold text-lg hover:shadow-xl hover:shadow-violet-500/25 transition"
          >
            Get Started - It&apos;s Free <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-slate-200 dark:border-slate-700">
        <div className="max-w-7xl mx-auto text-center text-slate-600 dark:text-slate-400">
          <p>© 2025 Meal Master. Made with 💜 in Kenya</p>
        </div>
      </footer>
    </main>
  );
}
