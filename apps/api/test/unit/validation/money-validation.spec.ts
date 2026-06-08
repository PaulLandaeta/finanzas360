import { Money } from '../../../src/domain/shared/money';

// Edge cases de validación de montos (Constitución IV / FR money). El dominio rechaza
// valores no finitos y clasifica correctamente negativos/cero; las capas superiores
// (DTOs con MONEY_REGEX) rechazan no-numéricos y formatos inválidos antes de llegar aquí.
describe('Money — validación de montos', () => {
  it('rechaza cadenas no numéricas', () => {
    // decimal.js rechaza el argumento inválido antes de construir el Money.
    expect(() => Money.of('not-a-number')).toThrow('Invalid argument');
  });

  it('rechaza valores no finitos (NaN / Infinity)', () => {
    expect(() => Money.of(Infinity)).toThrow('finite');
    expect(() => Money.of(NaN)).toThrow('finite');
  });

  it('clasifica negativos, cero y positivos', () => {
    expect(Money.of('-5.00').isNegative()).toBe(true);
    expect(Money.of('-5.00').isPositive()).toBe(false);
    expect(Money.of('0.00').isPositive()).toBe(false);
    expect(Money.of('0.00').isZero()).toBe(true);
    expect(Money.of('0.01').isPositive()).toBe(true);
  });

  it('redondea half-up a 2 decimales de forma determinista', () => {
    expect(Money.of('1.005').toString()).toBe('1.01');
    expect(Money.of('1.004').toString()).toBe('1.00');
    expect(Money.of('2.675').toString()).toBe('2.68');
  });

  it('no pierde precisión en sumas encadenadas (sin float)', () => {
    let acc = Money.zero();
    for (let i = 0; i < 3; i++) {
      acc = acc.add(Money.of('0.10'));
    }
    expect(acc.toString()).toBe('0.30');
  });

  it('falla al operar con monedas distintas', () => {
    expect(() => Money.of('10.00', 'BOB').add(Money.of('10.00', 'USD'))).toThrow('Currency mismatch');
  });

  it('rechaza división por cero', () => {
    expect(() => Money.of('10.00').divide(0)).toThrow('Division by zero');
  });
});
