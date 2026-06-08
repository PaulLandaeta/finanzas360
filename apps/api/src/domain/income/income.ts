import type { IncomeSource, IncomeStatus, PaymentMethod } from '@finanzas360/shared';

// Entidad de dominio Income. `amount` es string decimal exacto (nunca float).
export interface Income {
  id: string;
  userId: string;
  source: IncomeSource;
  categoryId: string | null;
  amount: string;
  currency: string;
  date: Date;
  description: string | null;
  paymentMethod: PaymentMethod;
  status: IncomeStatus;
  businessId: string | null;
  accountId: string | null;
  // Plantilla que originó este ingreso (US11). NULL en ingresos manuales.
  recurringIncomeId: string | null;
  createdAt: Date;
  updatedAt: Date;
}
