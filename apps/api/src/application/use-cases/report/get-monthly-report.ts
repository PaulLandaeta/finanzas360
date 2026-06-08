import type { DashboardRepository } from '../../../domain/dashboard/ports';
import { natureOfSource } from '../../../domain/dashboard/income-nature';
import type { MonthlyReport } from '../../../domain/report/report';
import { Money } from '../../../domain/shared/money';

// Reporte mensual consolidado (FR-042). Recálculo siempre desde los registros (FR-045),
// reutilizando la agregación de ingresos/gastos del repositorio de dashboard.
export class GetMonthlyReport {
  constructor(private readonly dashboard: DashboardRepository) {}

  async execute(userId: string, month: number, year: number): Promise<MonthlyReport> {
    const data = await this.dashboard.getData(userId, month, year);

    const nature = { personal: Money.zero(), labor: Money.zero(), business: Money.zero() };
    for (const item of data.incomeBySource) {
      const key = natureOfSource(item.source);
      nature[key] = nature[key].add(Money.of(item.total));
    }

    const netBalance = Money.of(data.totalIncome).subtract(Money.of(data.totalExpense));

    return {
      month,
      year,
      totalIncome: data.totalIncome,
      totalExpense: data.totalExpense,
      netBalance: netBalance.toString(),
      incomeByNature: {
        personal: nature.personal.toString(),
        labor: nature.labor.toString(),
        business: nature.business.toString(),
      },
      incomeBySource: data.incomeBySource,
      expenseByCategory: data.expenseByCategory,
      debtOutstanding: data.debtOutstanding,
      monthlyDebtInstallment: data.monthlyDebtInstallment,
      upcomingServicePayments: data.upcomingServicePayments,
      upcomingDebtPayments: data.upcomingDebtPayments,
    };
  }
}
