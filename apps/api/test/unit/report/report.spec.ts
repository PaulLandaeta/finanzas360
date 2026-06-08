import { GetComparison } from '../../../src/application/use-cases/report/get-comparison';
import { GetMonthlyReport } from '../../../src/application/use-cases/report/get-monthly-report';
import type { DashboardData, DashboardRepository } from '../../../src/domain/dashboard/ports';

function dd(partial: Partial<DashboardData>): DashboardData {
  return {
    totalIncome: '0.00',
    totalExpense: '0.00',
    incomeBySource: [],
    expenseByCategory: [],
    accountsCapital: '0.00',
    receivable: '0.00',
    debtOutstanding: '0.00',
    monthlyDebtInstallment: '0.00',
    pendingIncome: '0.00',
    upcomingServicePayments: [],
    upcomingSubscriptions: [],
    upcomingDebtPayments: [],
    ...partial,
  };
}

// Repo de dashboard en memoria: datos por (month, year).
class InMemoryDashboardRepository implements DashboardRepository {
  data = new Map<string, DashboardData>();
  private key(m: number, y: number): string {
    return `${y}-${m}`;
  }
  set(m: number, y: number, d: DashboardData): void {
    this.data.set(this.key(m, y), d);
  }
  getData(_userId: string, month: number, year: number): Promise<DashboardData> {
    return Promise.resolve(this.data.get(this.key(month, year)) ?? dd({}));
  }
}

const USER = 'user-1';

describe('GetMonthlyReport', () => {
  it('consolida ingresos/gastos, balance neto y naturaleza de ingreso', async () => {
    const repo = new InMemoryDashboardRepository();
    repo.set(
      6,
      2026,
      dd({
        totalIncome: '1500.00',
        totalExpense: '600.00',
        incomeBySource: [
          { source: 'TEACHING', total: '1000.00' }, // labor
          { source: 'BUSINESS', total: '500.00' }, // business
        ],
        expenseByCategory: [{ categoryId: 'c1', categoryName: 'Comida', total: '600.00' }],
      }),
    );
    const uc = new GetMonthlyReport(repo);
    const report = await uc.execute(USER, 6, 2026);
    expect(report.totalIncome).toBe('1500.00');
    expect(report.netBalance).toBe('900.00');
    expect(report.incomeByNature.labor).toBe('1000.00');
    expect(report.incomeByNature.business).toBe('500.00');
    expect(report.expenseByCategory).toHaveLength(1);
  });
});

describe('GetComparison', () => {
  it('arma la serie de tendencias de los últimos N meses con balance neto', async () => {
    const repo = new InMemoryDashboardRepository();
    repo.set(5, 2026, dd({ totalIncome: '800.00', totalExpense: '300.00' }));
    repo.set(6, 2026, dd({ totalIncome: '1000.00', totalExpense: '700.00' }));
    const uc = new GetComparison(repo);
    const report = await uc.execute(USER, 6, 2026, 3);
    expect(report.points).toHaveLength(3);
    // abril (vacío) → mayo → junio
    expect(report.points[0]).toMatchObject({ month: 4, year: 2026, netBalance: '0.00' });
    expect(report.points[1]).toMatchObject({ month: 5, year: 2026, netBalance: '500.00' });
    expect(report.points[2]).toMatchObject({ month: 6, year: 2026, netBalance: '300.00' });
  });
});
