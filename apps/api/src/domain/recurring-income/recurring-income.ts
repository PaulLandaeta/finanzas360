import type {
  IncomeSource,
  PaymentMethod,
  SubscriptionFrequency,
  SubscriptionStatus,
} from '@finanzas360/shared';

// Entidad de dominio: plantilla que autogenera Income periódicos (US11, FR-049–FR-056).
// `amount` es string decimal exacto (nunca float). Fechas como medianoche UTC (columnas @db.Date).
export interface RecurringIncome {
  id: string;
  userId: string;
  source: IncomeSource;
  categoryId: string | null;
  amount: string;
  currency: string;
  description: string | null;
  paymentMethod: PaymentMethod;
  businessId: string | null;
  accountId: string | null;
  frequency: SubscriptionFrequency;
  startDate: Date;
  endDate: Date | null;
  // Cursor: próxima fecha a generar. Solo avanza tras una generación efectiva (idempotencia).
  nextRunDate: Date;
  lastGeneratedDate: Date | null;
  status: SubscriptionStatus;
  createdAt: Date;
  updatedAt: Date;
}
