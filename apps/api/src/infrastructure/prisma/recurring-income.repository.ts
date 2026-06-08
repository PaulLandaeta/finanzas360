import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { SubscriptionStatus } from '@finanzas360/shared';
import type { RecurringIncome } from '../../domain/recurring-income/recurring-income';
import type {
  CreateRecurringIncomeData,
  RecurringIncomeRepository,
  UpdateRecurringIncomeData,
} from '../../domain/recurring-income/ports';
import { PrismaService } from './prisma.service';

type Row = Prisma.RecurringIncomeGetPayload<Record<string, never>>;

@Injectable()
export class PrismaRecurringIncomeRepository implements RecurringIncomeRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toDomain(row: Row): RecurringIncome {
    return {
      id: row.id,
      userId: row.userId,
      source: row.source,
      categoryId: row.categoryId,
      amount: row.amount.toFixed(2),
      currency: row.currency,
      description: row.description,
      paymentMethod: row.paymentMethod,
      businessId: row.businessId,
      accountId: row.accountId,
      frequency: row.frequency,
      startDate: row.startDate,
      endDate: row.endDate,
      nextRunDate: row.nextRunDate,
      lastGeneratedDate: row.lastGeneratedDate,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async list(userId: string, status?: SubscriptionStatus): Promise<RecurringIncome[]> {
    const rows = await this.prisma.recurringIncome.findMany({
      where: { userId, ...(status ? { status } : {}) },
      orderBy: { nextRunDate: 'asc' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async findById(id: string, userId: string): Promise<RecurringIncome | null> {
    const row = await this.prisma.recurringIncome.findFirst({ where: { id, userId } });
    return row ? this.toDomain(row) : null;
  }

  async create(data: CreateRecurringIncomeData): Promise<RecurringIncome> {
    const row = await this.prisma.recurringIncome.create({
      data: {
        userId: data.userId,
        source: data.source,
        categoryId: data.categoryId,
        amount: new Prisma.Decimal(data.amount),
        description: data.description,
        paymentMethod: data.paymentMethod,
        businessId: data.businessId,
        accountId: data.accountId,
        frequency: data.frequency,
        startDate: data.startDate,
        endDate: data.endDate,
        nextRunDate: data.nextRunDate,
        status: data.status,
      },
    });
    return this.toDomain(row);
  }

  async update(
    id: string,
    userId: string,
    data: UpdateRecurringIncomeData,
  ): Promise<RecurringIncome> {
    await this.prisma.recurringIncome.updateMany({
      where: { id, userId },
      data: {
        ...(data.source !== undefined ? { source: data.source } : {}),
        ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
        ...(data.amount !== undefined ? { amount: new Prisma.Decimal(data.amount) } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.paymentMethod !== undefined ? { paymentMethod: data.paymentMethod } : {}),
        ...(data.businessId !== undefined ? { businessId: data.businessId } : {}),
        ...(data.accountId !== undefined ? { accountId: data.accountId } : {}),
        ...(data.frequency !== undefined ? { frequency: data.frequency } : {}),
        ...(data.startDate !== undefined ? { startDate: data.startDate } : {}),
        ...(data.endDate !== undefined ? { endDate: data.endDate } : {}),
        ...(data.nextRunDate !== undefined ? { nextRunDate: data.nextRunDate } : {}),
        ...(data.lastGeneratedDate !== undefined
          ? { lastGeneratedDate: data.lastGeneratedDate }
          : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
    });
    const row = await this.prisma.recurringIncome.findFirstOrThrow({ where: { id, userId } });
    return this.toDomain(row);
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.recurringIncome.deleteMany({ where: { id, userId } });
  }

  // Cross-tenant: plantillas ACTIVE cuya próxima fecha ya venció. El filtro por endDate lo aplica
  // el caso de uso (isDue), evitando comparar dos columnas en SQL.
  async listDue(today: Date): Promise<RecurringIncome[]> {
    const rows = await this.prisma.recurringIncome.findMany({
      where: { status: 'ACTIVE', nextRunDate: { lte: today } },
      orderBy: { nextRunDate: 'asc' },
    });
    return rows.map((r) => this.toDomain(r));
  }
}
