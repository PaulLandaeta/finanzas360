import { IncomeSource } from '@finanzas360/shared';
import { GetDashboard } from '../../../src/application/use-cases/dashboard/get-dashboard';
import { natureOfSource } from '../../../src/domain/dashboard/income-nature';
import type { DashboardData, DashboardRepository } from '../../../src/domain/dashboard/ports';

describe('natureOfSource', () => {
  it('mapea fuentes a naturaleza (FR-017)', () => {
    expect(natureOfSource(IncomeSource.TEACHING)).toBe('labor');
    expect(natureOfSource(IncomeSource.FREELANCE)).toBe('labor');
    expect(natureOfSource(IncomeSource.STORE)).toBe('business');
    expect(natureOfSource(IncomeSource.BUSINESS)).toBe('business');
    expect(natureOfSource(IncomeSource.LOAN)).toBe('personal');
    expect(natureOfSource(IncomeSource.OTHER)).toBe('personal');
  });
});

class FakeDashboardRepository implements DashboardRepository {
  constructor(private readonly data: DashboardData) {}
  getData(): Promise<DashboardData> {
    return Promise.resolve(this.data);
  }
}

// Defaults para los campos patrimoniales/recurrentes añadidos al dashboard.
function dashboardData(partial: Partial<DashboardData>): DashboardData {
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

describe('GetDashboard', () => {
  it('calcula balance neto y agrupa ingresos por naturaleza', async () => {
    const repo = new FakeDashboardRepository(
      dashboardData({
        totalIncome: '1500.00',
        totalExpense: '400.00',
        incomeBySource: [
          { source: IncomeSource.FREELANCE, total: '1000.00' },
          { source: IncomeSource.STORE, total: '300.00' },
          { source: IncomeSource.OTHER, total: '200.00' },
        ],
        expenseByCategory: [{ categoryId: 'c1', categoryName: 'Comida', total: '400.00' }],
      }),
    );
    const result = await new GetDashboard(repo).execute('user-1', 6, 2026);

    expect(result.netBalance).toBe('1100.00');
    expect(result.incomeByNature.labor).toBe('1000.00');
    expect(result.incomeByNature.business).toBe('300.00');
    expect(result.incomeByNature.personal).toBe('200.00');
  });

  it('calcula patrimonio neto = capital + por cobrar − deudas', async () => {
    const repo = new FakeDashboardRepository(
      dashboardData({
        accountsCapital: '20000.00',
        receivable: '5000.00',
        debtOutstanding: '8000.00',
      }),
    );
    const result = await new GetDashboard(repo).execute('user-1', 6, 2026);
    expect(result.netWorth).toBe('17000.00');
  });

  it('devuelve ceros para periodo vacío', async () => {
    const repo = new FakeDashboardRepository(dashboardData({}));
    const result = await new GetDashboard(repo).execute('user-1', 1, 2020);
    expect(result.netBalance).toBe('0.00');
    expect(result.incomeByNature.personal).toBe('0.00');
    expect(result.netWorth).toBe('0.00');
  });
});
