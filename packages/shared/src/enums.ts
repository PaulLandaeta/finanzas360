// Enums compartidos front/back. Reflejan los enums del modelo de datos (data-model.md)
// y se reexportan al cliente para tipado extremo a extremo.

export const IncomeSource = {
  TEACHING: 'TEACHING',
  FREELANCE: 'FREELANCE',
  STORE: 'STORE',
  LOAN: 'LOAN',
  BUSINESS: 'BUSINESS',
  OTHER: 'OTHER',
} as const;
export type IncomeSource = (typeof IncomeSource)[keyof typeof IncomeSource];

export const IncomeStatus = {
  RECEIVED: 'RECEIVED',
  PENDING: 'PENDING',
} as const;
export type IncomeStatus = (typeof IncomeStatus)[keyof typeof IncomeStatus];

export const ExpenseType = {
  PERSONAL: 'PERSONAL',
  FAMILY: 'FAMILY',
  BUSINESS: 'BUSINESS',
} as const;
export type ExpenseType = (typeof ExpenseType)[keyof typeof ExpenseType];

export const CategoryKind = {
  INCOME: 'INCOME',
  EXPENSE: 'EXPENSE',
  BOTH: 'BOTH',
} as const;
export type CategoryKind = (typeof CategoryKind)[keyof typeof CategoryKind];

export const BusinessStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;
export type BusinessStatus = (typeof BusinessStatus)[keyof typeof BusinessStatus];

export const InterestType = {
  FIXED: 'FIXED',
  PERCENTAGE: 'PERCENTAGE',
} as const;
export type InterestType = (typeof InterestType)[keyof typeof InterestType];

export const LoanStatus = {
  ACTIVE: 'ACTIVE',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
  REFINANCED: 'REFINANCED',
} as const;
export type LoanStatus = (typeof LoanStatus)[keyof typeof LoanStatus];

export const StoreStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;
export type StoreStatus = (typeof StoreStatus)[keyof typeof StoreStatus];

export const SubscriptionFrequency = {
  MONTHLY: 'MONTHLY',
  ANNUAL: 'ANNUAL',
  WEEKLY: 'WEEKLY',
} as const;
export type SubscriptionFrequency =
  (typeof SubscriptionFrequency)[keyof typeof SubscriptionFrequency];

export const SubscriptionStatus = {
  ACTIVE: 'ACTIVE',
  PAUSED: 'PAUSED',
  CANCELLED: 'CANCELLED',
} as const;
export type SubscriptionStatus = (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus];

export const ServicePaymentStatus = {
  PENDING: 'PENDING',
  PAID: 'PAID',
} as const;
export type ServicePaymentStatus =
  (typeof ServicePaymentStatus)[keyof typeof ServicePaymentStatus];

export const DebtStatus = {
  ACTIVE: 'ACTIVE',
  PAUSED: 'PAUSED',
  PAID: 'PAID',
  CANCELLED: 'CANCELLED',
} as const;
export type DebtStatus = (typeof DebtStatus)[keyof typeof DebtStatus];

export const PaymentMethod = {
  CASH: 'CASH',
  BANK_TRANSFER: 'BANK_TRANSFER',
  CARD: 'CARD',
  QR: 'QR',
  OTHER: 'OTHER',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const AuditAction = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const AccountType = {
  BANK: 'BANK',
  WALLET: 'WALLET',
  CASH: 'CASH',
} as const;
export type AccountType = (typeof AccountType)[keyof typeof AccountType];

export const DEFAULT_CURRENCY = 'BOB';
