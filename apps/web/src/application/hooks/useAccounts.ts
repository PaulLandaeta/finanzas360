import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AccountType } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  createdAt: string;
}

export interface AccountBalance {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  balanceBob: string;
}

export interface CapitalSummary {
  accounts: AccountBalance[];
  totalBob: string;
  usdRate: string;
}

export interface AccountPayload {
  name: string;
  type?: AccountType;
  currency?: string;
}

export function useAccounts() {
  return useQuery({
    queryKey: ['accounts'],
    queryFn: async () => (await api.get<Account[]>('/accounts')).data,
  });
}

export function useCapital() {
  return useQuery({
    queryKey: ['accounts', 'capital'],
    queryFn: async () => (await api.get<CapitalSummary>('/accounts/capital')).data,
  });
}

function invalidate(qc: ReturnType<typeof useQueryClient>): void {
  void qc.invalidateQueries({ queryKey: ['accounts'] });
}

export function useCreateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AccountPayload) => (await api.post<Account>('/accounts', payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: AccountPayload }) =>
      (await api.put<Account>(`/accounts/${id}`, payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/accounts/${id}`);
    },
    onSuccess: () => invalidate(qc),
  });
}
