import type {
  DebtStatus,
  ServicePaymentStatus,
  SubscriptionFrequency,
} from '@finanzas360/shared';

// Deuda/pasivo del usuario (US13): hipoteca, crédito de auto. Lo que TÚ debes (opuesto a Loan).
// `amount`/montos como string decimal exacto (nunca float). Fechas como medianoche UTC (@db.Date).
export interface Debt {
  id: string;
  userId: string;
  creditor: string;
  description: string | null;
  principal: string;
  currency: string;
  interestRate: string | null;
  installmentAmount: string;
  installments: number;
  frequency: SubscriptionFrequency;
  startDate: Date;
  nextDueDate: Date;
  status: DebtStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface DebtPayment {
  id: string;
  debtId: string;
  amount: string;
  currency: string;
  dueDate: Date;
  paidDate: Date | null;
  status: ServicePaymentStatus;
  note: string | null;
  createdAt: Date;
}

export interface UpcomingDebtPayment extends DebtPayment {
  creditor: string;
}
