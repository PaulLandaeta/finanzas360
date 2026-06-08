import {
  AccountType,
  BusinessStatus,
  DebtStatus,
  ExpenseType,
  IncomeSource,
  IncomeStatus,
  InterestType,
  LoanStatus,
  PaymentMethod,
  SubscriptionFrequency,
  SubscriptionStatus,
  type BusinessStatus as BusinessStatusT,
  type DebtStatus as DebtStatusT,
  type ExpenseType as ExpenseTypeT,
  type IncomeSource as IncomeSourceT,
  type IncomeStatus as IncomeStatusT,
  type InterestType as InterestTypeT,
  type LoanStatus as LoanStatusT,
  type PaymentMethod as PaymentMethodT,
  type SubscriptionFrequency as SubscriptionFrequencyT,
  type SubscriptionStatus as SubscriptionStatusT,
  type AccountType as AccountTypeT,
} from '@finanzas360/shared';

export const INCOME_SOURCE_LABEL: Record<IncomeSourceT, string> = {
  [IncomeSource.TEACHING]: 'Docencia',
  [IncomeSource.FREELANCE]: 'Freelance',
  [IncomeSource.STORE]: 'Tienda',
  [IncomeSource.LOAN]: 'Préstamo',
  [IncomeSource.BUSINESS]: 'Emprendimiento',
  [IncomeSource.OTHER]: 'Otro',
};

export const INCOME_STATUS_LABEL: Record<IncomeStatusT, string> = {
  [IncomeStatus.RECEIVED]: 'Recibido',
  [IncomeStatus.PENDING]: 'Pendiente',
};

export const EXPENSE_TYPE_LABEL: Record<ExpenseTypeT, string> = {
  [ExpenseType.PERSONAL]: 'Personal',
  [ExpenseType.FAMILY]: 'Familiar',
  [ExpenseType.BUSINESS]: 'Negocio',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethodT, string> = {
  [PaymentMethod.CASH]: 'Efectivo',
  [PaymentMethod.BANK_TRANSFER]: 'Transferencia',
  [PaymentMethod.CARD]: 'Tarjeta',
  [PaymentMethod.QR]: 'QR',
  [PaymentMethod.OTHER]: 'Otro',
};

export const INTEREST_TYPE_LABEL: Record<InterestTypeT, string> = {
  [InterestType.FIXED]: 'Fijo',
  [InterestType.PERCENTAGE]: 'Porcentual (compuesto mensual)',
};

export const LOAN_STATUS_LABEL: Record<LoanStatusT, string> = {
  [LoanStatus.ACTIVE]: 'Activo',
  [LoanStatus.PAID]: 'Pagado',
  [LoanStatus.OVERDUE]: 'Vencido',
  [LoanStatus.REFINANCED]: 'Refinanciado',
};

export const LOAN_STATUS_COLOR: Record<LoanStatusT, string> = {
  [LoanStatus.ACTIVE]: 'blue',
  [LoanStatus.PAID]: 'green',
  [LoanStatus.OVERDUE]: 'red',
  [LoanStatus.REFINANCED]: 'default',
};

export const BUSINESS_STATUS_LABEL: Record<BusinessStatusT, string> = {
  [BusinessStatus.ACTIVE]: 'Activo',
  [BusinessStatus.INACTIVE]: 'Inactivo',
};

export const SUBSCRIPTION_FREQUENCY_LABEL: Record<SubscriptionFrequencyT, string> = {
  [SubscriptionFrequency.MONTHLY]: 'Mensual',
  [SubscriptionFrequency.ANNUAL]: 'Anual',
  [SubscriptionFrequency.WEEKLY]: 'Semanal',
};

export const SUBSCRIPTION_STATUS_LABEL: Record<SubscriptionStatusT, string> = {
  [SubscriptionStatus.ACTIVE]: 'Activa',
  [SubscriptionStatus.PAUSED]: 'Pausada',
  [SubscriptionStatus.CANCELLED]: 'Cancelada',
};

export const SUBSCRIPTION_STATUS_COLOR: Record<SubscriptionStatusT, string> = {
  [SubscriptionStatus.ACTIVE]: 'green',
  [SubscriptionStatus.PAUSED]: 'orange',
  [SubscriptionStatus.CANCELLED]: 'default',
};

export const DEBT_STATUS_LABEL: Record<DebtStatusT, string> = {
  [DebtStatus.ACTIVE]: 'Activa',
  [DebtStatus.PAUSED]: 'Pausada',
  [DebtStatus.PAID]: 'Pagada',
  [DebtStatus.CANCELLED]: 'Cancelada',
};

export const DEBT_STATUS_COLOR: Record<DebtStatusT, string> = {
  [DebtStatus.ACTIVE]: 'blue',
  [DebtStatus.PAUSED]: 'orange',
  [DebtStatus.PAID]: 'green',
  [DebtStatus.CANCELLED]: 'default',
};

export const ACCOUNT_TYPE_LABEL: Record<AccountTypeT, string> = {
  [AccountType.BANK]: 'Banco',
  [AccountType.WALLET]: 'Billetera',
  [AccountType.CASH]: 'Efectivo',
};

export const CURRENCY_LABEL: Record<string, string> = {
  BOB: 'Bolivianos (Bs)',
  USD: 'Dólares ($)',
};

export const CURRENCY_OPTIONS = [
  { label: 'Bs — Bolivianos', value: 'BOB' },
  { label: '$ — Dólares', value: 'USD' },
];

export function toOptions<T extends string>(labels: Record<T, string>): { label: string; value: T }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ label: labels[value], value }));
}
