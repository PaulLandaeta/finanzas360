import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PaymentMethod, SubscriptionFrequency, SubscriptionStatus } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

export interface Subscription {
  id: string;
  name: string;
  category: string | null;
  amount: string;
  currency: string;
  frequency: SubscriptionFrequency;
  nextPaymentDate: string;
  paymentMethod: PaymentMethod;
  status: SubscriptionStatus;
  monthlyCost: string;
}

export interface UpcomingPayment {
  id: string;
  name: string;
  amount: string;
  monthlyCost: string;
  frequency: SubscriptionFrequency;
  nextPaymentDate: string;
}

export interface SubscriptionSummary {
  monthlyTotal: string;
  activeCount: number;
  byFrequency: { frequency: SubscriptionFrequency; monthlyTotal: string }[];
  upcoming: UpcomingPayment[];
}

export interface SubscriptionPayload {
  name: string;
  category?: string;
  amount: string;
  frequency: SubscriptionFrequency;
  nextPaymentDate: string;
  paymentMethod: PaymentMethod;
  status?: SubscriptionStatus;
}

function invalidate(qc: ReturnType<typeof useQueryClient>): Promise<void> {
  return Promise.all([
    qc.invalidateQueries({ queryKey: ['subscriptions'] }),
    qc.invalidateQueries({ queryKey: ['subscriptions', 'summary'] }),
  ]).then(() => undefined);
}

export function useSubscriptions() {
  return useQuery({
    queryKey: ['subscriptions'],
    queryFn: async () => (await api.get<Subscription[]>('/subscriptions')).data,
  });
}

export function useSubscriptionSummary() {
  return useQuery({
    queryKey: ['subscriptions', 'summary'],
    queryFn: async () => (await api.get<SubscriptionSummary>('/subscriptions/summary')).data,
  });
}

export function useCreateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SubscriptionPayload) =>
      (await api.post<Subscription>('/subscriptions', payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useSubscriptionAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'pause' | 'cancel' | 'activate' }) =>
      (await api.post<Subscription>(`/subscriptions/${id}/${action}`)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/subscriptions/${id}`)).data,
    onSuccess: () => invalidate(qc),
  });
}
