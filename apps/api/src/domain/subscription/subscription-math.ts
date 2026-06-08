import type { SubscriptionFrequency } from '@finanzas360/shared';
import { Money } from '../shared/money';

// Costo mensual prorrateado de una suscripción (Constitución IV: dinero exacto vía Money).
// MONTHLY: el monto tal cual. ANNUAL: monto / 12. WEEKLY: monto * 52 semanas / 12 meses.
export function monthlyCost(amount: string, frequency: SubscriptionFrequency): Money {
  const value = Money.of(amount);
  switch (frequency) {
    case 'ANNUAL':
      return value.divide(12).round();
    case 'WEEKLY':
      return value.multiply(52).divide(12).round();
    case 'MONTHLY':
    default:
      return value.round();
  }
}
