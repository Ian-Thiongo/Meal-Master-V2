'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Search, Plus, Flame, Target, TrendingUp, Utensils } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useTodaysMeals, useUser } from '@/hooks/useQueries';

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: todaysMeals, isLoading: mealsLoading } = useTodaysMeals();
  const { data: profile } = useUser();

  const tdee = profile?.tdee || 2000;
  const consumed = todaysMeals?.total_calories || 0;
  const remaining = Math.max(0, tdee - consumed);
  const progress = Math.min(100, (consumed / tdee) * 100);

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800/50 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🍽️</span>
              <span className="text-xl font-bold text-white">Meal Master</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/search" className="text-slate-300 hover:text-white transition">
                <Search className="w-5 h-5" />
              </Link>
              <Link href="/profile" className="flex items-center gap-2 text-slate-300 hover:text-white transition">
                <div className="w-8 h-8 bg-gradient-to-r from-violet-600 to-blue-600 rounded-full flex items-center justify-center text-white font-medium">
                  {user?.name?.charAt(0) || 'U'}
                </div>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-white mb-2">
            Welcome back, {user?.name?.split(' ')[0] || 'there'}! 👋
          </h1>
          <p className="text-slate-400">Here's your nutrition summary for today</p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { icon: Flame, label: 'Calories', value: consumed, unit: 'kcal', color: 'from-orange-500 to-red-500' },
            { icon: Target, label: 'Target', value: tdee, unit: 'kcal', color: 'from-violet-500 to-purple-500' },
            { icon: TrendingUp, label: 'Remaining', value: remaining, unit: 'kcal', color: 'from-green-500 to-emerald-500' },
            { icon: Utensils, label: 'Meals', value: todaysMeals?.meals?.length || 0, unit: 'today', color: 'from-blue-500 to-cyan-500' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-slate-800 rounded-2xl p-6 border border-slate-700"
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${stat.color} flex items-center justify-center mb-4`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <p className="text-slate-400 text-sm">{stat.label}</p>
              <p className="text-2xl font-bold text-white">
                {stat.value.toLocaleString()} <span className="text-sm text-slate-400">{stat.unit}</span>
              </p>
            </motion.div>
          ))}
        </div>

        {/* Progress Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-slate-800 rounded-2xl p-6 border border-slate-700 mb-8"
        >
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-white">Daily Progress</h2>
            <span className="text-slate-400">{Math.round(progress)}%</span>
          </div>
          <div className="h-4 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className={`h-full rounded-full ${progress >= 100 ? 'bg-green-500' : 'bg-gradient-to-r from-violet-500 to-blue-500'}`}
            />
          </div>
          <p className="mt-2 text-sm text-slate-400">
            {consumed} of {tdee} kcal consumed
          </p>
        </motion.div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link href="/search">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              whileHover={{ scale: 1.02 }}
              className="bg-gradient-to-r from-violet-600 to-blue-600 rounded-2xl p-6 cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Plus className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white">Add Meal</h3>
                  <p className="text-violet-100">Search and log your food</p>
                </div>
              </div>
            </motion.div>
          </Link>

          <Link href="/pricing">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              whileHover={{ scale: 1.02 }}
              className="bg-slate-800 border border-slate-700 rounded-2xl p-6 cursor-pointer hover:border-violet-500/50 transition"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-r from-amber-500 to-orange-500 rounded-xl flex items-center justify-center">
                  <span className="text-xl">⭐</span>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white">Upgrade to Pro</h3>
                  <p className="text-slate-400">Unlock AI meal suggestions</p>
                </div>
              </div>
            </motion.div>
          </Link>
        </div>

        {/* Today's Meals */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="mt-8 bg-slate-800 rounded-2xl p-6 border border-slate-700"
        >
          <h2 className="text-lg font-semibold text-white mb-4">Today's Meals</h2>
          {mealsLoading ? (
            <p className="text-slate-400">Loading...</p>
          ) : todaysMeals?.meals?.length > 0 ? (
            <div className="space-y-3">
              {todaysMeals.meals.map((meal, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{meal.meal_type === 'breakfast' ? '🍳' : meal.meal_type === 'lunch' ? '🥗' : '🍽️'}</span>
                    <div>
                      <p className="text-white font-medium">{meal.food_name}</p>
                      <p className="text-sm text-slate-400 capitalize">{meal.meal_type}</p>
                    </div>
                  </div>
                  <span className="text-slate-300">{Math.round(meal.calories)} kcal</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-slate-400 mb-4">No meals logged yet</p>
              <Link href="/search" className="text-violet-400 hover:text-violet-300">
                + Add your first meal
              </Link>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
