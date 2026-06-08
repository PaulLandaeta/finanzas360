import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Business } from '../../domain/business/business';
import type {
  BusinessRepository,
  BusinessSummary,
  CreateBusinessData,
  UpdateBusinessData,
} from '../../domain/business/ports';
import { Money } from '../../domain/shared/money';
import { periodRange } from '../../domain/shared/period';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaBusinessRepository implements BusinessRepository {
  constructor(private readonly prisma: PrismaService) {}

  private dateWindow(month?: number, year?: number): { gte: Date; lt: Date } | undefined {
    if (month && year) {
      const { start, end } = periodRange(month, year);
      return { gte: start, lt: end };
    }
    return undefined;
  }

  list(userId: string): Promise<Business[]> {
    return this.prisma.business.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  findById(id: string, userId: string): Promise<Business | null> {
    return this.prisma.business.findFirst({ where: { id, userId } });
  }

  create(data: CreateBusinessData): Promise<Business> {
    return this.prisma.business.create({ data });
  }

  async update(id: string, userId: string, data: UpdateBusinessData): Promise<Business> {
    await this.prisma.business.updateMany({ where: { id, userId }, data });
    return this.prisma.business.findFirstOrThrow({ where: { id, userId } });
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.business.deleteMany({ where: { id, userId } });
  }

  async countMovements(businessId: string, userId: string): Promise<number> {
    const [incomes, expenses] = await Promise.all([
      this.prisma.income.count({ where: { businessId, userId } }),
      this.prisma.expense.count({ where: { businessId, userId } }),
    ]);
    return incomes + expenses;
  }

  async summary(
    userId: string,
    businessId: string,
    month?: number,
    year?: number,
  ): Promise<BusinessSummary | null> {
    const business = await this.prisma.business.findFirst({ where: { id: businessId, userId } });
    if (!business) {
      return null;
    }
    const date = this.dateWindow(month, year);
    const [income, expense] = await Promise.all([
      this.prisma.income.aggregate({
        where: { userId, businessId, ...(date ? { date } : {}) },
        _sum: { amount: true },
      }),
      this.prisma.expense.aggregate({
        where: { userId, businessId, ...(date ? { date } : {}) },
        _sum: { amount: true },
      }),
    ]);
    return this.buildSummary(
      businessId,
      business.name,
      income._sum.amount,
      expense._sum.amount,
    );
  }

  async comparison(userId: string, month?: number, year?: number): Promise<BusinessSummary[]> {
    const date = this.dateWindow(month, year);
    const businesses = await this.prisma.business.findMany({ where: { userId } });
    const [incomeGroups, expenseGroups] = await Promise.all([
      this.prisma.income.groupBy({
        by: ['businessId'],
        where: { userId, businessId: { not: null }, ...(date ? { date } : {}) },
        _sum: { amount: true },
        orderBy: { businessId: 'asc' },
      }),
      this.prisma.expense.groupBy({
        by: ['businessId'],
        where: { userId, businessId: { not: null }, ...(date ? { date } : {}) },
        _sum: { amount: true },
        orderBy: { businessId: 'asc' },
      }),
    ]);
    const incomeById = new Map(incomeGroups.map((g) => [g.businessId, g._sum.amount]));
    const expenseById = new Map(expenseGroups.map((g) => [g.businessId, g._sum.amount]));
    return businesses
      .map((b) =>
        this.buildSummary(b.id, b.name, incomeById.get(b.id) ?? null, expenseById.get(b.id) ?? null),
      )
      .sort((a, b) => Number(b.profit) - Number(a.profit));
  }

  private buildSummary(
    businessId: string,
    name: string,
    income: Prisma.Decimal | null,
    expense: Prisma.Decimal | null,
  ): BusinessSummary {
    const totalIncome = Money.of((income ?? new Prisma.Decimal(0)).toFixed(2));
    const totalExpense = Money.of((expense ?? new Prisma.Decimal(0)).toFixed(2));
    return {
      businessId,
      name,
      totalIncome: totalIncome.toString(),
      totalExpense: totalExpense.toString(),
      profit: totalIncome.subtract(totalExpense).toString(),
    };
  }
}
