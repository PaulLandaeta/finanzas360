import {
  DaughterExpensesSummaryUseCase,
  shiftMonth,
} from '../../../src/application/use-cases/expense/daughter-summary';
import type { Expense } from '../../../src/domain/expense/expense';
import type {
  ExpenseFilter,
  ExpensePage,
  ExpenseRepository,
} from '../../../src/domain/expense/ports';
import { Money } from '../../../src/domain/shared/money';
import { belongsToPeriod } from '../../../src/domain/shared/period';

// Repo en memoria que sólo necesita implementar `list` con agregación por periodo/forDaughter.
class InMemoryExpenseRepository implements ExpenseRepository {
  expenses: Expense[] = [];

  list(userId: string, filter: ExpenseFilter): Promise<ExpensePage> {
    let rows = this.expenses.filter((e) => e.userId === userId);
    if (filter.forDaughter !== undefined) rows = rows.filter((e) => e.forDaughter === filter.forDaughter);
    if (filter.month && filter.year) {
      rows = rows.filter((e) => belongsToPeriod(e.date, filter.month!, filter.year!));
    }
    let total = Money.zero();
    const byCat = new Map<string, Money>();
    for (const e of rows) {
      total = total.add(Money.of(e.amount));
      byCat.set(e.categoryId, (byCat.get(e.categoryId) ?? Money.zero()).add(Money.of(e.amount)));
    }
    return Promise.resolve({
      data: rows.slice(0, filter.pageSize),
      page: filter.page,
      pageSize: filter.pageSize,
      total: rows.length,
      totalAmount: total.toString(),
      totalsByCategory: [...byCat.entries()].map(([categoryId, m]) => ({
        categoryId,
        categoryName: categoryId,
        total: m.toString(),
      })),
    });
  }
  findById(): Promise<Expense | null> {
    return Promise.resolve(null);
  }
  create(): Promise<Expense> {
    throw new Error('not used');
  }
  update(): Promise<Expense> {
    throw new Error('not used');
  }
  delete(): Promise<void> {
    return Promise.resolve();
  }
}

const USER = 'user-1';

function expense(over: Partial<Expense>): Expense {
  return {
    id: Math.random().toString(36).slice(2),
    userId: USER,
    categoryId: 'cat-general',
    amount: '0.00',
    currency: 'BOB',
    date: new Date('2026-06-10T00:00:00.000Z'),
    description: null,
    paymentMethod: 'CASH',
    type: 'FAMILY',
    businessId: null,
    storeId: null,
    accountId: null,
    forDaughter: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...over,
  };
}

describe('shiftMonth', () => {
  it('retrocede dentro del mismo año', () => {
    expect(shiftMonth(6, 2026, -2)).toEqual({ month: 4, year: 2026 });
  });
  it('cruza el límite de año hacia atrás', () => {
    expect(shiftMonth(1, 2026, -1)).toEqual({ month: 12, year: 2025 });
    expect(shiftMonth(2, 2026, -5)).toEqual({ month: 9, year: 2025 });
  });
});

describe('DaughterExpensesSummaryUseCase', () => {
  let repo: InMemoryExpenseRepository;
  let uc: DaughterExpensesSummaryUseCase;

  beforeEach(() => {
    repo = new InMemoryExpenseRepository();
    uc = new DaughterExpensesSummaryUseCase(repo);
  });

  it('totaliza sólo los gastos de la hija del mes y desglosa por categoría', async () => {
    repo.expenses.push(
      expense({ amount: '100.00', forDaughter: true, categoryId: 'escuela', date: new Date('2026-06-05T00:00:00.000Z') }),
      expense({ amount: '50.00', forDaughter: true, categoryId: 'ropa', date: new Date('2026-06-20T00:00:00.000Z') }),
      expense({ amount: '999.00', forDaughter: false, date: new Date('2026-06-10T00:00:00.000Z') }), // excluido
    );
    const summary = await uc.execute(USER, 6, 2026, 3);
    expect(summary.monthlyTotal).toBe('150.00');
    expect(summary.byCategory).toHaveLength(2);
  });

  it('construye la evolución de los últimos N meses terminando en el mes pedido', async () => {
    repo.expenses.push(
      expense({ amount: '30.00', forDaughter: true, date: new Date('2026-04-10T00:00:00.000Z') }),
      expense({ amount: '40.00', forDaughter: true, date: new Date('2026-06-10T00:00:00.000Z') }),
    );
    const summary = await uc.execute(USER, 6, 2026, 3);
    expect(summary.evolution).toHaveLength(3);
    expect(summary.evolution[0]).toEqual({ month: 4, year: 2026, total: '30.00' });
    expect(summary.evolution[1]).toEqual({ month: 5, year: 2026, total: '0.00' });
    expect(summary.evolution[2]).toEqual({ month: 6, year: 2026, total: '40.00' });
  });
});
