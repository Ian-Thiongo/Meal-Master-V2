'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ArrowLeft, Plus, Flame, Star, Loader2, X, Check } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';
import debounce from 'lodash/debounce';

export default function SearchPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [mealType, setMealType] = useState('lunch');
  const [servings, setServings] = useState(1);
  const [adding, setAdding] = useState(false);
  const [showKenyaOnly, setShowKenyaOnly] = useState(false);

  // Debounced search
  const searchFoods = useCallback(
    debounce(async (searchQuery) => {
      if (searchQuery.length < 2) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const { data } = await apiClient.get('/food/search', {
          params: { 
            q: searchQuery,
            kenya_only: showKenyaOnly 
          }
        });
        setResults(data.results || data.foods || []);
      } catch (error) {
        console.error('Search error:', error);
        toast.error('Search failed');
      } finally {
        setLoading(false);
      }
    }, 300),
    [showKenyaOnly]
  );

  useEffect(() => {
    searchFoods(query);
  }, [query, searchFoods]);

  const handleAddMeal = async () => {
    if (!selectedFood) return;

    setAdding(true);
    try {
      // Get today's meal plan first
      const { data: todayPlan } = await apiClient.get('/meals/plans/today');
      const planId = todayPlan.id;

      // Add meal to plan
      await apiClient.post(`/meals/plans/${planId}/meals`, {
        food_name: selectedFood.name || selectedFood.description,
        calories: (selectedFood.nutrients?.Energy_kcal || selectedFood.calories || 0) * servings,
        protein: (selectedFood.nutrients?.Protein_g || selectedFood.protein || 0) * servings,
        carbs: (selectedFood.nutrients?.Carbohydrate_g || selectedFood.carbs || 0) * servings,
        fat: (selectedFood.nutrients?.Fat_g || selectedFood.fat || 0) * servings,
        meal_type: mealType,
        servings: servings,
        fdc_id: selectedFood.fdcId || selectedFood.code
      });

      toast.success(`Added ${selectedFood.name || selectedFood.description} to ${mealType}!`);
      setSelectedFood(null);
      setServings(1);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to add meal');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-slate-400 hover:text-white">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search foods... (e.g., ugali, chicken, rice)"
                className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                autoFocus
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {/* Kenya Foods Toggle (Premium) */}
          <div className="mt-3 flex items-center gap-3">
            <button
              onClick={() => setShowKenyaOnly(!showKenyaOnly)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition ${
                showKenyaOnly
                  ? 'bg-green-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <span>🇰🇪</span>
              Kenya Foods
              {showKenyaOnly && <Check className="w-4 h-4" />}
            </button>
            <span className="text-xs text-slate-500">342 local foods</span>
          </div>
        </div>
      </header>

      {/* Results */}
      <main className="max-w-3xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
          </div>
        ) : results.length > 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-400 mb-4">{results.length} results found</p>
            {results.map((food, index) => (
              <motion.button
                key={food.fdcId || food.code || index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => setSelectedFood(food)}
                className={`w-full p-4 rounded-xl text-left transition ${
                  selectedFood?.code === food.code || selectedFood?.fdcId === food.fdcId
                    ? 'bg-violet-600/20 border-2 border-violet-500'
                    : 'bg-slate-800 border border-slate-700 hover:border-slate-600'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-white">
                        {food.name || food.description}
                      </h3>
                      {food.source === 'kenya_local' && (
                        <span className="px-2 py-0.5 bg-green-600/20 text-green-400 text-xs rounded-full">
                          🇰🇪 Kenya
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-400 mt-1">
                      {food.brandOwner || food.category || 'General'}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-orange-400">
                      <Flame className="w-4 h-4" />
                      <span className="font-semibold">
                        {Math.round(food.nutrients?.Energy_kcal || food.calories || 0)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">kcal</p>
                  </div>
                </div>

                {/* Macros */}
                <div className="flex gap-4 mt-3 text-xs">
                  <span className="text-blue-400">
                    P: {(food.nutrients?.Protein_g || food.protein || 0).toFixed(1)}g
                  </span>
                  <span className="text-green-400">
                    C: {(food.nutrients?.Carbohydrate_g || food.carbs || 0).toFixed(1)}g
                  </span>
                  <span className="text-yellow-400">
                    F: {(food.nutrients?.Fat_g || food.fat || 0).toFixed(1)}g
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        ) : query.length >= 2 ? (
          <div className="text-center py-12">
            <p className="text-slate-400">No foods found for "{query}"</p>
            <p className="text-sm text-slate-500 mt-2">Try a different search term</p>
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-slate-400">Search for foods to add to your meal</p>
            <p className="text-sm text-slate-500 mt-2">Try "ugali", "chicken", "rice", or "githeri"</p>
          </div>
        )}
      </main>

      {/* Add Meal Modal */}
      <AnimatePresence>
        {selectedFood && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center"
            onClick={() => setSelectedFood(null)}
          >
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md bg-slate-800 rounded-t-3xl sm:rounded-2xl p-6 border border-slate-700"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-white">
                    {selectedFood.name || selectedFood.description}
                  </h3>
                  <p className="text-sm text-slate-400">
                    {Math.round(selectedFood.nutrients?.Energy_kcal || selectedFood.calories || 0)} kcal per serving
                  </p>
                </div>
                <button
                  onClick={() => setSelectedFood(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Meal Type */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-300 mb-2">Meal Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {['breakfast', 'lunch', 'dinner', 'snack'].map((type) => (
                    <button
                      key={type}
                      onClick={() => setMealType(type)}
                      className={`py-2 px-3 rounded-lg text-sm font-medium capitalize transition ${
                        mealType === type
                          ? 'bg-violet-600 text-white'
                          : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Servings */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-2">Servings</label>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setServings(Math.max(0.5, servings - 0.5))}
                    className="w-10 h-10 rounded-full bg-slate-700 text-white hover:bg-slate-600"
                  >
                    -
                  </button>
                  <span className="text-2xl font-semibold text-white w-16 text-center">{servings}</span>
                  <button
                    onClick={() => setServings(servings + 0.5)}
                    className="w-10 h-10 rounded-full bg-slate-700 text-white hover:bg-slate-600"
                  >
                    +
                  </button>
                </div>
                <p className="text-sm text-slate-400 mt-2">
                  Total: {Math.round((selectedFood.nutrients?.Energy_kcal || selectedFood.calories || 0) * servings)} kcal
                </p>
              </div>

              {/* Add Button */}
              <button
                onClick={handleAddMeal}
                disabled={adding}
                className="w-full py-3 bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-xl font-semibold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {adding ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Plus className="w-5 h-5" />
                )}
                {adding ? 'Adding...' : 'Add to Meal'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
