import type { DebtStatus } from '@finanzas360/shared';
import type { AuditLogger } from '../../../domain/audit/ports';
import type { Debt, DebtPayment, UpcomingDebtPayment } from '../../../domain/debt/debt';
import {
  isFullyPaid,
  outstandingBalance,
  paidInstallments,
} from '../../../domain/debt/debt-math';
import type {
  CreateDebtData,
  DebtRepository,
  UpdateDebtData,
} from '../../../domain/debt/ports';
import { ConflictError, NotFoundError } from '../../../domain/shared/errors';
import { Money } from '../../../domain/shared/money';
import { monthlyCost } from '../../../domain/subscription/subscription-math';

export type CreateDebtInput = Omit<CreateDebtData, 'userId' | 'nextDueDate' | 'status'>;
export type UpdateDebtInput = Omit<UpdateDebtData, 'nextDueDate' | 'status'>;

// Vista enriquecida: deuda + saldo pendiente y cuotas pagadas (calculados, no persistidos — FR-045).
export interface DebtView extends Debt {
  outstanding: string;
  paidInstallments: number;
}

export interface DebtSummary {
  totalOutstanding: string;
  monthlyTotal: string;
  activeCount: number;
  upcoming: UpcomingDebtPayment[];
}

export class DebtUseCases {
  constructor(
    private readonly repo: DebtRepository,
    private readonly audit: AuditLogger,
  ) {}

  async list(userId: string, status?: DebtStatus): Promise<DebtView[]> {
    const debts = await this.repo.list(userId, status);
    return Promise.all(debts.map((d) => this.toView(d, userId)));
  }

  async getById(userId: string, id: string): Promise<DebtView> {
    const debt = await this.assertExists(userId, id);
    return this.toView(debt, userId);
  }

  async create(userId: string, input: CreateDebtInput): Promise<DebtView> {
    const created = await this.repo.create({
      ...input,
      userId,
      nextDueDate: input.startDate,
      status: 'ACTIVE',
    });
    await this.audit.record({
      userId,
      action: 'CREATE',
      entity: 'Debt',
      entityId: created.id,
      snapshot: { creditor: created.creditor, installmentAmount: created.installmentAmount },
    });
    return this.toView(created, userId);
  }

  async update(userId: string, id: string, input: UpdateDebtInput): Promise<DebtView> {
    await this.assertExists(userId, id);
    const updated = await this.repo.update(id, userId, input);
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'Debt',
      entityId: id,
      snapshot: { ...input },
    });
    return this.toView(updated, userId);
  }

  pause(userId: string, id: string): Promise<DebtView> {
    return this.changeStatus(userId, id, 'PAUSED');
  }

  resume(userId: string, id: string): Promise<DebtView> {
    return this.changeStatus(userId, id, 'ACTIVE');
  }

  cancel(userId: string, id: string): Promise<DebtView> {
    return this.changeStatus(userId, id, 'CANCELLED');
  }

  async listPayments(userId: string, debtId: string): Promise<DebtPayment[]> {
    await this.assertExists(userId, debtId);
    return this.repo.listPayments(debtId, userId);
  }

  // Marca una cuota como pagada; si con esto se completan todas, la deuda pasa a PAID.
  async payInstallment(userId: string, paymentId: string, paidDate: Date): Promise<DebtPayment> {
    const payment = await this.repo.findPayment(paymentId, userId);
    if (!payment) {
      throw new NotFoundError('Cuota');
    }
    if (payment.status === 'PAID') {
      throw new ConflictError('La cuota ya está pagada');
    }
    const updated = await this.repo.markPaid(paymentId, userId, paidDate);
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'DebtPayment',
      entityId: paymentId,
      snapshot: { status: 'PAID', paidDate: paidDate.toISOString().slice(0, 10) },
    });

    const debt = await this.repo.findById(payment.debtId, userId);
    if (debt && debt.status === 'ACTIVE') {
      const payments = await this.repo.listPayments(debt.id, userId);
      if (isFullyPaid(debt.installments, payments)) {
        await this.repo.update(debt.id, userId, { status: 'PAID' });
      }
    }
    return updated;
  }

  async summary(userId: string): Promise<DebtSummary> {
    const debts = await this.repo.list(userId);
    let totalOutstanding = Money.zero();
    let monthlyTotal = Money.zero();
    let activeCount = 0;

    for (const debt of debts) {
      if (debt.status === 'CANCELLED') continue;
      const payments = await this.repo.listPayments(debt.id, userId);
      totalOutstanding = totalOutstanding.add(
        outstandingBalance(debt.installmentAmount, debt.installments, payments),
      );
      if (debt.status === 'ACTIVE') {
        activeCount += 1;
        monthlyTotal = monthlyTotal.add(monthlyCost(debt.installmentAmount, debt.frequency));
      }
    }

    return {
      totalOutstanding: totalOutstanding.round().toString(),
      monthlyTotal: monthlyTotal.round().toString(),
      activeCount,
      upcoming: await this.repo.upcoming(userId),
    };
  }

  private async changeStatus(userId: string, id: string, status: DebtStatus): Promise<DebtView> {
    await this.assertExists(userId, id);
    const updated = await this.repo.update(id, userId, { status });
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'Debt',
      entityId: id,
      snapshot: { status },
    });
    return this.toView(updated, userId);
  }

  private async toView(debt: Debt, userId: string): Promise<DebtView> {
    const payments = await this.repo.listPayments(debt.id, userId);
    return {
      ...debt,
      outstanding: outstandingBalance(
        debt.installmentAmount,
        debt.installments,
        payments,
      )
        .round()
        .toString(),
      paidInstallments: paidInstallments(payments),
    };
  }

  private async assertExists(userId: string, id: string): Promise<Debt> {
    const debt = await this.repo.findById(id, userId);
    if (!debt) {
      throw new NotFoundError('Deuda');
    }
    return debt;
  }
}
