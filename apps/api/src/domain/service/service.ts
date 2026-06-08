import type { ServicePaymentStatus, SubscriptionFrequency } from '@finanzas360/shared';

export interface HouseholdService {
  id: string;
  userId: string;
  name: string;
  // Recurrencia (US12): genera un ServicePayment PENDING cada periodo si recurring=true.
  recurring: boolean;
  frequency: SubscriptionFrequency | null;
  // Monto estimado/fijo para la generación (>0). En variables (luz/agua) es la estimación a ajustar.
  defaultAmount: string | null;
  variableAmount: boolean;
  startDate: Date | null;
  nextDueDate: Date | null;
  createdAt: Date;
}

export interface ServicePayment {
  id: string;
  serviceId: string;
  amount: string;
  currency: string;
  dueDate: Date;
  paidDate: Date | null;
  status: ServicePaymentStatus;
  createdAt: Date;
}

export interface UpcomingServicePayment extends ServicePayment {
  serviceName: string;
}
