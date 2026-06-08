import { useQuery } from '@tanstack/react-query';
import type { IncomeSource } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

export interface UpcomingDue {
  name: string;
  dueDate: string;
  amount: string;
}

export interface Dashboard {
  month: number;
  year: number;
  totalIncome: string;
  totalExpense: string;
  netBalance: string;
  incomeByNature: { personal: string; labor: string; business: string };
  incomeBySource: { source: IncomeSource; total: string }[];
  expenseByCategory: { categoryId: string; categoryName: string; total: string }[];
  accountsCapital: string;
  receivable: string;
  debtOutstanding: string;
  netWorth: string;
  monthlyDebtInstallment: string;
  pendingIncome: string;
  upcomingServicePayments: UpcomingDue[];
  upcomingSubscriptions: UpcomingDue[];
  upcomingDebtPayments: UpcomingDue[];
}

export function useDashboard(month: number, year: number) {
  return useQuery({
    queryKey: ['dashboard', month, year],
    queryFn: async () =>
      (await api.get<Dashboard>('/dashboard', { params: { month, year } })).data,
  });
}
