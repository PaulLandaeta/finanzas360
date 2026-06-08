import type {
  IncomeSource,
  PaymentMethod,
  SubscriptionFrequency,
  SubscriptionStatus,
} from '@finanzas360/shared';
import type { RecurringIncome } from './recurring-income';

export const RECURRING_INCOME_REPOSITORY = 'RECURRING_INCOME_REPOSITORY';

export interface CreateRecurringIncomeData {
  userId: string;
  source: IncomeSource;
  categoryId: string | null;
  amount: string;
  description: string | null;
  paymentMethod: PaymentMethod;
  businessId: string | null;
  accountId: string | null;
  frequency: SubscriptionFrequency;
  startDate: Date;
  endDate: Date | null;
  nextRunDate: Date;
  status: SubscriptionStatus;
}

export interface UpdateRecurringIncomeData {
  source?: IncomeSource;
  categoryId?: string | null;
  amount?: string;
  description?: string | null;
  paymentMethod?: PaymentMethod;
  businessId?: string | null;
  accountId?: string | null;
  frequency?: SubscriptionFrequency;
  startDate?: Date;
  endDate?: Date | null;
  nextRunDate?: Date;
  lastGeneratedDate?: Date | null;
  status?: SubscriptionStatus;
}

export interface RecurringIncomeRepository {
  list(userId: string, status?: SubscriptionStatus): Promise<RecurringIncome[]>;
  findById(id: string, userId: string): Promise<RecurringIncome | null>;
  create(data: CreateRecurringIncomeData): Promise<RecurringIncome>;
  update(id: string, userId: string, data: UpdateRecurringIncomeData): Promise<RecurringIncome>;
  delete(id: string, userId: string): Promise<void>;
  // Barrido del cron (cross-tenant): plantillas ACTIVE cuya próxima fecha ya venció (<= hoy).
  listDue(today: Date): Promise<RecurringIncome[]>;
}
