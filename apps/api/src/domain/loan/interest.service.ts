import Decimal from 'decimal.js';
import { InterestType } from '@finanzas360/shared';
import { monthsBetween } from '../shared/period';

Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

export interface InterestParams {
  principal: string;
  interestType: InterestType;
  interestValue: string;
  date: Date;
  dueDate: Date;
}

// Interés esperado (FR-026):
// - FIXED: el monto fijo indicado.
// - PERCENTAGE: interés compuesto con capitalización mensual entre `date` y `dueDate`.
//   montoEsperado = principal * (1 + tasaMensual)^meses ; interés = montoEsperado - principal.
export function expectedInterest(params: InterestParams): string {
  if (params.interestType === InterestType.FIXED) {
    return new Decimal(params.interestValue).toDecimalPlaces(2).toFixed(2);
  }
  const principal = new Decimal(params.principal);
  const months = monthsBetween(params.date, params.dueDate);
  if (months <= 0) {
    return '0.00';
  }
  const monthlyRate = new Decimal(params.interestValue).div(100);
  const factor = monthlyRate.plus(1).pow(months);
  const interest = principal.times(factor).minus(principal);
  return interest.toDecimalPlaces(2).toFixed(2);
}
