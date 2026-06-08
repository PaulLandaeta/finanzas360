import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { IncomeSource, IncomeStatus, PaymentMethod } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

export interface Income {
  id: string;
  source: IncomeSource;
  categoryId: string | null;
  amount: string;
  currency: string;
  date: string;
  description: string | null;
  paymentMethod: PaymentMethod;
  status: IncomeStatus;
  businessId: string | null;
  accountId: string | null;
  recurringIncomeId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CurrencyTotal {
  currency: string;
  total: string;
}

export interface IncomeListResult {
  data: Income[];
  page: number;
  pageSize: number;
  total: number;
  totalsByCurrency: CurrencyTotal[];
  totalAmountBob: string;
  usdRate: string;
}

export interface IncomeFilters {
  source?: IncomeSource;
  status?: IncomeStatus;
  month: number;
  year: number;
}

export interface IncomePayload {
  source: IncomeSource;
  categoryId?: string;
  amount: string;
  currency?: string;
  date: string;
  description?: string;
  paymentMethod: PaymentMethod;
  status: IncomeStatus;
  accountId?: string;
}

export function useIncomes(filters: IncomeFilters) {
  return useQuery({
    queryKey: ['incomes', filters],
    queryFn: async () => {
      const params = {
        month: filters.month,
        year: filters.year,
        ...(filters.source ? { source: filters.source } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      };
      return (await api.get<IncomeListResult>('/incomes', { params })).data;
    },
  });
}

function invalidate(qc: ReturnType<typeof useQueryClient>): Promise<void> {
  return qc.invalidateQueries({ queryKey: ['incomes'] });
}

export function useCreateIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: IncomePayload) => (await api.post<Income>('/incomes', payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<IncomePayload> }) =>
      (await api.put<Income>(`/incomes/${id}`, payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/incomes/${id}`);
    },
    onSuccess: () => invalidate(qc),
  });
}

export function useReceiveIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.post<Income>(`/incomes/${id}/receive`)).data,
    onSuccess: () => invalidate(qc),
  });
}
