import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BusinessStatus } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

export interface Business {
  id: string;
  name: string;
  type: string;
  description: string | null;
  status: BusinessStatus;
  createdAt: string;
}

export interface BusinessSummary {
  businessId: string;
  name: string;
  totalIncome: string;
  totalExpense: string;
  profit: string;
}

export interface BusinessPayload {
  name: string;
  type: string;
  description?: string;
  status: BusinessStatus;
}

export function useBusinesses() {
  return useQuery({
    queryKey: ['businesses'],
    queryFn: async () => (await api.get<Business[]>('/businesses')).data,
  });
}

export function useBusinessComparison(month: number, year: number) {
  return useQuery({
    queryKey: ['businesses', 'comparison', month, year],
    queryFn: async () =>
      (await api.get<BusinessSummary[]>('/businesses/comparison', { params: { month, year } })).data,
  });
}

function invalidate(qc: ReturnType<typeof useQueryClient>): Promise<void> {
  return qc.invalidateQueries({ queryKey: ['businesses'] });
}

export function useCreateBusiness() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: BusinessPayload) =>
      (await api.post<Business>('/businesses', payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateBusiness() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<BusinessPayload> }) =>
      (await api.put<Business>(`/businesses/${id}`, payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteBusiness() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/businesses/${id}`);
    },
    onSuccess: () => invalidate(qc),
  });
}
