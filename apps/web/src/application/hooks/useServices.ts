import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ServicePaymentStatus, SubscriptionFrequency } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

export interface HouseholdService {
  id: string;
  name: string;
  recurring: boolean;
  frequency: SubscriptionFrequency | null;
  defaultAmount: string | null;
  variableAmount: boolean;
  startDate: string | null;
  nextDueDate: string | null;
}

export interface ServicePayload {
  name: string;
  recurring?: boolean;
  frequency?: SubscriptionFrequency;
  defaultAmount?: string;
  variableAmount?: boolean;
  startDate?: string;
}

export interface ServicePayment {
  id: string;
  serviceId: string;
  amount: string;
  currency: string;
  dueDate: string;
  paidDate: string | null;
  status: ServicePaymentStatus;
}

export interface UpcomingServicePayment extends ServicePayment {
  serviceName: string;
}

function invalidateAll(qc: ReturnType<typeof useQueryClient>): Promise<void> {
  return qc.invalidateQueries({ queryKey: ['services'] }).then(() => undefined);
}

export function useServices() {
  return useQuery({
    queryKey: ['services'],
    queryFn: async () => (await api.get<HouseholdService[]>('/services')).data,
  });
}

export function useUpcomingPayments() {
  return useQuery({
    queryKey: ['services', 'upcoming'],
    queryFn: async () =>
      (await api.get<UpcomingServicePayment[]>('/services/payments/upcoming')).data,
  });
}

export function useServicePayments(serviceId: string | undefined) {
  return useQuery({
    queryKey: ['services', serviceId, 'payments'],
    enabled: !!serviceId,
    queryFn: async () =>
      (await api.get<ServicePayment[]>(`/services/${serviceId}/payments`)).data,
  });
}

export function useCreateService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ServicePayload) =>
      (await api.post<HouseholdService>('/services', payload)).data,
    onSuccess: () => invalidateAll(qc),
  });
}

export function useUpdateService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<ServicePayload> }) =>
      (await api.patch<HouseholdService>(`/services/${id}`, payload)).data,
    onSuccess: () => invalidateAll(qc),
  });
}

export function useEditPaymentAmount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ paymentId, amount }: { paymentId: string; amount: string }) =>
      (await api.patch<ServicePayment>(`/services/payments/${paymentId}`, { amount })).data,
    onSuccess: () => invalidateAll(qc),
  });
}

export function useDeleteService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/services/${id}`)).data,
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRegisterPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      serviceId,
      payload,
    }: {
      serviceId: string;
      payload: { amount: string; dueDate: string };
    }) => (await api.post<ServicePayment>(`/services/${serviceId}/payments`, payload)).data,
    onSuccess: () => invalidateAll(qc),
  });
}

export function useMarkPaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ paymentId, paidDate }: { paymentId: string; paidDate?: string }) =>
      (await api.post<ServicePayment>(`/services/payments/${paymentId}/pay`, paidDate ? { paidDate } : {})).data,
    onSuccess: () => invalidateAll(qc),
  });
}
