import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const apiClient = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: (data) => apiClient.post('/login', data),
  signup: (data) => apiClient.post('/signup', data),
  getProfile: () => apiClient.get('/profile'),
  updateProfile: (data) => apiClient.put('/profile', data),
  googleAuth: (token) => apiClient.post('/oauth/google/token', { token }),
};

// Food API
export const foodApi = {
  search: (query, params = {}) => apiClient.get('/food/search', { params: { q: query, ...params } }),
  getDetails: (fdcId) => apiClient.get(`/food/details/${fdcId}`),
  getSuggestions: () => apiClient.get('/food/meal-plan-suggestions'),
  getDailyStatus: (hour) => apiClient.get('/food/daily-status', { params: { hour } }),
};

// Meals API
export const mealsApi = {
  getToday: () => apiClient.get('/meals/plans/today'),
  getByDate: (date) => apiClient.get('/meals/plans', { params: { date } }),
  addMeal: (planId, meal) => apiClient.post(`/meals/plans/${planId}/meals`, meal),
  removeMeal: (planId, mealId) => apiClient.delete(`/meals/plans/${planId}/meals/${mealId}`),
  generatePlan: () => apiClient.post('/meals/generate'),
};

// Payments API
export const paymentsApi = {
  getPlans: () => apiClient.get('/payments/plans'),
  getSubscription: () => apiClient.get('/payments/subscription'),
  checkoutMpesa: (data) => apiClient.post('/payments/checkout/mpesa', data),
  checkStatus: (reference) => apiClient.get(`/payments/status/${reference}`),
};

export default apiClient;
