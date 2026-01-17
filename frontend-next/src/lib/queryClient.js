import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: 2,
      refetchOnWindowFocus: true,
    },
  },
});

export const queryKeys = {
  user: {
    profile: ['user', 'profile'],
    subscription: ['user', 'subscription'],
  },
  foods: {
    search: (query) => ['foods', 'search', query],
    details: (id) => ['foods', 'details', id],
    suggestions: ['foods', 'suggestions'],
  },
  meals: {
    today: ['meals', 'today'],
    byDate: (date) => ['meals', 'date', date],
  },
  payments: {
    plans: ['payments', 'plans'],
    status: (ref) => ['payments', 'status', ref],
  },
};
