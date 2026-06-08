import { useMutation, useQuery } from '@tanstack/react-query';
import type { IncomeSource } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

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

export type ExportFormat = 'pdf' | 'xlsx';

export function useMonthlyReport(month: number, year: number) {
  return useQuery({
    queryKey: ['reports', 'monthly', month, year],
    queryFn: async () =>
      (await api.get<MonthlyReport>('/reports/monthly', { params: { month, year } })).data,
  });
}

export function useComparison(month: number, year: number, months = 6) {
  return useQuery({
    queryKey: ['reports', 'comparison', month, year, months],
    queryFn: async () =>
      (await api.get<ComparisonReport>('/reports/comparison', { params: { month, year, months } })).data,
  });
}

// Descarga el reporte exportado (PDF/Excel) como blob y dispara la descarga en el navegador.
export function useExportReport() {
  return useMutation({
    mutationFn: async ({ month, year, format }: { month: number; year: number; format: ExportFormat }) => {
      const res = await api.get('/reports/export', {
        params: { month, year, format },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(res.data as Blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `reporte-${year}-${String(month).padStart(2, '0')}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    },
  });
}
