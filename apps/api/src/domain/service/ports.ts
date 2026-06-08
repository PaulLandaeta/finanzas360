import type { SubscriptionFrequency } from '@finanzas360/shared';
import type { HouseholdService, ServicePayment, UpcomingServicePayment } from './service';

export const SERVICE_REPOSITORY = 'SERVICE_REPOSITORY';

export interface CreatePaymentData {
  serviceId: string;
  amount: string;
  dueDate: Date;
}

export interface CreateServiceData {
  userId: string;
  name: string;
  recurring: boolean;
  frequency: SubscriptionFrequency | null;
  defaultAmount: string | null;
  variableAmount: boolean;
  startDate: Date | null;
  nextDueDate: Date | null;
}

export interface UpdateServiceData {
  name?: string;
  recurring?: boolean;
  frequency?: SubscriptionFrequency | null;
  defaultAmount?: string | null;
  variableAmount?: boolean;
  startDate?: Date | null;
  nextDueDate?: Date | null;
}

export interface ServiceRepository {
  listServices(userId: string): Promise<HouseholdService[]>;
  findService(id: string, userId: string): Promise<HouseholdService | null>;
  createService(data: CreateServiceData): Promise<HouseholdService>;
  updateService(id: string, userId: string, data: UpdateServiceData): Promise<HouseholdService>;
  deleteService(id: string, userId: string): Promise<void>;

  listPayments(serviceId: string, userId: string): Promise<ServicePayment[]>;
  findPayment(paymentId: string, userId: string): Promise<ServicePayment | null>;
  createPayment(data: CreatePaymentData): Promise<ServicePayment>;
  updatePaymentAmount(paymentId: string, userId: string, amount: string): Promise<ServicePayment>;
  markPaid(paymentId: string, userId: string, paidDate: Date): Promise<ServicePayment>;

  // Pagos PENDING de todos los servicios del usuario, ordenados por dueDate ascendente.
  upcoming(userId: string): Promise<UpcomingServicePayment[]>;

  // Generación recurrente (US12): servicios con recurring=true y nextDueDate <= hoy (cross-tenant).
  listDueRecurring(today: Date): Promise<HouseholdService[]>;
  existsPayment(serviceId: string, dueDate: Date): Promise<boolean>;
}
