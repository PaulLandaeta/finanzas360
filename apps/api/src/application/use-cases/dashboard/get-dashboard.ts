import type {
  SourceTotal,
  CategoryTotalDTO,
  DashboardRepository,
  UpcomingDue,
} from '../../../domain/dashboard/ports';
import { natureOfSource } from '../../../domain/dashboard/income-nature';
import { Money } from '../../../domain/shared/money';

export interface DashboardResult {
  month: number;
  year: number;
  totalIncome: string;
  totalExpense: string;
  netBalance: string;
  incomeByNature: { personal: string; labor: string; business: string };
  incomeBySource: SourceTotal[];
  expenseByCategory: CategoryTotalDTO[];
  // Posición patrimonial (BOB): patrimonio neto = capital + por cobrar − deudas.
  accountsCapital: string;
  receivable: string;
  debtOutstanding: string;
  netWorth: string;
  monthlyDebtInstallment: string;
  pendingIncome: string;
  // Próximos vencimientos.
  upcomingServicePayments: UpcomingDue[];
  upcomingSubscriptions: UpcomingDue[];
  upcomingDebtPayments: UpcomingDue[];
}

// Orquesta el resumen mensual (FR-014/016/017). Recálculo siempre desde los registros (FR-045).
export class GetDashboard {
  constructor(private readonly repo: DashboardRepository) {}

  async execute(userId: string, month: number, year: number): Promise<DashboardResult> {
    const data = await this.repo.getData(userId, month, year);

    const nature = { personal: Money.zero(), labor: Money.zero(), business: Money.zero() };
    for (const item of data.incomeBySource) {
      const key = natureOfSource(item.source);
      nature[key] = nature[key].add(Money.of(item.total));
    }

    const netBalance = Money.of(data.totalIncome).subtract(Money.of(data.totalExpense));

    // Patrimonio neto = capital en cuentas + por cobrar (préstamos) − saldo de deudas.
    const netWorth = Money.of(data.accountsCapital)
      .add(Money.of(data.receivable))
      .subtract(Money.of(data.debtOutstanding));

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
      accountsCapital: data.accountsCapital,
      receivable: data.receivable,
      debtOutstanding: data.debtOutstanding,
      netWorth: netWorth.toString(),
      monthlyDebtInstallment: data.monthlyDebtInstallment,
      pendingIncome: data.pendingIncome,
      upcomingServicePayments: data.upcomingServicePayments,
      upcomingSubscriptions: data.upcomingSubscriptions,
      upcomingDebtPayments: data.upcomingDebtPayments,
    };
  }
}
