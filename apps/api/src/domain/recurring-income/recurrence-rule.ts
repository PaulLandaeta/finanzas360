import type { SubscriptionFrequency } from '@finanzas360/shared';

// Regla de recurrencia pura (sin dependencias de framework). Toda la aritmética de fechas es en UTC,
// coherente con las columnas @db.Date (medianoche UTC). El "día ancla" se toma de `startDate`, por lo
// que un día 31 se reexpande (Ene 31 → Feb 28 → Mar 31) en vez de quedarse fijado al día recortado.

function daysInMonthUTC(year: number, monthIndex0: number): number {
  // El día 0 del mes siguiente es el último día del mes objetivo.
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

export function atUTCDate(year: number, monthIndex0: number, day: number): Date {
  return new Date(Date.UTC(year, monthIndex0, day));
}

// Calcula la siguiente ocurrencia a partir de `current`, usando `anchor` (startDate) como día/mes ancla.
export function nextRunDate(
  current: Date,
  frequency: SubscriptionFrequency,
  anchor: Date,
): Date {
  switch (frequency) {
    case 'WEEKLY':
      // +7 días; JS normaliza el desbordamiento de mes/año.
      return atUTCDate(current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate() + 7);

    case 'ANNUAL': {
      const year = current.getUTCFullYear() + 1;
      const month = anchor.getUTCMonth();
      const day = Math.min(anchor.getUTCDate(), daysInMonthUTC(year, month));
      return atUTCDate(year, month, day);
    }

    case 'MONTHLY':
    default: {
      let year = current.getUTCFullYear();
      let month = current.getUTCMonth() + 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
      const day = Math.min(anchor.getUTCDate(), daysInMonthUTC(year, month));
      return atUTCDate(year, month, day);
    }
  }
}

// ¿Esta ocurrencia debe generarse? Vencida (<= hoy) y dentro de la fecha de fin (si existe).
export function isDue(runDate: Date, today: Date, endDate: Date | null): boolean {
  if (runDate.getTime() > today.getTime()) return false;
  if (endDate !== null && runDate.getTime() > endDate.getTime()) return false;
  return true;
}
