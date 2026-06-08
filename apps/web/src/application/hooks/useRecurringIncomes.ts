import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  IncomeSource,
  PaymentMethod,
  SubscriptionFrequency,
  SubscriptionStatus,
} from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';
import type { Income } from './useIncomes';

export interface RecurringIncome {
  id: string;
  source: IncomeSource;
  categoryId: string | null;
  amount: string;
  currency: string;
  description: string | null;
  paymentMethod: PaymentMethod;
  businessId: string | null;
  accountId: string | null;
  frequency: SubscriptionFrequency;
  startDate: string;
  endDate: string | null;
  nextRunDate: string;
  lastGeneratedDate: string | null;
  status: SubscriptionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringIncomePayload {
  source: IncomeSource;
  categoryId?: string;
  amount: string;
  description?: string;
  paymentMethod: PaymentMethod;
  accountId?: string;
  frequency: SubscriptionFrequency;
  startDate: string;
  endDate?: string;
}

function invalidate(qc: ReturnType<typeof useQueryClient>): Promise<void> {
  return Promise.all([
    qc.invalidateQueries({ queryKey: ['recurring-incomes'] }),
    // Los ingresos generados pueden aparecer tras una acción.
    qc.invalidateQueries({ queryKey: ['incomes'] }),
  ]).then(() => undefined);
}

export function useRecurringIncomes() {
  return useQuery({
    queryKey: ['recurring-incomes'],
    queryFn: async () => (await api.get<RecurringIncome[]>('/recurring-incomes')).data,
  });
}

export function useRecurringIncomeGenerated(id: string | null) {
  return useQuery({
    queryKey: ['recurring-incomes', id, 'generated'],
    enabled: id !== null,
    queryFn: async () =>
      (await api.get<Income[]>(`/recurring-incomes/${id}/generated`)).data,
  });
}

export function useCreateRecurringIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: RecurringIncomePayload) =>
      (await api.post<RecurringIncome>('/recurring-incomes', payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateRecurringIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<RecurringIncomePayload> }) =>
      (await api.patch<RecurringIncome>(`/recurring-incomes/${id}`, payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useRecurringIncomeAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'pause' | 'resume' }) =>
      (await api.post<RecurringIncome>(`/recurring-incomes/${id}/${action}`)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useCancelRecurringIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/recurring-incomes/${id}`)).data,
    onSuccess: () => invalidate(qc),
  });
}
