// Pertenencia de un registro a un periodo por su fecha registrada (FR-046).
// Se trabaja en UTC para que la pertenencia no dependa de la hora de consulta.

export interface Period {
  month: number; // 1..12
  year: number;
}

export interface DateRange {
  start: Date; // inclusive
  end: Date; // exclusive
}

export function assertValidPeriod(month: number, year: number): void {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error('month must be an integer in 1..12');
  }
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new Error('year must be an integer in 2000..2100');
  }
}

/** Rango [inicio, fin) del mes/año dado, en UTC. */
export function periodRange(month: number, year: number): DateRange {
  assertValidPeriod(month, year);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  return { start, end };
}

/** True si la fecha registrada pertenece al periodo (mes/año), comparando en UTC. */
export function belongsToPeriod(date: Date, month: number, year: number): boolean {
  const { start, end } = periodRange(month, year);
  return date.getTime() >= start.getTime() && date.getTime() < end.getTime();
}

/** Desplaza (month, year) en `delta` meses (delta negativo = hacia atrás). month es 1..12. */
export function shiftMonth(month: number, year: number, delta: number): Period {
  const zeroBased = month - 1 + delta;
  const y = year + Math.floor(zeroBased / 12);
  const m = ((zeroBased % 12) + 12) % 12 + 1;
  return { month: m, year: y };
}

/** Número de meses (con fracción) entre dos fechas, para interés compuesto mensual (FR-026). */
export function monthsBetween(from: Date, to: Date): number {
  if (to.getTime() <= from.getTime()) {
    return 0;
  }
  const msPerDay = 24 * 60 * 60 * 1000;
  const fullMonths =
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    (to.getUTCMonth() - from.getUTCMonth());
  // Ajuste por días del mes parcial.
  const anchor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + fullMonths, from.getUTCDate()));
  let months = fullMonths;
  if (anchor.getTime() > to.getTime()) {
    months -= 1;
  }
  const periodStart = new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + months, from.getUTCDate()),
  );
  const daysIntoMonth = (to.getTime() - periodStart.getTime()) / msPerDay;
  const daysInMonth = 30;
  return Math.max(0, months + daysIntoMonth / daysInMonth);
}
