import { isDue, nextRunDate } from '../../../src/domain/recurring-income/recurrence-rule';

const d = (s: string): Date => new Date(`${s}T00:00:00.000Z`);
const iso = (date: Date): string => date.toISOString().slice(0, 10);

describe('recurrence-rule.nextRunDate', () => {
  describe('MONTHLY', () => {
    it('avanza un mes conservando el día', () => {
      expect(iso(nextRunDate(d('2026-01-15'), 'MONTHLY', d('2026-01-15')))).toBe('2026-02-15');
    });

    it('recorta el día 31 al último día del mes corto', () => {
      const anchor = d('2026-01-31');
      const feb = nextRunDate(d('2026-01-31'), 'MONTHLY', anchor);
      expect(iso(feb)).toBe('2026-02-28');
    });

    it('reexpande al día ancla tras un mes recortado (Feb 28 → Mar 31)', () => {
      const anchor = d('2026-01-31');
      const mar = nextRunDate(d('2026-02-28'), 'MONTHLY', anchor);
      expect(iso(mar)).toBe('2026-03-31');
    });

    it('cruza el fin de año (Dic → Ene)', () => {
      expect(iso(nextRunDate(d('2026-12-10'), 'MONTHLY', d('2026-12-10')))).toBe('2027-01-10');
    });
  });

  describe('WEEKLY', () => {
    it('suma 7 días', () => {
      expect(iso(nextRunDate(d('2026-01-01'), 'WEEKLY', d('2026-01-01')))).toBe('2026-01-08');
    });

    it('cruza el cambio de mes', () => {
      expect(iso(nextRunDate(d('2026-01-29'), 'WEEKLY', d('2026-01-29')))).toBe('2026-02-05');
    });
  });

  describe('ANNUAL', () => {
    it('avanza un año', () => {
      expect(iso(nextRunDate(d('2026-03-10'), 'ANNUAL', d('2026-03-10')))).toBe('2027-03-10');
    });

    it('recorta 29-feb a 28-feb en año no bisiesto', () => {
      const anchor = d('2024-02-29');
      expect(iso(nextRunDate(d('2024-02-29'), 'ANNUAL', anchor))).toBe('2025-02-28');
    });
  });
});

describe('recurrence-rule.isDue', () => {
  const today = d('2026-03-15');

  it('vence cuando runDate <= hoy', () => {
    expect(isDue(d('2026-03-15'), today, null)).toBe(true);
    expect(isDue(d('2026-03-10'), today, null)).toBe(true);
  });

  it('no vence cuando runDate es futura', () => {
    expect(isDue(d('2026-03-16'), today, null)).toBe(false);
  });

  it('respeta la fecha de fin', () => {
    // runDate posterior a endDate → no vence.
    expect(isDue(d('2026-03-14'), today, d('2026-03-12'))).toBe(false);
    // runDate igual a endDate → vence (inclusivo).
    expect(isDue(d('2026-03-10'), today, d('2026-03-10'))).toBe(true);
    // runDate anterior a endDate y a hoy → vence.
    expect(isDue(d('2026-03-10'), today, d('2026-03-12'))).toBe(true);
  });
});
