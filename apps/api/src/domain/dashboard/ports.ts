import type { IncomeSource } from '@finanzas360/shared';

export const DASHBOARD_REPOSITORY = 'DASHBOARD_REPOSITORY';

export interface SourceTotal {
  source: IncomeSource;
  total: string;
}

export interface CategoryTotalDTO {
  categoryId: string;
  categoryName: string;
  total: string;
}

export interface DashboardData {
  totalIncome: string;
  totalExpense: string;
  incomeBySource: SourceTotal[];
  expenseByCategory: CategoryTotalDTO[];
  // Posición patrimonial (todo en BOB).
  accountsCapital: string;
  receivable: string;
  debtOutstanding: string;
  monthlyDebtInstallment: string;
  // Dinero esperado: ingresos en estado PENDING (todo el histórico).
  pendingIncome: string;
  // Próximos vencimientos (tope 5 c/u, ordenados por fecha).
  upcomingServicePayments: UpcomingDue[];
  upcomingSubscriptions: UpcomingDue[];
  upcomingDebtPayments: UpcomingDue[];
}

export interface UpcomingDue {
  name: string;
  dueDate: string;
  amount: string;
}

export interface DashboardRepository {
  getData(userId: string, month: number, year: number): Promise<DashboardData>;
}
