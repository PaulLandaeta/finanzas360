import { InterestType } from '@finanzas360/shared';
import { expectedInterest } from '../../../src/domain/loan/interest.service';

describe('expectedInterest (FR-026)', () => {
  it('interés fijo devuelve el monto fijo', () => {
    expect(
      expectedInterest({
        principal: '1000.00',
        interestType: InterestType.FIXED,
        interestValue: '150.00',
        date: new Date('2026-01-01Z'),
        dueDate: new Date('2026-06-01Z'),
      }),
    ).toBe('150.00');
  });

  it('interés compuesto mensual: 1000 al 5% por 3 meses', () => {
    // 1000 * 1.05^3 = 1157.625 → interés 157.63 (half-up)
    expect(
      expectedInterest({
        principal: '1000.00',
        interestType: InterestType.PERCENTAGE,
        interestValue: '5',
        date: new Date('2026-01-01Z'),
        dueDate: new Date('2026-04-01Z'),
      }),
    ).toBe('157.63');
  });

  it('tasa 0% → interés 0', () => {
    expect(
      expectedInterest({
        principal: '1000.00',
        interestType: InterestType.PERCENTAGE,
        interestValue: '0',
        date: new Date('2026-01-01Z'),
        dueDate: new Date('2026-06-01Z'),
      }),
    ).toBe('0.00');
  });

  it('mismas fechas (0 meses) → interés 0', () => {
    expect(
      expectedInterest({
        principal: '5000.00',
        interestType: InterestType.PERCENTAGE,
        interestValue: '10',
        date: new Date('2026-03-01Z'),
        dueDate: new Date('2026-03-01Z'),
      }),
    ).toBe('0.00');
  });
});
