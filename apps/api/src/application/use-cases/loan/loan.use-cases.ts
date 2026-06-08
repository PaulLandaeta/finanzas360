import { LoanStatus } from '@finanzas360/shared';
import type { AuditLogger } from '../../../domain/audit/ports';
import type { Loan } from '../../../domain/loan/loan';
import { expectedInterest } from '../../../domain/loan/interest.service';
import { effectiveStatus, pendingBalance } from '../../../domain/loan/loan-math';
import type {
  CreateLoanData,
  CreatePaymentData,
  LoanRepository,
  UpdateLoanData,
} from '../../../domain/loan/ports';
import { ConflictError, DomainError, NotFoundError } from '../../../domain/shared/errors';
import { Money } from '../../../domain/shared/money';

export interface LoanSummary {
  totalReceivable: string;
  totalExpectedInterest: string;
  overdueLoans: Loan[];
}

export class LoanUseCases {
  constructor(
    private readonly repo: LoanRepository,
    private readonly audit: AuditLogger,
  ) {}

  list(userId: string): Promise<Loan[]> {
    return this.repo.list(userId);
  }

  async getById(userId: string, id: string): Promise<Loan> {
    const loan = await this.repo.findById(id, userId);
    if (!loan) {
      throw new NotFoundError('Préstamo');
    }
    return loan;
  }

  async create(userId: string, input: Omit<CreateLoanData, 'userId' | 'refinancedFromId'>): Promise<Loan> {
    if (!Money.of(input.principal).isPositive()) {
      throw new DomainError('VALIDATION_ERROR', 'El monto prestado debe ser mayor que 0');
    }
    if (input.dueDate.getTime() < input.date.getTime()) {
      throw new DomainError('VALIDATION_ERROR', 'La fecha límite no puede ser anterior a la fecha');
    }
    const loan = await this.repo.create({ ...input, userId, refinancedFromId: null });
    await this.audit.record({ userId, action: 'CREATE', entity: 'Loan', entityId: loan.id });
    return loan;
  }

  async update(userId: string, id: string, input: UpdateLoanData): Promise<Loan> {
    await this.getById(userId, id);
    const loan = await this.repo.update(id, userId, input);
    await this.audit.record({ userId, action: 'UPDATE', entity: 'Loan', entityId: id });
    return loan;
  }

  async addPayment(userId: string, loanId: string, payment: CreatePaymentData): Promise<Loan> {
    const loan = await this.getById(userId, loanId);
    if (loan.status !== LoanStatus.ACTIVE) {
      throw new ConflictError('Solo se pueden registrar pagos en préstamos activos');
    }
    if (!Money.of(payment.amount).isPositive()) {
      throw new DomainError('VALIDATION_ERROR', 'El monto del pago debe ser mayor que 0');
    }
    const pending = pendingBalance(loan.principal, loan.payments);
    if (Money.of(payment.amount).greaterThan(pending)) {
      throw new ConflictError('El pago excede el saldo pendiente del préstamo');
    }
    const willBePaid = pending.subtract(Money.of(payment.amount)).isZero();
    const updated = await this.repo.addPayment(loanId, userId, payment, willBePaid);
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'LoanPayment',
      entityId: loanId,
      snapshot: { amount: payment.amount, willBePaid },
    });
    return updated;
  }

  async refinance(
    userId: string,
    loanId: string,
    input: { dueDate: Date; interestType: CreateLoanData['interestType']; interestValue: string; notes: string | null },
    now: Date,
  ): Promise<Loan> {
    const origin = await this.getById(userId, loanId);
    if (origin.status !== LoanStatus.ACTIVE) {
      throw new ConflictError('Solo se pueden refinanciar préstamos activos');
    }
    const pending = pendingBalance(origin.principal, origin.payments);
    if (!pending.isPositive()) {
      throw new ConflictError('No hay saldo de capital pendiente para refinanciar');
    }
    const newLoan: CreateLoanData = {
      userId,
      borrower: origin.borrower,
      principal: pending.toString(),
      interestType: input.interestType,
      interestValue: input.interestValue,
      date: now,
      dueDate: input.dueDate,
      notes: input.notes,
      refinancedFromId: origin.id,
    };
    const created = await this.repo.refinance(origin.id, userId, newLoan);
    await this.audit.record({
      userId,
      action: 'CREATE',
      entity: 'Loan',
      entityId: created.id,
      snapshot: { refinancedFrom: origin.id, principal: newLoan.principal },
    });
    return created;
  }

  async summary(userId: string, now: Date): Promise<LoanSummary> {
    const loans = await this.repo.list(userId);
    let receivable = Money.zero();
    let interest = Money.zero();
    const overdueLoans: Loan[] = [];
    for (const loan of loans) {
      if (loan.status === LoanStatus.PAID || loan.status === LoanStatus.REFINANCED) {
        continue;
      }
      const pending = pendingBalance(loan.principal, loan.payments);
      receivable = receivable.add(pending);
      interest = interest.add(
        Money.of(
          expectedInterest({
            principal: loan.principal,
            interestType: loan.interestType,
            interestValue: loan.interestValue,
            date: loan.date,
            dueDate: loan.dueDate,
          }),
        ),
      );
      if (effectiveStatus(loan.status, pending, loan.dueDate, now) === LoanStatus.OVERDUE) {
        overdueLoans.push(loan);
      }
    }
    return {
      totalReceivable: receivable.toString(),
      totalExpectedInterest: interest.toString(),
      overdueLoans,
    };
  }
}
