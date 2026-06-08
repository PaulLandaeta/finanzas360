import { LoanStatus } from '@finanzas360/shared';
import { Money } from '../shared/money';

export function paidAmount(payments: { amount: string }[]): Money {
  return payments.reduce((acc, p) => acc.add(Money.of(p.amount)), Money.zero());
}

export function pendingBalance(principal: string, payments: { amount: string }[]): Money {
  return Money.of(principal).subtract(paidAmount(payments));
}

// OVERDUE es derivado: préstamo ACTIVE con saldo de capital pendiente y fecha límite ya pasada (FR-025).
export function effectiveStatus(
  stored: LoanStatus,
  pending: Money,
  dueDate: Date,
  now: Date,
): LoanStatus {
  if (stored === LoanStatus.ACTIVE && pending.isPositive() && dueDate.getTime() < now.getTime()) {
    return LoanStatus.OVERDUE;
  }
  return stored;
}
