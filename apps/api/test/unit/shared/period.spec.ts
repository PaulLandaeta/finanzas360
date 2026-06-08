import { belongsToPeriod, monthsBetween, periodRange } from '../../../src/domain/shared/period';

describe('period helpers', () => {
  it('calcula el rango [inicio, fin) del mes en UTC', () => {
    const { start, end } = periodRange(2, 2026);
    expect(start.toISOString()).toBe('2026-02-01T00:00:00.000Z');
    expect(end.toISOString()).toBe('2026-03-01T00:00:00.000Z');
  });

  it('determina pertenencia por fecha registrada', () => {
    expect(belongsToPeriod(new Date('2026-02-15T00:00:00Z'), 2, 2026)).toBe(true);
    expect(belongsToPeriod(new Date('2026-03-01T00:00:00Z'), 2, 2026)).toBe(false);
    expect(belongsToPeriod(new Date('2026-01-31T23:59:59Z'), 2, 2026)).toBe(false);
  });

  it('valida mes/año inválidos', () => {
    expect(() => periodRange(0, 2026)).toThrow();
    expect(() => periodRange(13, 2026)).toThrow();
  });

  it('cuenta meses para interés compuesto', () => {
    expect(monthsBetween(new Date('2026-01-01Z'), new Date('2026-01-01Z'))).toBe(0);
    expect(monthsBetween(new Date('2026-01-01Z'), new Date('2026-04-01Z'))).toBeCloseTo(3, 5);
    expect(monthsBetween(new Date('2026-04-01Z'), new Date('2026-01-01Z'))).toBe(0);
  });
});
