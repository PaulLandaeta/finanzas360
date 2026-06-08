import { Money } from './money';

// Monedas soportadas. BOB es la moneda base del sistema; USD se convierte con el tipo de cambio.
export const SUPPORTED_CURRENCIES = ['BOB', 'USD'] as const;
export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

export function isSupportedCurrency(value: string): value is Currency {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(value);
}

// Convierte un monto en su moneda a BOB usando el tipo de cambio USD→BOB (Constitución IV: vía Money).
export function toBob(amount: string, currency: string, usdRate: string): Money {
  if (currency === 'USD') {
    return Money.of(amount).multiply(usdRate).round();
  }
  return Money.of(amount).round();
}
