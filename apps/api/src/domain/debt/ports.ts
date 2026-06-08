import type { DebtStatus, SubscriptionFrequency } from '@finanzas360/shared';
import type { Debt, DebtPayment, UpcomingDebtPayment } from './debt';

export const DEBT_REPOSITORY = 'DEBT_REPOSITORY';

export interface CreateDebtData {
  userId: string;
  creditor: string;
  description: string | null;
  principal: string;
  interestRate: string | null;
  installmentAmount: string;
  installments: number;
  frequency: SubscriptionFrequency;
  startDate: Date;
  nextDueDate: Date;
  status: DebtStatus;
}

export interface UpdateDebtData {
  creditor?: string;
  description?: string | null;
  principal?: string;
  interestRate?: string | null;
  installmentAmount?: string;
  installments?: number;
  frequency?: SubscriptionFrequency;
  startDate?: Date;
  nextDueDate?: Date;
  status?: DebtStatus;
}

export interface CreateDebtPaymentData {
  debtId: string;
  amount: string;
  dueDate: Date;
}

export interface DebtRepository {
  list(userId: string, status?: DebtStatus): Promise<Debt[]>;
  findById(id: string, userId: string): Promise<Debt | null>;
  create(data: CreateDebtData): Promise<Debt>;
  update(id: string, userId: string, data: UpdateDebtData): Promise<Debt>;
  delete(id: string, userId: string): Promise<void>;

  listPayments(debtId: string, userId: string): Promise<DebtPayment[]>;
  findPayment(paymentId: string, userId: string): Promise<DebtPayment | null>;
  createPayment(data: CreateDebtPaymentData): Promise<DebtPayment>;
  markPaid(paymentId: string, userId: string, paidDate: Date): Promise<DebtPayment>;
  countPayments(debtId: string): Promise<number>;
  existsPayment(debtId: string, dueDate: Date): Promise<boolean>;
  upcoming(userId: string): Promise<UpcomingDebtPayment[]>;

  // Cron (cross-tenant): deudas ACTIVE con nextDueDate <= hoy.
  listDue(today: Date): Promise<Debt[]>;
}
