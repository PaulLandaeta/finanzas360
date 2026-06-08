import type { IncomeSource, IncomeStatus, PaymentMethod } from '@finanzas360/shared';
import type { Income } from './income';

export const INCOME_REPOSITORY = 'INCOME_REPOSITORY';

export interface IncomeFilter {
  source?: IncomeSource;
  categoryId?: string;
  status?: IncomeStatus;
  month?: number;
  year?: number;
  recurringIncomeId?: string;
  page: number;
  pageSize: number;
}

export interface CreateIncomeData {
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
  // Vínculo a la plantilla recurrente que lo generó (US11). Omitido/NULL en ingresos manuales.
  recurringIncomeId?: string | null;
}

export type UpdateIncomeData = Partial<Omit<CreateIncomeData, 'userId'>>;

export interface CurrencyTotal {
  currency: string;
  total: string;
}

export interface IncomePage {
  data: Income[];
  page: number;
  pageSize: number;
  total: number;
  // Suma por moneda del conjunto filtrado (FR-008). La conversión a BOB se hace en el caso de uso.
  totalsByCurrency: CurrencyTotal[];
}

export interface IncomeRepository {
  list(userId: string, filter: IncomeFilter): Promise<IncomePage>;
  findById(id: string, userId: string): Promise<Income | null>;
  create(data: CreateIncomeData): Promise<Income>;
  update(id: string, userId: string, data: UpdateIncomeData): Promise<Income>;
  delete(id: string, userId: string): Promise<void>;
  // Idempotencia de la generación recurrente (US11): ¿ya existe el ingreso de ese periodo?
  existsForRecurring(recurringIncomeId: string, date: Date): Promise<boolean>;
}
