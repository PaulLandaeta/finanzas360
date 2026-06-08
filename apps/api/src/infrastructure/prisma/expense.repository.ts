import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Expense } from '../../domain/expense/expense';
import type {
  CategoryTotal,
  CreateExpenseData,
  ExpenseFilter,
  ExpensePage,
  ExpenseRepository,
  UpdateExpenseData,
} from '../../domain/expense/ports';
import { periodRange } from '../../domain/shared/period';
import { PrismaService } from './prisma.service';

type ExpenseRow = Prisma.ExpenseGetPayload<Record<string, never>>;

@Injectable()
export class PrismaExpenseRepository implements ExpenseRepository {
  constructor(private readonly prisma: PrismaService) {}

  private where(userId: string, filter: Partial<ExpenseFilter>): Prisma.ExpenseWhereInput {
    const where: Prisma.ExpenseWhereInput = { userId };
    if (filter.categoryId) where.categoryId = filter.categoryId;
    if (filter.type) where.type = filter.type;
    if (filter.businessId) where.businessId = filter.businessId;
    if (filter.forDaughter !== undefined) where.forDaughter = filter.forDaughter;
    if (filter.month && filter.year) {
      const { start, end } = periodRange(filter.month, filter.year);
      where.date = { gte: start, lt: end };
    }
    return where;
  }

  private toDomain(row: ExpenseRow): Expense {
    return {
      id: row.id,
      userId: row.userId,
      categoryId: row.categoryId,
      amount: row.amount.toFixed(2),
      currency: row.currency,
      date: row.date,
      description: row.description,
      paymentMethod: row.paymentMethod,
      type: row.type,
      businessId: row.businessId,
      storeId: row.storeId,
      accountId: row.accountId,
      forDaughter: row.forDaughter,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async list(userId: string, filter: ExpenseFilter): Promise<ExpensePage> {
    const where = this.where(userId, filter);
    const [rows, total, aggregate, grouped] = await Promise.all([
      this.prisma.expense.findMany({
        where,
        orderBy: { date: 'desc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.prisma.expense.count({ where }),
      this.prisma.expense.aggregate({ where, _sum: { amount: true } }),
      this.prisma.expense.groupBy({
        by: ['categoryId'],
        where,
        _sum: { amount: true },
        orderBy: { categoryId: 'asc' },
      }),
    ]);

    const categories = await this.prisma.category.findMany({
      where: { id: { in: grouped.map((g) => g.categoryId) } },
      select: { id: true, name: true },
    });
    const nameById = new Map(categories.map((c) => [c.id, c.name]));
    const totalsByCategory: CategoryTotal[] = grouped.map((g) => ({
      categoryId: g.categoryId,
      categoryName: nameById.get(g.categoryId) ?? '—',
      total: (g._sum.amount ?? new Prisma.Decimal(0)).toFixed(2),
    }));

    return {
      data: rows.map((r) => this.toDomain(r)),
      page: filter.page,
      pageSize: filter.pageSize,
      total,
      totalAmount: (aggregate._sum.amount ?? new Prisma.Decimal(0)).toFixed(2),
      totalsByCategory,
    };
  }

  async findById(id: string, userId: string): Promise<Expense | null> {
    const row = await this.prisma.expense.findFirst({ where: { id, userId } });
    return row ? this.toDomain(row) : null;
  }

  async create(data: CreateExpenseData): Promise<Expense> {
    const row = await this.prisma.expense.create({
      data: { ...data, amount: new Prisma.Decimal(data.amount) },
    });
    return this.toDomain(row);
  }

  async update(id: string, userId: string, data: UpdateExpenseData): Promise<Expense> {
    const { amount, ...rest } = data;
    await this.prisma.expense.updateMany({
      where: { id, userId },
      data: { ...rest, ...(amount !== undefined ? { amount: new Prisma.Decimal(amount) } : {}) },
    });
    const row = await this.prisma.expense.findFirstOrThrow({ where: { id, userId } });
    return this.toDomain(row);
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.expense.deleteMany({ where: { id, userId } });
  }
}
