import type { CategoryTotal, ExpenseRepository } from '../../../domain/expense/ports';
import { shiftMonth } from '../../../domain/shared/period';

export { shiftMonth };

export interface MonthlyPoint {
  month: number;
  year: number;
  total: string;
}

export interface DaughterExpensesSummary {
  month: number;
  year: number;
  monthlyTotal: string;
  byCategory: CategoryTotal[];
  evolution: MonthlyPoint[];
}

const DEFAULT_WINDOW = 6;

// Resumen de gastos de la hija (FR-040/041): total mensual, desglose por categoría y evolución
// de los últimos `window` meses. Reutiliza el filtro forDaughter del repositorio de gastos.
export class DaughterExpensesSummaryUseCase {
  constructor(private readonly repo: ExpenseRepository) {}

  async execute(
    userId: string,
    month: number,
    year: number,
    window: number = DEFAULT_WINDOW,
  ): Promise<DaughterExpensesSummary> {
    const current = await this.repo.list(userId, {
      forDaughter: true,
      month,
      year,
      page: 1,
      pageSize: 1,
    });

    const evolution: MonthlyPoint[] = [];
    for (let i = window - 1; i >= 0; i--) {
      const point = shiftMonth(month, year, -i);
      const page = await this.repo.list(userId, {
        forDaughter: true,
        month: point.month,
        year: point.year,
        page: 1,
        pageSize: 1,
      });
      evolution.push({ month: point.month, year: point.year, total: page.totalAmount });
    }

    return {
      month,
      year,
      monthlyTotal: current.totalAmount,
      byCategory: current.totalsByCategory,
      evolution,
    };
  }
}
