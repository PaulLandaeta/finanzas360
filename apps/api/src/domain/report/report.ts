import type { IncomeSource } from '@finanzas360/shared';

export interface ReportUpcoming {
  name: string;
  dueDate: string;
  amount: string;
}

export interface MonthlyReport {
  month: number;
  year: number;
  totalIncome: string;
  totalExpense: string;
  netBalance: string;
  incomeByNature: { personal: string; labor: string; business: string };
  incomeBySource: { source: IncomeSource; total: string }[];
  expenseByCategory: { categoryId: string; categoryName: string; total: string }[];
  // Deudas y próximos compromisos (snapshot, FR-057/FR-062).
  debtOutstanding: string;
  monthlyDebtInstallment: string;
  upcomingServicePayments: ReportUpcoming[];
  upcomingDebtPayments: ReportUpcoming[];
}

export interface ComparisonPoint {
  month: number;
  year: number;
  totalIncome: string;
  totalExpense: string;
  netBalance: string;
}

export interface ComparisonReport {
  points: ComparisonPoint[];
}
