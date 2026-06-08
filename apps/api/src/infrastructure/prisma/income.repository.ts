import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Income } from '../../domain/income/income';
import type {
  CreateIncomeData,
  IncomeFilter,
  IncomePage,
  IncomeRepository,
  UpdateIncomeData,
} from '../../domain/income/ports';
import { periodRange } from '../../domain/shared/period';
import { PrismaService } from './prisma.service';

type IncomeRow = Prisma.IncomeGetPayload<Record<string, never>>;

@Injectable()
export class PrismaIncomeRepository implements IncomeRepository {
  constructor(private readonly prisma: PrismaService) {}

  private where(userId: string, filter: Partial<IncomeFilter>): Prisma.IncomeWhereInput {
    const where: Prisma.IncomeWhereInput = { userId };
    if (filter.source) where.source = filter.source;
    if (filter.categoryId) where.categoryId = filter.categoryId;
    if (filter.status) where.status = filter.status;
    if (filter.recurringIncomeId) where.recurringIncomeId = filter.recurringIncomeId;
    if (filter.month && filter.year) {
      const { start, end } = periodRange(filter.month, filter.year);
      where.date = { gte: start, lt: end };
    }
    return where;
  }

  private toDomain(row: IncomeRow): Income {
    return {
      id: row.id,
      userId: row.userId,
      source: row.source,
      categoryId: row.categoryId,
      amount: row.amount.toFixed(2),
      currency: row.currency,
      date: row.date,
      description: row.description,
      paymentMethod: row.paymentMethod,
      status: row.status,
      businessId: row.businessId,
      accountId: row.accountId,
      recurringIncomeId: row.recurringIncomeId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async list(userId: string, filter: IncomeFilter): Promise<IncomePage> {
    const where = this.where(userId, filter);
    const [rows, total, byCurrency] = await Promise.all([
      this.prisma.income.findMany({
        where,
        orderBy: { date: 'desc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.prisma.income.count({ where }),
      this.prisma.income.groupBy({
        by: ['currency'],
        where,
        _sum: { amount: true },
        orderBy: { currency: 'asc' },
      }),
    ]);
    return {
      data: rows.map((r) => this.toDomain(r)),
      page: filter.page,
      pageSize: filter.pageSize,
      total,
      totalsByCurrency: byCurrency.map((g) => ({
        currency: g.currency,
        total: (g._sum.amount ?? new Prisma.Decimal(0)).toFixed(2),
      })),
    };
  }

  async findById(id: string, userId: string): Promise<Income | null> {
    const row = await this.prisma.income.findFirst({ where: { id, userId } });
    return row ? this.toDomain(row) : null;
  }

  async create(data: CreateIncomeData): Promise<Income> {
    const row = await this.prisma.income.create({
      data: { ...data, amount: new Prisma.Decimal(data.amount) },
    });
    return this.toDomain(row);
  }

  async update(id: string, userId: string, data: UpdateIncomeData): Promise<Income> {
    const { amount, ...rest } = data;
    await this.prisma.income.updateMany({
      where: { id, userId },
      data: { ...rest, ...(amount !== undefined ? { amount: new Prisma.Decimal(amount) } : {}) },
    });
    const row = await this.prisma.income.findFirstOrThrow({ where: { id, userId } });
    return this.toDomain(row);
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.income.deleteMany({ where: { id, userId } });
  }

  async existsForRecurring(recurringIncomeId: string, date: Date): Promise<boolean> {
    const count = await this.prisma.income.count({ where: { recurringIncomeId, date } });
    return count > 0;
  }
}
