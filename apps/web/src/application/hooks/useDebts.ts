import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { DebtStatus, ServicePaymentStatus, SubscriptionFrequency } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

export interface Debt {
  id: string;
  creditor: string;
  description: string | null;
  principal: string;
  currency: string;
  interestRate: string | null;
  installmentAmount: string;
  installments: number;
  frequency: SubscriptionFrequency;
  startDate: string;
  nextDueDate: string;
  status: DebtStatus;
  outstanding: string;
  paidInstallments: number;
}

export interface DebtPayment {
  id: string;
  debtId: string;
  amount: string;
  currency: string;
  dueDate: string;
  paidDate: string | null;
  status: ServicePaymentStatus;
  note: string | null;
}

export interface UpcomingDebtPayment extends DebtPayment {
  creditor: string;
}

export interface DebtSummary {
  totalOutstanding: string;
  monthlyTotal: string;
  activeCount: number;
  upcoming: UpcomingDebtPayment[];
}

export interface DebtPayload {
  creditor: string;
  description?: string;
  principal: string;
  interestRate?: string;
  installmentAmount: string;
  installments: number;
  frequency?: SubscriptionFrequency;
  startDate: string;
}

function invalidate(qc: ReturnType<typeof useQueryClient>): Promise<void> {
  return qc.invalidateQueries({ queryKey: ['debts'] }).then(() => undefined);
}

export function useDebts() {
  return useQuery({
    queryKey: ['debts'],
    queryFn: async () => (await api.get<Debt[]>('/debts')).data,
  });
}

export function useDebtSummary() {
  return useQuery({
    queryKey: ['debts', 'summary'],
    queryFn: async () => (await api.get<DebtSummary>('/debts/summary')).data,
  });
}

export function useDebtPayments(debtId: string | undefined) {
  return useQuery({
    queryKey: ['debts', debtId, 'payments'],
    enabled: !!debtId,
    queryFn: async () => (await api.get<DebtPayment[]>(`/debts/${debtId}/payments`)).data,
  });
}

export function useCreateDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: DebtPayload) => (await api.post<Debt>('/debts', payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<DebtPayload> }) =>
      (await api.patch<Debt>(`/debts/${id}`, payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useDebtAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'pause' | 'resume' }) =>
      (await api.post<Debt>(`/debts/${id}/${action}`)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useCancelDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/debts/${id}`)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function usePayInstallment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ paymentId, paidDate }: { paymentId: string; paidDate?: string }) =>
      (await api.post<DebtPayment>(`/debts/payments/${paymentId}/pay`, paidDate ? { paidDate } : {}))
        .data,
    onSuccess: () => invalidate(qc),
  });
}
