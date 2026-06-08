// Formato de moneda en bolivianos (BOB) por defecto (FR-044). El monto llega como string decimal.
const formatter = new Intl.NumberFormat('es-BO', {
  style: 'currency',
  currency: 'BOB',
  minimumFractionDigits: 2,
});

export function formatMoney(value: string | number, currency = 'BOB'): string {
  const amount = typeof value === 'string' ? Number(value) : value;
  if (currency === 'BOB') {
    return formatter.format(amount);
  }
  return new Intl.NumberFormat('es-BO', { style: 'currency', currency }).format(amount);
}

export function MoneyText({ value, currency }: { value: string | number; currency?: string }): JSX.Element {
  return <span>{formatMoney(value, currency)}</span>;
}
