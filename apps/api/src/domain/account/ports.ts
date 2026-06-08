import type { AccountType } from '@finanzas360/shared';
import type { Account } from './account';

export const ACCOUNT_REPOSITORY = 'ACCOUNT_REPOSITORY';

export interface CreateAccountData {
  userId: string;
  name: string;
  type: AccountType;
  currency: string;
}

export interface UpdateAccountData {
  name?: string;
  type?: AccountType;
  currency?: string;
}

// Sumas crudas por cuenta y moneda; la conversión a BOB se hace en el caso de uso.
export interface AccountCurrencySum {
  accountId: string;
  currency: string;
  total: string;
}

export interface AccountRepository {
  list(userId: string): Promise<Account[]>;
  findById(id: string, userId: string): Promise<Account | null>;
  create(data: CreateAccountData): Promise<Account>;
  update(id: string, userId: string, data: UpdateAccountData): Promise<Account>;
  delete(id: string, userId: string): Promise<void>;

  // Totales de ingresos/gastos asignados a cuentas (accountId no nulo), por cuenta y moneda.
  incomeTotalsByAccount(userId: string): Promise<AccountCurrencySum[]>;
  expenseTotalsByAccount(userId: string): Promise<AccountCurrencySum[]>;
}
