'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryClient';
import { foodApi, mealsApi, paymentsApi, authApi } from '@/lib/api';

// User hooks
export function useUser() {
  return useQuery({
    queryKey: queryKeys.user.profile,
    queryFn: async () => {
      const { data } = await authApi.getProfile();
      return data.user || data;
    },
    retry: false,
  });
}

export function useSubscription() {
  return useQuery({
    queryKey: queryKeys.user.subscription,
    queryFn: async () => {
      const { data } = await paymentsApi.getSubscription();
      return data;
    },
  });
}

// Food hooks
export function useFoodSearch(query, options = {}) {
  return useQuery({
    queryKey: queryKeys.foods.search(query),
    queryFn: async () => {
      const { data } = await foodApi.search(query);
      return data;
    },
    enabled: query?.length >= 2,
    staleTime: 10 * 60 * 1000,
    ...options,
  });
}

export function useMealSuggestions() {
  return useQuery({
    queryKey: queryKeys.foods.suggestions,
    queryFn: async () => {
      const { data } = await foodApi.getSuggestions();
      return data;
    },
  });
}

// Meals hooks
export function useTodaysMeals() {
  return useQuery({
    queryKey: queryKeys.meals.today,
    queryFn: async () => {
      const { data } = await mealsApi.getToday();
      return data;
    },
    refetchOnWindowFocus: true,
  });
}

export function useAddMeal() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ planId, meal }) => mealsApi.addMeal(planId, meal),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.meals.today });
    },
  });
}

export function useRemoveMeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ planId, mealId }) => mealsApi.removeMeal(planId, mealId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.meals.today });
    },
  });
}

export function useGenerateMealPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => mealsApi.generatePlan(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.meals.today });
    },
  });
}

// Payment hooks
export function useSubscriptionPlans() {
  return useQuery({
    queryKey: queryKeys.payments.plans,
    queryFn: async () => {
      const { data } = await paymentsApi.getPlans();
      return data;
    },
    staleTime: 60 * 60 * 1000,
  });
}

export function useMpesaCheckout() {
  return useMutation({
    mutationFn: (data) => paymentsApi.checkoutMpesa(data),
  });
}

export function usePaymentStatus(reference) {
  return useQuery({
    queryKey: queryKeys.payments.status(reference),
    queryFn: async () => {
      const { data } = await paymentsApi.checkStatus(reference);
      return data;
    },
    enabled: !!reference,
    refetchInterval: (data) => data?.status === 'pending' ? 3000 : false,
  });
}
