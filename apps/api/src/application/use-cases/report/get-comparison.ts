import type { DashboardRepository } from '../../../domain/dashboard/ports';
import type { ComparisonPoint, ComparisonReport } from '../../../domain/report/report';
import { Money } from '../../../domain/shared/money';
import { shiftMonth } from '../../../domain/shared/period';

const DEFAULT_WINDOW = 6;

// Comparación de tendencias entre periodos (FR-043): ingresos, gastos y balance neto
// de los últimos `window` meses terminando en (month, year).
export class GetComparison {
  constructor(private readonly dashboard: DashboardRepository) {}

  async execute(
    userId: string,
    month: number,
    year: number,
    window: number = DEFAULT_WINDOW,
  ): Promise<ComparisonReport> {
    const points: ComparisonPoint[] = [];
    for (let i = window - 1; i >= 0; i--) {
      const p = shiftMonth(month, year, -i);
      const data = await this.dashboard.getData(userId, p.month, p.year);
      const net = Money.of(data.totalIncome).subtract(Money.of(data.totalExpense));
      points.push({
        month: p.month,
        year: p.year,
        totalIncome: data.totalIncome,
        totalExpense: data.totalExpense,
        netBalance: net.toString(),
      });
    }
    return { points };
  }
}
