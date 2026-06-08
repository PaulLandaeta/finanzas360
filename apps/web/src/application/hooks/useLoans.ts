import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { InterestType, LoanStatus, PaymentMethod } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

export interface LoanPayment {
  id: string;
  amount: string;
  date: string;
  paymentMethod: PaymentMethod;
  note: string | null;
}

export interface Loan {
  id: string;
  borrower: string;
  principal: string;
  currency: string;
  interestType: InterestType;
  interestValue: string;
  date: string;
  dueDate: string;
  status: LoanStatus;
  notes: string | null;
  refinancedFromId: string | null;
  paidAmount: string;
  pendingBalance: string;
  expectedInterest: string;
  payments: LoanPayment[];
  createdAt: string;
}

export interface LoanSummary {
  totalReceivable: string;
  totalExpectedInterest: string;
  overdueLoans: Loan[];
}

export interface LoanPayload {
  borrower: string;
  principal: string;
  interestType: InterestType;
  interestValue: string;
  date: string;
  dueDate: string;
  notes?: string;
}

export function useLoans() {
  return useQuery({ queryKey: ['loans'], queryFn: async () => (await api.get<Loan[]>('/loans')).data });
}

export function useLoanSummary() {
  return useQuery({
    queryKey: ['loans', 'summary'],
    queryFn: async () => (await api.get<LoanSummary>('/loans/summary')).data,
  });
}

function invalidate(qc: ReturnType<typeof useQueryClient>): Promise<void> {
  return qc.invalidateQueries({ queryKey: ['loans'] });
}

export function useCreateLoan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: LoanPayload) => (await api.post<Loan>('/loans', payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useAddPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      loanId,
      payload,
    }: {
      loanId: string;
      payload: { amount: string; date: string; paymentMethod: PaymentMethod; note?: string };
    }) => (await api.post<Loan>(`/loans/${loanId}/payments`, payload)).data,
    onSuccess: () => invalidate(qc),
  });
}

export function useRefinanceLoan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      loanId,
      payload,
    }: {
      loanId: string;
      payload: { dueDate: string; interestType: InterestType; interestValue: string; notes?: string };
    }) => (await api.post<Loan>(`/loans/${loanId}/refinance`, payload)).data,
    onSuccess: () => invalidate(qc),
  });
}
