'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Search, Plus, Flame, Target, TrendingUp, Utensils, Sparkles, RefreshCw, Loader2, Trash2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useTodaysMeals, useUser, useGenerateMealPlan, useRemoveMeal } from '@/hooks/useQueries';
import toast from 'react-hot-toast';

// Emoji map for meal types
const MEAL_EMOJIS = {
  breakfast: '🍳',
  lunch: '🥗',
  dinner: '🍽️',
  snack: '🍎',
};

// Color map for meal types
const MEAL_COLORS = {
  breakfast: 'from-orange-500 to-amber-500',
  lunch: 'from-green-500 to-emerald-500',
  dinner: 'from-violet-500 to-purple-500',
  snack: 'from-pink-500 to-rose-500',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: todaysMeals, isLoading: mealsLoading, refetch } = useTodaysMeals();
  const { data: profile } = useUser();
  const generateMutation = useGenerateMealPlan();
  const removeMealMutation = useRemoveMeal();

  const tdee = profile?.tdee || 2000;
  const consumed = todaysMeals?.total_calories || 0;
  const remaining = Math.max(0, tdee - consumed);
  const progress = Math.min(100, (consumed / tdee) * 100);

  const handleGeneratePlan = async () => {
    try {
      await generateMutation.mutateAsync();
      toast.success('Meal plan generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to generate meal plan');
    }
  };

  const handleRemoveMeal = async (mealId) => {
    if (!todaysMeals?.id) return;
    try {
      await removeMealMutation.mutateAsync({
        planId: todaysMeals.id,
        mealId: mealId
      });
      toast.success('Meal removed');
    } catch (error) {
      toast.error('Failed to remove meal');
    }
  };

  // Group meals by type
  const mealsByType = todaysMeals?.meals?.reduce((acc, meal) => {
    const type = meal.meal_type || 'other';
    if (!acc[type]) acc[type] = [];
    acc[type].push(meal);
    return acc;
  }, {}) || {};

  const hasMeals = todaysMeals?.meals?.length > 0;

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
                  {profile?.username?.charAt(0)?.toUpperCase() || 'U'}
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
            Welcome back, {profile?.username || 'there'}! 👋
          </h1>
          <p className="text-slate-400">Here&apos;s your nutrition summary for today</p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { icon: Flame, label: 'Calories', value: Math.round(consumed), unit: 'kcal', color: 'from-orange-500 to-red-500' },
            { icon: Target, label: 'Target', value: Math.round(tdee), unit: 'kcal', color: 'from-violet-500 to-purple-500' },
            { icon: TrendingUp, label: 'Remaining', value: Math.round(remaining), unit: 'kcal', color: 'from-green-500 to-emerald-500' },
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
            {Math.round(consumed)} of {Math.round(tdee)} kcal consumed
          </p>
        </motion.div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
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

          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            whileHover={{ scale: 1.02 }}
            onClick={handleGeneratePlan}
            disabled={generateMutation.isPending}
            className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-6 cursor-pointer text-left disabled:opacity-50"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                {generateMutation.isPending ? (
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                ) : (
                  <Sparkles className="w-6 h-6 text-white" />
                )}
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white">
                  {hasMeals ? 'Regenerate Plan' : 'Generate Meal Plan'}
                </h3>
                <p className="text-emerald-100">
                  {generateMutation.isPending ? 'Generating...' : 'AI-powered daily meals'}
                </p>
              </div>
            </div>
          </motion.button>
        </div>

        {/* Today's Meal Plan */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-slate-800 rounded-2xl p-6 border border-slate-700"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">Today&apos;s Meal Plan</h2>
            {hasMeals && (
              <button
                onClick={() => refetch()}
                className="text-slate-400 hover:text-white transition p-2"
                title="Refresh"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            )}
          </div>

          {mealsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
            </div>
          ) : hasMeals ? (
            <div className="space-y-6">
              {/* Render meals by type */}
              {['breakfast', 'lunch', 'dinner', 'snack'].map((mealType) => {
                const meals = mealsByType[mealType];
                if (!meals || meals.length === 0) return null;

                return (
                  <div key={mealType} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{MEAL_EMOJIS[mealType]}</span>
                      <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wide">
                        {mealType}
                      </h3>
                    </div>
                    {meals.map((meal) => (
                      <div
                        key={meal.id}
                        className="flex items-center justify-between p-4 bg-slate-700/50 rounded-xl group"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-lg bg-gradient-to-r ${MEAL_COLORS[mealType] || 'from-gray-500 to-gray-600'} flex items-center justify-center`}>
                            <span className="text-lg">{MEAL_EMOJIS[mealType] || '🍽️'}</span>
                          </div>
                          <div>
                            <p className="text-white font-medium">{meal.food_name}</p>
                            <div className="flex items-center gap-3 text-xs text-slate-400">
                              <span>{meal.servings} serving{meal.servings !== 1 ? 's' : ''}</span>
                              {meal.protein > 0 && <span>P: {Math.round(meal.protein)}g</span>}
                              {meal.carbs > 0 && <span>C: {Math.round(meal.carbs)}g</span>}
                              {meal.fats > 0 && <span>F: {Math.round(meal.fats)}g</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-slate-300 font-medium">{Math.round(meal.calories)} kcal</span>
                          <button
                            onClick={() => handleRemoveMeal(meal.id)}
                            className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition p-1"
                            title="Remove meal"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}

              {/* Summary */}
              <div className="mt-6 pt-6 border-t border-slate-700">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Total Calories</span>
                  <span className="text-xl font-bold text-white">{Math.round(consumed)} kcal</span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-slate-400">Target</span>
                  <span className="text-slate-300">{Math.round(tdee)} kcal</span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-slate-400">Difference</span>
                  <span className={consumed <= tdee ? 'text-green-400' : 'text-orange-400'}>
                    {consumed <= tdee ? '-' : '+'}{Math.abs(Math.round(tdee - consumed))} kcal
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-700 rounded-full flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-slate-500" />
              </div>
              <h3 className="text-lg font-medium text-white mb-2">No meal plan for today</h3>
              <p className="text-slate-400 mb-6 max-w-sm mx-auto">
                Generate a personalized meal plan based on your TDEE and dietary preferences
              </p>
              <button
                onClick={handleGeneratePlan}
                disabled={generateMutation.isPending}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-medium hover:opacity-90 transition disabled:opacity-50"
              >
                {generateMutation.isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Generate Meal Plan
                  </>
                )}
              </button>
              <p className="mt-4 text-sm text-slate-500">
                Or <Link href="/search" className="text-violet-400 hover:text-violet-300">search and add meals manually</Link>
              </p>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
