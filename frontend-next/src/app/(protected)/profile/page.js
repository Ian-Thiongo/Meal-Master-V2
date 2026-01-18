'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Mail, Target, Activity, Scale, Ruler, Save, LogOut, Crown } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';
import toast from 'react-hot-toast';

// Conversion utilities
const convertWeight = {
  kgToLbs: (kg) => kg * 2.20462,
  lbsToKg: (lbs) => lbs / 2.20462,
};

const convertHeight = {
  cmToFtIn: (cm) => {
    const totalInches = cm / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return { feet, inches };
  },
  ftInToCm: (feet, inches) => ((feet * 12) + inches) * 2.54,
};

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    username: '',
    email: '',
    age: '',
    gender: 'male',
    weight: '',
    height: '',
    activity_level: 'moderate',
    goal: 'maintain',
  });
  const [calculatedTDEE, setCalculatedTDEE] = useState(null);

  // Unit system state
  const [weightUnit, setWeightUnit] = useState('kg'); // 'kg' or 'lbs'
  const [heightUnit, setHeightUnit] = useState('cm'); // 'cm' or 'ft'

  // Display values for imperial (stored separately for ft/in input)
  const [displayWeight, setDisplayWeight] = useState('');
  const [displayHeightFeet, setDisplayHeightFeet] = useState('');
  const [displayHeightInches, setDisplayHeightInches] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get('/profile');
      const weightKg = data.user?.weight || data.weight || '';
      const heightCm = data.user?.height || data.height || '';

      setProfile({
        username: data.user?.username || data.username || '',
        email: data.user?.email || data.email || '',
        age: data.user?.age || data.age || '',
        gender: data.user?.gender || data.gender || 'male',
        weight: weightKg,
        height: heightCm,
        activity_level: data.user?.activity_level || data.activity_level || 'moderate',
        goal: data.user?.goal || data.goal || 'maintain',
      });

      // Set display values based on current unit
      if (weightKg) {
        setDisplayWeight(weightUnit === 'kg' ? weightKg : Math.round(convertWeight.kgToLbs(weightKg) * 10) / 10);
      }
      if (heightCm) {
        if (heightUnit === 'cm') {
          setDisplayHeightFeet('');
          setDisplayHeightInches('');
        } else {
          const { feet, inches } = convertHeight.cmToFtIn(heightCm);
          setDisplayHeightFeet(feet);
          setDisplayHeightInches(inches);
        }
      }

      if (data.user?.tdee || data.tdee) {
        setCalculatedTDEE(data.user?.tdee || data.tdee);
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle weight unit toggle
  const handleWeightUnitChange = (newUnit) => {
    if (newUnit === weightUnit) return;

    if (profile.weight) {
      if (newUnit === 'lbs') {
        // Convert kg to lbs for display
        setDisplayWeight(Math.round(convertWeight.kgToLbs(profile.weight) * 10) / 10);
      } else {
        // Display kg directly
        setDisplayWeight(profile.weight);
      }
    }
    setWeightUnit(newUnit);
  };

  // Handle height unit toggle
  const handleHeightUnitChange = (newUnit) => {
    if (newUnit === heightUnit) return;

    if (profile.height) {
      if (newUnit === 'ft') {
        // Convert cm to ft/in for display
        const { feet, inches } = convertHeight.cmToFtIn(profile.height);
        setDisplayHeightFeet(feet);
        setDisplayHeightInches(inches);
      } else {
        // Clear ft/in display values
        setDisplayHeightFeet('');
        setDisplayHeightInches('');
      }
    }
    setHeightUnit(newUnit);
  };

  // Handle weight input change
  const handleWeightChange = (value) => {
    setDisplayWeight(value);
    if (value) {
      // Always store in kg
      const kg = weightUnit === 'kg' ? parseFloat(value) : convertWeight.lbsToKg(parseFloat(value));
      setProfile({ ...profile, weight: Math.round(kg * 10) / 10 });
    } else {
      setProfile({ ...profile, weight: '' });
    }
  };

  // Handle height input change (cm)
  const handleHeightCmChange = (value) => {
    setProfile({ ...profile, height: value });
  };

  // Handle height input change (ft/in)
  const handleHeightFtInChange = (feet, inches) => {
    setDisplayHeightFeet(feet);
    setDisplayHeightInches(inches);
    if (feet || inches) {
      const cm = convertHeight.ftInToCm(parseFloat(feet) || 0, parseFloat(inches) || 0);
      setProfile({ ...profile, height: Math.round(cm) });
    } else {
      setProfile({ ...profile, height: '' });
    }
  };

  const calculateTDEE = () => {
    const { age, gender, weight, height, activity_level, goal } = profile;
    
    if (!age || !weight || !height) {
      toast.error('Please fill in age, weight, and height');
      return;
    }

    // Mifflin-St Jeor Equation
    let bmr;
    if (gender === 'male') {
      bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }

    // Activity multipliers
    const activityMultipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9,
    };

    let tdee = bmr * (activityMultipliers[activity_level] || 1.55);

    // Goal adjustments
    if (goal === 'lose') {
      tdee -= 500;
    } else if (goal === 'gain') {
      tdee += 500;
    }

    setCalculatedTDEE(Math.round(tdee));
    toast.success('TDEE calculated!');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.put('/profile', {
        ...profile,
        tdee: calculatedTDEE,
      });
      toast.success('Profile saved!');
      router.push('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const activityLevels = [
    { value: 'sedentary', label: 'Sedentary', desc: 'Little or no exercise' },
    { value: 'light', label: 'Light', desc: 'Exercise 1-3 days/week' },
    { value: 'moderate', label: 'Moderate', desc: 'Exercise 3-5 days/week' },
    { value: 'active', label: 'Active', desc: 'Exercise 6-7 days/week' },
    { value: 'very_active', label: 'Very Active', desc: 'Hard exercise daily' },
  ];

  const goals = [
    { value: 'lose', label: 'Lose Weight', desc: '-500 kcal/day' },
    { value: 'maintain', label: 'Maintain', desc: 'Stay the same' },
    { value: 'gain', label: 'Gain Weight', desc: '+500 kcal/day' },
  ];

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-slate-400 hover:text-white">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <h1 className="text-xl font-semibold text-white">Profile</h1>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-red-400 hover:text-red-300"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Subscription Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-amber-600/20 to-orange-600/20 border border-amber-500/30 rounded-2xl p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className="w-8 h-8 text-amber-400" />
              <div>
                <p className="font-medium text-white">Free Plan</p>
                <p className="text-sm text-slate-400">Upgrade for Kenya foods & AI suggestions</p>
              </div>
            </div>
            <Link
              href="/pricing"
              className="px-4 py-2 bg-amber-500 text-white rounded-lg font-medium hover:bg-amber-600 transition"
            >
              Upgrade
            </Link>
          </div>
        </motion.div>

        {/* Basic Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-slate-800 rounded-2xl p-6 border border-slate-700"
        >
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <User className="w-5 h-5 text-violet-400" />
            Basic Info
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">Username</label>
              <input
                type="text"
                value={profile.username}
                onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-1">Email</label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-400 cursor-not-allowed"
              />
            </div>
          </div>
        </motion.div>

        {/* Body Metrics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-slate-800 rounded-2xl p-6 border border-slate-700"
        >
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Scale className="w-5 h-5 text-green-400" />
            Body Metrics
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">Age</label>
              <input
                type="number"
                value={profile.age}
                onChange={(e) => setProfile({ ...profile, age: e.target.value })}
                placeholder="25"
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-1">Gender</label>
              <select
                value={profile.gender}
                onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            {/* Weight with unit toggle */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm text-slate-400">Weight</label>
                <div className="flex bg-slate-700 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => handleWeightUnitChange('kg')}
                    className={`px-2 py-0.5 text-xs rounded-md transition ${
                      weightUnit === 'kg'
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    kg
                  </button>
                  <button
                    type="button"
                    onClick={() => handleWeightUnitChange('lbs')}
                    className={`px-2 py-0.5 text-xs rounded-md transition ${
                      weightUnit === 'lbs'
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    lbs
                  </button>
                </div>
              </div>
              <input
                type="number"
                value={weightUnit === 'kg' ? profile.weight : displayWeight}
                onChange={(e) => handleWeightChange(e.target.value)}
                placeholder={weightUnit === 'kg' ? '70' : '154'}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            {/* Height with unit toggle */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm text-slate-400">Height</label>
                <div className="flex bg-slate-700 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => handleHeightUnitChange('cm')}
                    className={`px-2 py-0.5 text-xs rounded-md transition ${
                      heightUnit === 'cm'
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    cm
                  </button>
                  <button
                    type="button"
                    onClick={() => handleHeightUnitChange('ft')}
                    className={`px-2 py-0.5 text-xs rounded-md transition ${
                      heightUnit === 'ft'
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ft/in
                  </button>
                </div>
              </div>
              {heightUnit === 'cm' ? (
                <input
                  type="number"
                  value={profile.height}
                  onChange={(e) => handleHeightCmChange(e.target.value)}
                  placeholder="175"
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              ) : (
                <div className="flex gap-2">
                  <div className="flex-1">
                    <input
                      type="number"
                      value={displayHeightFeet}
                      onChange={(e) => handleHeightFtInChange(e.target.value, displayHeightInches)}
                      placeholder="5"
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                    <span className="text-xs text-slate-500 mt-0.5 block">ft</span>
                  </div>
                  <div className="flex-1">
                    <input
                      type="number"
                      value={displayHeightInches}
                      onChange={(e) => handleHeightFtInChange(displayHeightFeet, e.target.value)}
                      placeholder="9"
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                    <span className="text-xs text-slate-500 mt-0.5 block">in</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Activity Level */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-slate-800 rounded-2xl p-6 border border-slate-700"
        >
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-400" />
            Activity Level
          </h2>

          <div className="space-y-2">
            {activityLevels.map((level) => (
              <button
                key={level.value}
                onClick={() => setProfile({ ...profile, activity_level: level.value })}
                className={`w-full p-3 rounded-lg text-left transition ${
                  profile.activity_level === level.value
                    ? 'bg-violet-600/20 border-2 border-violet-500'
                    : 'bg-slate-700 border border-slate-600 hover:border-slate-500'
                }`}
              >
                <p className="font-medium text-white">{level.label}</p>
                <p className="text-sm text-slate-400">{level.desc}</p>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Goal */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-slate-800 rounded-2xl p-6 border border-slate-700"
        >
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-orange-400" />
            Your Goal
          </h2>

          <div className="grid grid-cols-3 gap-3">
            {goals.map((g) => (
              <button
                key={g.value}
                onClick={() => setProfile({ ...profile, goal: g.value })}
                className={`p-3 rounded-lg text-center transition ${
                  profile.goal === g.value
                    ? 'bg-violet-600/20 border-2 border-violet-500'
                    : 'bg-slate-700 border border-slate-600 hover:border-slate-500'
                }`}
              >
                <p className="font-medium text-white">{g.label}</p>
                <p className="text-xs text-slate-400">{g.desc}</p>
              </button>
            ))}
          </div>
        </motion.div>

        {/* TDEE Result */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gradient-to-r from-violet-600/20 to-blue-600/20 border border-violet-500/30 rounded-2xl p-6"
        >
          <div className="text-center">
            <p className="text-slate-400 mb-2">Your Daily Calorie Target</p>
            <p className="text-5xl font-bold text-white mb-2">
              {calculatedTDEE || '---'}
            </p>
            <p className="text-slate-400">kcal / day</p>

            <button
              onClick={calculateTDEE}
              className="mt-4 px-6 py-2 bg-violet-600 text-white rounded-lg font-medium hover:bg-violet-700 transition"
            >
              Calculate TDEE
            </button>
          </div>
        </motion.div>

        {/* Save Button */}
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          onClick={handleSave}
          disabled={saving}
          className="w-full py-4 bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-xl font-semibold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save className="w-5 h-5" />
          {saving ? 'Saving...' : 'Save Profile'}
        </motion.button>
      </main>
    </div>
  );
}
