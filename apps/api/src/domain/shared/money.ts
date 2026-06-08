import Decimal from 'decimal.js';

// Precisión monetaria exacta (Constitución IV). Toda la aritmética de dinero pasa por aquí;
// está prohibido convertir montos a number/float en cualquier capa.
Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

const DEFAULT_CURRENCY = 'BOB';
const SCALE = 2;

export class Money {
  private readonly amount: Decimal;
  readonly currency: string;

  private constructor(amount: Decimal, currency: string) {
    this.amount = amount;
    this.currency = currency;
  }

  static of(value: string | number | Decimal, currency: string = DEFAULT_CURRENCY): Money {
    const decimal = value instanceof Decimal ? value : new Decimal(value);
    if (!decimal.isFinite()) {
      throw new Error('Money amount must be a finite number');
    }
    return new Money(decimal, currency);
  }

  static zero(currency: string = DEFAULT_CURRENCY): Money {
    return new Money(new Decimal(0), currency);
  }

  private assertSameCurrency(other: Money): void {
    if (this.currency !== other.currency) {
      throw new Error(`Currency mismatch: ${this.currency} vs ${other.currency}`);
    }
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amount.plus(other.amount), this.currency);
  }

  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amount.minus(other.amount), this.currency);
  }

  multiply(factor: string | number | Decimal): Money {
    return new Money(this.amount.times(new Decimal(factor)), this.currency);
  }

  divide(divisor: string | number | Decimal): Money {
    const d = new Decimal(divisor);
    if (d.isZero()) {
      throw new Error('Division by zero');
    }
    return new Money(this.amount.dividedBy(d), this.currency);
  }

  isZero(): boolean {
    return this.round().amount.isZero();
  }

  isNegative(): boolean {
    return this.amount.isNegative();
  }

  isPositive(): boolean {
    return this.amount.greaterThan(0);
  }

  greaterThan(other: Money): boolean {
    this.assertSameCurrency(other);
    return this.amount.greaterThan(other.amount);
  }

  greaterThanOrEqual(other: Money): boolean {
    this.assertSameCurrency(other);
    return this.amount.greaterThanOrEqualTo(other.amount);
  }

  equals(other: Money): boolean {
    return (
      this.currency === other.currency &&
      this.round().amount.equals(other.round().amount)
    );
  }

  /** Devuelve un Money redondeado a 2 decimales (half-up). */
  round(): Money {
    return new Money(this.amount.toDecimalPlaces(SCALE, Decimal.ROUND_HALF_UP), this.currency);
  }

  /** Representación canónica para persistencia/serialización (string decimal con 2 decimales). */
  toString(): string {
    return this.amount.toFixed(SCALE);
  }

  toDecimal(): Decimal {
    return this.amount;
  }
}
