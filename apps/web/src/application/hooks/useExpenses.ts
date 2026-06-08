import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ExpenseType, PaymentMethod } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

export interface Expense {
  id: string;
  categoryId: string;
  amount: string;
  currency: string;
  date: string;
  description: string | null;
  paymentMethod: PaymentMethod;
  type: ExpenseType;
  businessId: string | null;
  storeId: string | null;
  accountId: string | null;
  forDaughter: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryTotal {
  categoryId: string;
  categoryName: string;
  total: string;
}

export interface ExpenseListResult {
  data: Expense[];
  page: number;
  pageSize: number;
  total: number;
  totalAmount: string;
  totalsByCategory: CategoryTotal[];
}

export interface ExpenseFilters {
  categoryId?: string;
  type?: ExpenseType;
  forDaughter?: boolean;
  month: number;
  year: number;
}

export interface ExpensePayload {
  categoryId: string;
  amount: string;
  date: string;
  description?: string;
  paymentMethod: PaymentMethod;
  type: ExpenseType;
  businessId?: string;
  accountId?: string;
  forDaughter?: boolean;
}

export interface MonthlyPoint {
  month: number;
  year: number;
  total: string;
}

export interface DaughterSummary {
  month: number;
  year: number;
  monthlyTotal: string;
  byCategory: CategoryTotal[];
  evolution: MonthlyPoint[];
}

export function useDaughterSummary(month: number, year: number, months = 6) {
  return useQuery({
    queryKey: ['expenses', 'daughter', month, year, months],
    queryFn: async () =>
      (
        await api.get<DaughterSummary>('/expenses/summary/daughter', {
          params: { month, year, months },
        })
      ).data,
  });
}

export function useExpenses(filters: ExpenseFilters) {
  return useQuery({
    queryKey: ['expenses', filters],
    queryFn: async () => {
      const params = {
        month: filters.month,
        year: filters.year,
        ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.forDaughter !== undefined ? { forDaughter: filters.forDaughter } : {}),
      };
      return (await api.get<ExpenseListResult>('/expenses', { params })).data;
    },
  });
}

function invalidate(qc: ReturnType<typeof useQueryClient>): Promise<void> {
  return qc.invalidateQueries({ queryKey: ['expenses'] });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ExpensePayload) =>
      (await api.post<Expense>('/expenses', payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<ExpensePayload> }) =>
      (await api.put<Expense>(`/expenses/${id}`, payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/expenses/${id}`);
    },
    onSuccess: () => invalidate(qc),
  });
}
