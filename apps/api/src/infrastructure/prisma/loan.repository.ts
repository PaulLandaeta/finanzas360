import { Injectable } from '@nestjs/common';
import { LoanStatus } from '@finanzas360/shared';
import { Prisma } from '@prisma/client';
import type { Loan, LoanPayment } from '../../domain/loan/loan';
import type {
  CreateLoanData,
  CreatePaymentData,
  LoanRepository,
  UpdateLoanData,
} from '../../domain/loan/ports';
import { NotFoundError } from '../../domain/shared/errors';
import { PrismaService } from './prisma.service';

type LoanRow = Prisma.LoanGetPayload<{ include: { payments: true } }>;
type PaymentRow = Prisma.LoanPaymentGetPayload<Record<string, never>>;

@Injectable()
export class PrismaLoanRepository implements LoanRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toPayment(row: PaymentRow): LoanPayment {
    return {
      id: row.id,
      loanId: row.loanId,
      amount: row.amount.toFixed(2),
      date: row.date,
      paymentMethod: row.paymentMethod,
      note: row.note,
      createdAt: row.createdAt,
    };
  }

  private toDomain(row: LoanRow): Loan {
    return {
      id: row.id,
      userId: row.userId,
      borrower: row.borrower,
      principal: row.principal.toFixed(2),
      currency: row.currency,
      interestType: row.interestType,
      interestValue: row.interestValue.toString(),
      date: row.date,
      dueDate: row.dueDate,
      status: row.status,
      notes: row.notes,
      refinancedFromId: row.refinancedFromId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      payments: row.payments
        .slice()
        .sort((a, b) => a.date.getTime() - b.date.getTime())
        .map((p) => this.toPayment(p)),
    };
  }

  list(userId: string): Promise<Loan[]> {
    return this.prisma.loan
      .findMany({ where: { userId }, include: { payments: true }, orderBy: { date: 'desc' } })
      .then((rows) => rows.map((r) => this.toDomain(r)));
  }

  async findById(id: string, userId: string): Promise<Loan | null> {
    const row = await this.prisma.loan.findFirst({ where: { id, userId }, include: { payments: true } });
    return row ? this.toDomain(row) : null;
  }

  async create(data: CreateLoanData): Promise<Loan> {
    const row = await this.prisma.loan.create({
      data: {
        userId: data.userId,
        borrower: data.borrower,
        principal: new Prisma.Decimal(data.principal),
        interestType: data.interestType,
        interestValue: new Prisma.Decimal(data.interestValue),
        date: data.date,
        dueDate: data.dueDate,
        notes: data.notes,
        refinancedFromId: data.refinancedFromId,
      },
      include: { payments: true },
    });
    return this.toDomain(row);
  }

  async update(id: string, userId: string, data: UpdateLoanData): Promise<Loan> {
    await this.prisma.loan.updateMany({ where: { id, userId }, data });
    const row = await this.prisma.loan.findFirstOrThrow({
      where: { id, userId },
      include: { payments: true },
    });
    return this.toDomain(row);
  }

  async addPayment(
    loanId: string,
    userId: string,
    payment: CreatePaymentData,
    markPaid: boolean,
  ): Promise<Loan> {
    const row = await this.prisma.$transaction(async (tx) => {
      const loan = await tx.loan.findFirst({ where: { id: loanId, userId } });
      if (!loan) {
        throw new NotFoundError('Préstamo');
      }
      await tx.loanPayment.create({
        data: {
          loanId,
          amount: new Prisma.Decimal(payment.amount),
          date: payment.date,
          paymentMethod: payment.paymentMethod,
          note: payment.note,
        },
      });
      if (markPaid) {
        await tx.loan.update({ where: { id: loanId }, data: { status: LoanStatus.PAID } });
      }
      return tx.loan.findFirstOrThrow({ where: { id: loanId }, include: { payments: true } });
    });
    return this.toDomain(row);
  }

  async refinance(originId: string, userId: string, newLoan: CreateLoanData): Promise<Loan> {
    const row = await this.prisma.$transaction(async (tx) => {
      const origin = await tx.loan.findFirst({ where: { id: originId, userId } });
      if (!origin) {
        throw new NotFoundError('Préstamo');
      }
      await tx.loan.update({ where: { id: originId }, data: { status: LoanStatus.REFINANCED } });
      const created = await tx.loan.create({
        data: {
          userId: newLoan.userId,
          borrower: newLoan.borrower,
          principal: new Prisma.Decimal(newLoan.principal),
          interestType: newLoan.interestType,
          interestValue: new Prisma.Decimal(newLoan.interestValue),
          date: newLoan.date,
          dueDate: newLoan.dueDate,
          notes: newLoan.notes,
          refinancedFromId: newLoan.refinancedFromId,
        },
        include: { payments: true },
      });
      return created;
    });
    return this.toDomain(row);
  }
}
