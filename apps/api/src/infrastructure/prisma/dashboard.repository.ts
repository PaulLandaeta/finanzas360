import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { IncomeSource } from '@finanzas360/shared';
import { outstandingBalance } from '../../domain/debt/debt-math';
import type { DashboardData, DashboardRepository, UpcomingDue } from '../../domain/dashboard/ports';
import { pendingBalance } from '../../domain/loan/loan-math';
import { toBob } from '../../domain/shared/currency';
import { Money } from '../../domain/shared/money';
import { periodRange } from '../../domain/shared/period';
import { monthlyCost } from '../../domain/subscription/subscription-math';
import { PrismaService } from './prisma.service';

const UPCOMING_LIMIT = 5;

@Injectable()
export class PrismaDashboardRepository implements DashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getData(userId: string, month: number, year: number): Promise<DashboardData> {
    const { start, end } = periodRange(month, year);
    const dateWindow = { gte: start, lt: end };

    const [
      user,
      expenseAgg,
      incomeBySourceRaw,
      expenseByCategoryRaw,
      incomeByAccount,
      expenseByAccount,
      pendingIncomeRaw,
      activeLoans,
      debts,
      upcomingServicesRaw,
      upcomingSubsRaw,
      upcomingDebtsRaw,
    ] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { usdRate: true } }),
      this.prisma.expense.aggregate({ where: { userId, date: dateWindow }, _sum: { amount: true } }),
      this.prisma.income.groupBy({
        by: ['source', 'currency'],
        where: { userId, date: dateWindow },
        _sum: { amount: true },
        orderBy: [{ source: 'asc' }, { currency: 'asc' }],
      }),
      this.prisma.expense.groupBy({
        by: ['categoryId'],
        where: { userId, date: dateWindow },
        _sum: { amount: true },
        orderBy: { categoryId: 'asc' },
      }),
      this.prisma.income.groupBy({
        by: ['accountId', 'currency'],
        where: { userId, accountId: { not: null } },
        _sum: { amount: true },
      }),
      this.prisma.expense.groupBy({
        by: ['accountId', 'currency'],
        where: { userId, accountId: { not: null } },
        _sum: { amount: true },
      }),
      this.prisma.income.groupBy({
        by: ['currency'],
        where: { userId, status: 'PENDING' },
        _sum: { amount: true },
      }),
      this.prisma.loan.findMany({
        where: { userId, status: 'ACTIVE' },
        select: { principal: true, currency: true, payments: { select: { amount: true } } },
      }),
      this.prisma.debt.findMany({
        where: { userId, status: { not: 'CANCELLED' } },
        select: {
          currency: true,
          status: true,
          frequency: true,
          installmentAmount: true,
          installments: true,
          payments: { select: { amount: true, status: true } },
        },
      }),
      this.prisma.servicePayment.findMany({
        where: { status: 'PENDING', service: { userId } },
        orderBy: { dueDate: 'asc' },
        take: UPCOMING_LIMIT,
        include: { service: { select: { name: true } } },
      }),
      this.prisma.subscription.findMany({
        where: { userId, status: 'ACTIVE' },
        orderBy: { nextPaymentDate: 'asc' },
        take: UPCOMING_LIMIT,
      }),
      this.prisma.debtPayment.findMany({
        where: { status: 'PENDING', debt: { userId } },
        orderBy: { dueDate: 'asc' },
        take: UPCOMING_LIMIT,
        include: { debt: { select: { creditor: true } } },
      }),
    ]);

    const usdRate = user.usdRate.toFixed(4);
    const dec = (v: Prisma.Decimal | null): string => (v ?? new Prisma.Decimal(0)).toFixed(2);

    // Ingresos del periodo por fuente (consolidado BOB).
    const bySource = new Map<IncomeSource, Money>();
    let totalIncome = Money.zero();
    for (const g of incomeBySourceRaw) {
      const bob = toBob(dec(g._sum.amount), g.currency, usdRate);
      bySource.set(g.source, (bySource.get(g.source) ?? Money.zero()).add(bob));
      totalIncome = totalIncome.add(bob);
    }

    const categories = await this.prisma.category.findMany({
      where: { id: { in: expenseByCategoryRaw.map((g) => g.categoryId) } },
      select: { id: true, name: true },
    });
    const nameById = new Map(categories.map((c) => [c.id, c.name]));

    // Capital en cuentas = ingresos − gastos por cuenta (consolidado BOB).
    let accountsCapital = Money.zero();
    for (const g of incomeByAccount) {
      accountsCapital = accountsCapital.add(toBob(dec(g._sum.amount), g.currency, usdRate));
    }
    for (const g of expenseByAccount) {
      accountsCapital = accountsCapital.subtract(toBob(dec(g._sum.amount), g.currency, usdRate));
    }

    // Ingresos pendientes por cobrar (todo el histórico, consolidado BOB).
    let pendingIncome = Money.zero();
    for (const g of pendingIncomeRaw) {
      pendingIncome = pendingIncome.add(toBob(dec(g._sum.amount), g.currency, usdRate));
    }

    // Por cobrar = saldo de capital pendiente de préstamos activos (BOB).
    let receivable = Money.zero();
    for (const loan of activeLoans) {
      const pending = pendingBalance(
        loan.principal.toFixed(2),
        loan.payments.map((p) => ({ amount: p.amount.toFixed(2) })),
      );
      receivable = receivable.add(toBob(pending.toString(), loan.currency, usdRate));
    }

    // Saldo de deudas (BOB) y cuota mensual equivalente de las activas.
    let debtOutstanding = Money.zero();
    let monthlyDebtInstallment = Money.zero();
    for (const debt of debts) {
      const outstanding = outstandingBalance(
        debt.installmentAmount.toFixed(2),
        debt.installments,
        debt.payments.map((p) => ({ amount: p.amount.toFixed(2), status: p.status })),
      );
      debtOutstanding = debtOutstanding.add(toBob(outstanding.toString(), debt.currency, usdRate));
      if (debt.status === 'ACTIVE') {
        const monthly = monthlyCost(debt.installmentAmount.toFixed(2), debt.frequency);
        monthlyDebtInstallment = monthlyDebtInstallment.add(
          toBob(monthly.toString(), debt.currency, usdRate),
        );
      }
    }

    const upcomingServicePayments: UpcomingDue[] = upcomingServicesRaw.map((p) => ({
      name: p.service.name,
      dueDate: p.dueDate.toISOString().slice(0, 10),
      amount: p.amount.toFixed(2),
    }));
    const upcomingSubscriptions: UpcomingDue[] = upcomingSubsRaw.map((s) => ({
      name: s.name,
      dueDate: s.nextPaymentDate.toISOString().slice(0, 10),
      amount: s.amount.toFixed(2),
    }));
    const upcomingDebtPayments: UpcomingDue[] = upcomingDebtsRaw.map((p) => ({
      name: p.debt.creditor,
      dueDate: p.dueDate.toISOString().slice(0, 10),
      amount: p.amount.toFixed(2),
    }));

    return {
      totalIncome: totalIncome.toString(),
      totalExpense: dec(expenseAgg._sum.amount),
      incomeBySource: [...bySource.entries()].map(([source, m]) => ({ source, total: m.toString() })),
      expenseByCategory: expenseByCategoryRaw.map((g) => ({
        categoryId: g.categoryId,
        categoryName: nameById.get(g.categoryId) ?? '—',
        total: dec(g._sum.amount),
      })),
      accountsCapital: accountsCapital.toString(),
      receivable: receivable.toString(),
      debtOutstanding: debtOutstanding.toString(),
      monthlyDebtInstallment: monthlyDebtInstallment.toString(),
      pendingIncome: pendingIncome.toString(),
      upcomingServicePayments,
      upcomingSubscriptions,
      upcomingDebtPayments,
    };
  }
}
