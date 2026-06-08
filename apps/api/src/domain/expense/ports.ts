import type { ExpenseType, PaymentMethod } from '@finanzas360/shared';
import type { Expense } from './expense';

export const EXPENSE_REPOSITORY = 'EXPENSE_REPOSITORY';

export interface ExpenseFilter {
  categoryId?: string;
  type?: ExpenseType;
  businessId?: string;
  forDaughter?: boolean;
  month?: number;
  year?: number;
  page: number;
  pageSize: number;
}

export interface CreateExpenseData {
  userId: string;
  categoryId: string;
  amount: string;
  date: Date;
  description: string | null;
  paymentMethod: PaymentMethod;
  type: ExpenseType;
  businessId: string | null;
  storeId: string | null;
  accountId: string | null;
  forDaughter: boolean;
}

export type UpdateExpenseData = Partial<Omit<CreateExpenseData, 'userId'>>;

export interface CategoryTotal {
  categoryId: string;
  categoryName: string;
  total: string;
}

export interface ExpensePage {
  data: Expense[];
  page: number;
  pageSize: number;
  total: number;
  totalAmount: string;
  totalsByCategory: CategoryTotal[];
}

export interface ExpenseRepository {
  list(userId: string, filter: ExpenseFilter): Promise<ExpensePage>;
  findById(id: string, userId: string): Promise<Expense | null>;
  create(data: CreateExpenseData): Promise<Expense>;
  update(id: string, userId: string, data: UpdateExpenseData): Promise<Expense>;
  delete(id: string, userId: string): Promise<void>;
}
