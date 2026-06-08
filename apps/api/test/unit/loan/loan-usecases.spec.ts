import { InterestType, LoanStatus, PaymentMethod } from '@finanzas360/shared';
import { LoanUseCases } from '../../../src/application/use-cases/loan/loan.use-cases';
import type { AuditEntry, AuditLogger } from '../../../src/domain/audit/ports';
import type { Loan, LoanPayment } from '../../../src/domain/loan/loan';
import { effectiveStatus, pendingBalance } from '../../../src/domain/loan/loan-math';
import type {
  CreateLoanData,
  CreatePaymentData,
  LoanRepository,
  UpdateLoanData,
} from '../../../src/domain/loan/ports';
import { Money } from '../../../src/domain/shared/money';

class InMemoryLoanRepository implements LoanRepository {
  loans: Loan[] = [];
  private seq = 0;

  list(userId: string): Promise<Loan[]> {
    return Promise.resolve(this.loans.filter((l) => l.userId === userId));
  }
  findById(id: string, userId: string): Promise<Loan | null> {
    return Promise.resolve(this.loans.find((l) => l.id === id && l.userId === userId) ?? null);
  }
  create(data: CreateLoanData): Promise<Loan> {
    const loan: Loan = {
      id: `loan-${++this.seq}`,
      currency: 'BOB',
      status: LoanStatus.ACTIVE,
      createdAt: new Date(),
      updatedAt: new Date(),
      payments: [],
      ...data,
    };
    this.loans.push(loan);
    return Promise.resolve(loan);
  }
  update(id: string, userId: string, data: UpdateLoanData): Promise<Loan> {
    const loan = this.loans.find((l) => l.id === id && l.userId === userId)!;
    Object.assign(loan, data);
    return Promise.resolve(loan);
  }
  addPayment(loanId: string, _userId: string, payment: CreatePaymentData, markPaid: boolean): Promise<Loan> {
    const loan = this.loans.find((l) => l.id === loanId)!;
    const p: LoanPayment = {
      id: `pay-${++this.seq}`,
      loanId,
      amount: payment.amount,
      date: payment.date,
      paymentMethod: payment.paymentMethod,
      note: payment.note,
      createdAt: new Date(),
    };
    loan.payments.push(p);
    if (markPaid) loan.status = LoanStatus.PAID;
    return Promise.resolve(loan);
  }
  refinance(originId: string, _userId: string, newLoan: CreateLoanData): Promise<Loan> {
    const origin = this.loans.find((l) => l.id === originId)!;
    origin.status = LoanStatus.REFINANCED;
    return this.create(newLoan);
  }
}

class FakeAuditLogger implements AuditLogger {
  entries: AuditEntry[] = [];
  record(entry: AuditEntry): Promise<void> {
    this.entries.push(entry);
    return Promise.resolve();
  }
}

const USER = 'user-1';
const loanInput = (over: Partial<Omit<CreateLoanData, 'userId' | 'refinancedFromId'>> = {}) => ({
  borrower: 'Juan',
  principal: '1000.00',
  interestType: InterestType.FIXED,
  interestValue: '100.00',
  date: new Date('2026-01-01Z'),
  dueDate: new Date('2026-06-01Z'),
  notes: null,
  ...over,
});
const payment = (amount: string): CreatePaymentData => ({
  amount,
  date: new Date('2026-02-01Z'),
  paymentMethod: PaymentMethod.CASH,
  note: null,
});

describe('LoanUseCases', () => {
  let repo: InMemoryLoanRepository;
  let uc: LoanUseCases;

  beforeEach(() => {
    repo = new InMemoryLoanRepository();
    uc = new LoanUseCases(repo, new FakeAuditLogger());
  });

  it('reduce el saldo pendiente con pagos parciales', async () => {
    const loan = await uc.create(USER, loanInput());
    await uc.addPayment(USER, loan.id, payment('300.00'));
    const updated = await uc.getById(USER, loan.id);
    expect(pendingBalance(updated.principal, updated.payments).toString()).toBe('700.00');
    expect(updated.status).toBe(LoanStatus.ACTIVE);
  });

  it('marca PAID cuando el saldo llega a cero', async () => {
    const loan = await uc.create(USER, loanInput());
    await uc.addPayment(USER, loan.id, payment('1000.00'));
    const updated = await uc.getById(USER, loan.id);
    expect(updated.status).toBe(LoanStatus.PAID);
  });

  it('rechaza un pago que excede el saldo pendiente', async () => {
    const loan = await uc.create(USER, loanInput());
    await expect(uc.addPayment(USER, loan.id, payment('1200.00'))).rejects.toThrow(
      'El pago excede el saldo pendiente',
    );
  });

  it('deriva OVERDUE para préstamo vencido con saldo', () => {
    const pending = Money.of('500.00');
    const past = new Date('2026-05-01Z');
    const now = new Date('2026-06-15Z');
    expect(effectiveStatus(LoanStatus.ACTIVE, pending, past, now)).toBe(LoanStatus.OVERDUE);
  });

  it('refinancia: cierra el origen y crea nuevo con el saldo de capital', async () => {
    const loan = await uc.create(USER, loanInput());
    await uc.addPayment(USER, loan.id, payment('400.00'));
    const nuevo = await uc.refinance(
      USER,
      loan.id,
      { dueDate: new Date('2026-12-01Z'), interestType: InterestType.FIXED, interestValue: '50.00', notes: null },
      new Date('2026-06-15Z'),
    );
    const origin = await uc.getById(USER, loan.id);
    expect(origin.status).toBe(LoanStatus.REFINANCED);
    expect(nuevo.principal).toBe('600.00');
    expect(nuevo.refinancedFromId).toBe(loan.id);
  });

  it('summary: total por cobrar e interés esperado', async () => {
    await uc.create(USER, loanInput({ principal: '1000.00', interestValue: '100.00' }));
    await uc.create(USER, loanInput({ principal: '500.00', interestValue: '50.00' }));
    const summary = await uc.summary(USER, new Date('2026-03-01Z'));
    expect(summary.totalReceivable).toBe('1500.00');
    expect(summary.totalExpectedInterest).toBe('150.00');
  });
});
