import type { ExpenseType, PaymentMethod } from '@finanzas360/shared';

// Entidad de dominio Expense. `amount` es string decimal exacto (nunca float).
export interface Expense {
  id: string;
  userId: string;
  categoryId: string;
  amount: string;
  currency: string;
  date: Date;
  description: string | null;
  paymentMethod: PaymentMethod;
  type: ExpenseType;
  businessId: string | null;
  storeId: string | null;
  accountId: string | null;
  forDaughter: boolean;
  createdAt: Date;
  updatedAt: Date;
}
