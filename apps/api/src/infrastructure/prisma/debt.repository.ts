import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { DebtStatus } from '@finanzas360/shared';
import type { Debt, DebtPayment, UpcomingDebtPayment } from '../../domain/debt/debt';
import type {
  CreateDebtData,
  CreateDebtPaymentData,
  DebtRepository,
  UpdateDebtData,
} from '../../domain/debt/ports';
import { PrismaService } from './prisma.service';

type DebtRow = Prisma.DebtGetPayload<Record<string, never>>;
type PaymentRow = Prisma.DebtPaymentGetPayload<Record<string, never>>;

@Injectable()
export class PrismaDebtRepository implements DebtRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toDebt(row: DebtRow): Debt {
    return {
      id: row.id,
      userId: row.userId,
      creditor: row.creditor,
      description: row.description,
      principal: row.principal.toFixed(2),
      currency: row.currency,
      interestRate: row.interestRate ? row.interestRate.toFixed(4) : null,
      installmentAmount: row.installmentAmount.toFixed(2),
      installments: row.installments,
      frequency: row.frequency,
      startDate: row.startDate,
      nextDueDate: row.nextDueDate,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private toPayment(row: PaymentRow): DebtPayment {
    return {
      id: row.id,
      debtId: row.debtId,
      amount: row.amount.toFixed(2),
      currency: row.currency,
      dueDate: row.dueDate,
      paidDate: row.paidDate,
      status: row.status,
      note: row.note,
      createdAt: row.createdAt,
    };
  }

  async list(userId: string, status?: DebtStatus): Promise<Debt[]> {
    const rows = await this.prisma.debt.findMany({
      where: { userId, ...(status ? { status } : {}) },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.toDebt(r));
  }

  async findById(id: string, userId: string): Promise<Debt | null> {
    const row = await this.prisma.debt.findFirst({ where: { id, userId } });
    return row ? this.toDebt(row) : null;
  }

  async create(data: CreateDebtData): Promise<Debt> {
    const row = await this.prisma.debt.create({
      data: {
        userId: data.userId,
        creditor: data.creditor,
        description: data.description,
        principal: new Prisma.Decimal(data.principal),
        interestRate: data.interestRate ? new Prisma.Decimal(data.interestRate) : null,
        installmentAmount: new Prisma.Decimal(data.installmentAmount),
        installments: data.installments,
        frequency: data.frequency,
        startDate: data.startDate,
        nextDueDate: data.nextDueDate,
        status: data.status,
      },
    });
    return this.toDebt(row);
  }

  async update(id: string, userId: string, data: UpdateDebtData): Promise<Debt> {
    await this.prisma.debt.updateMany({
      where: { id, userId },
      data: {
        ...(data.creditor !== undefined ? { creditor: data.creditor } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.principal !== undefined ? { principal: new Prisma.Decimal(data.principal) } : {}),
        ...(data.interestRate !== undefined
          ? { interestRate: data.interestRate ? new Prisma.Decimal(data.interestRate) : null }
          : {}),
        ...(data.installmentAmount !== undefined
          ? { installmentAmount: new Prisma.Decimal(data.installmentAmount) }
          : {}),
        ...(data.installments !== undefined ? { installments: data.installments } : {}),
        ...(data.frequency !== undefined ? { frequency: data.frequency } : {}),
        ...(data.startDate !== undefined ? { startDate: data.startDate } : {}),
        ...(data.nextDueDate !== undefined ? { nextDueDate: data.nextDueDate } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
    });
    const row = await this.prisma.debt.findFirstOrThrow({ where: { id, userId } });
    return this.toDebt(row);
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.debt.deleteMany({ where: { id, userId } });
  }

  async listPayments(debtId: string, userId: string): Promise<DebtPayment[]> {
    const rows = await this.prisma.debtPayment.findMany({
      where: { debtId, debt: { userId } },
      orderBy: { dueDate: 'asc' },
    });
    return rows.map((r) => this.toPayment(r));
  }

  async findPayment(paymentId: string, userId: string): Promise<DebtPayment | null> {
    const row = await this.prisma.debtPayment.findFirst({
      where: { id: paymentId, debt: { userId } },
    });
    return row ? this.toPayment(row) : null;
  }

  async createPayment(data: CreateDebtPaymentData): Promise<DebtPayment> {
    const row = await this.prisma.debtPayment.create({
      data: {
        debtId: data.debtId,
        amount: new Prisma.Decimal(data.amount),
        dueDate: data.dueDate,
      },
    });
    return this.toPayment(row);
  }

  async markPaid(paymentId: string, userId: string, paidDate: Date): Promise<DebtPayment> {
    await this.prisma.debtPayment.updateMany({
      where: { id: paymentId, debt: { userId } },
      data: { status: 'PAID', paidDate },
    });
    const row = await this.prisma.debtPayment.findFirstOrThrow({
      where: { id: paymentId, debt: { userId } },
    });
    return this.toPayment(row);
  }

  countPayments(debtId: string): Promise<number> {
    return this.prisma.debtPayment.count({ where: { debtId } });
  }

  async existsPayment(debtId: string, dueDate: Date): Promise<boolean> {
    const count = await this.prisma.debtPayment.count({ where: { debtId, dueDate } });
    return count > 0;
  }

  async upcoming(userId: string): Promise<UpcomingDebtPayment[]> {
    const rows = await this.prisma.debtPayment.findMany({
      where: { status: 'PENDING', debt: { userId } },
      orderBy: { dueDate: 'asc' },
      include: { debt: true },
    });
    return rows.map((r) => ({ ...this.toPayment(r), creditor: r.debt.creditor }));
  }

  async listDue(today: Date): Promise<Debt[]> {
    const rows = await this.prisma.debt.findMany({
      where: { status: 'ACTIVE', nextDueDate: { lte: today } },
      orderBy: { nextDueDate: 'asc' },
    });
    return rows.map((r) => this.toDebt(r));
  }
}
