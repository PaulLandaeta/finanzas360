import { Money } from '../../../src/domain/shared/money';

describe('Money value object', () => {
  it('crea desde string, number y conserva 2 decimales en toString', () => {
    expect(Money.of('1500').toString()).toBe('1500.00');
    expect(Money.of(1500.5).toString()).toBe('1500.50');
    expect(Money.zero().toString()).toBe('0.00');
  });

  it('suma y resta con precisión exacta (sin errores de float)', () => {
    expect(Money.of('0.1').add(Money.of('0.2')).toString()).toBe('0.30');
    expect(Money.of('1000.00').subtract(Money.of('999.99')).toString()).toBe('0.01');
  });

  it('multiplica y divide con precisión', () => {
    expect(Money.of('10.00').multiply(3).toString()).toBe('30.00');
    expect(Money.of('100.00').divide(3).round().toString()).toBe('33.33');
  });

  it('redondea half-up a 2 decimales', () => {
    expect(Money.of('1.005').round().toString()).toBe('1.01');
    expect(Money.of('1.004').round().toString()).toBe('1.00');
  });

  it('maneja negativos', () => {
    const m = Money.of('-50.00');
    expect(m.isNegative()).toBe(true);
    expect(m.isPositive()).toBe(false);
    expect(Money.of('10.00').subtract(Money.of('25.00')).toString()).toBe('-15.00');
  });

  it('detecta cero tras redondeo', () => {
    expect(Money.of('0.004').isZero()).toBe(true);
    expect(Money.of('0.01').isZero()).toBe(false);
  });

  it('compara montos', () => {
    expect(Money.of('10.00').greaterThan(Money.of('9.99'))).toBe(true);
    expect(Money.of('10.00').greaterThanOrEqual(Money.of('10.00'))).toBe(true);
    expect(Money.of('5.00').equals(Money.of('5.000'))).toBe(true);
  });

  it('rechaza valores no finitos', () => {
    expect(() => Money.of('abc')).toThrow();
    expect(() => Money.of(Infinity)).toThrow();
  });

  it('rechaza división por cero', () => {
    expect(() => Money.of('10.00').divide(0)).toThrow('Division by zero');
  });

  it('rechaza operaciones entre monedas distintas', () => {
    expect(() => Money.of('1', 'BOB').add(Money.of('1', 'USD'))).toThrow('Currency mismatch');
  });
});
