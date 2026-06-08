import { Money } from '../shared/money';

// Vista mínima de un pago para los cálculos (estructural: sirve para entidades y filas Prisma).
type PaymentLike = { amount: string; status: string };

// Total a pagar de la deuda = cuota × nº de cuotas (incluye intereses ya prorrateados en la cuota).
export function totalToPay(installmentAmount: string, installments: number): Money {
  return Money.of(installmentAmount).multiply(installments).round();
}

// Suma de los pagos efectivamente PAGADOS.
export function paidAmount(payments: readonly PaymentLike[]): Money {
  return payments
    .filter((p) => p.status === 'PAID')
    .reduce((acc, p) => acc.add(Money.of(p.amount)), Money.zero());
}

// Saldo pendiente = total a pagar − pagado.
export function outstandingBalance(
  installmentAmount: string,
  installments: number,
  payments: readonly PaymentLike[],
): Money {
  return totalToPay(installmentAmount, installments).subtract(paidAmount(payments));
}

export function paidInstallments(payments: readonly PaymentLike[]): number {
  return payments.filter((p) => p.status === 'PAID').length;
}

// ¿Está totalmente pagada? Todas las cuotas pagadas.
export function isFullyPaid(installments: number, payments: readonly PaymentLike[]): boolean {
  return paidInstallments(payments) >= installments;
}
