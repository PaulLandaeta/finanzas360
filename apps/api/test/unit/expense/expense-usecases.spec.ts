import { ExpenseType, PaymentMethod } from '@finanzas360/shared';
import { ExpenseUseCases } from '../../../src/application/use-cases/expense/expense.use-cases';
import type { AuditEntry, AuditLogger } from '../../../src/domain/audit/ports';
import type { Expense } from '../../../src/domain/expense/expense';
import type {
  CategoryTotal,
  CreateExpenseData,
  ExpenseFilter,
  ExpensePage,
  ExpenseRepository,
  UpdateExpenseData,
} from '../../../src/domain/expense/ports';
import { belongsToPeriod } from '../../../src/domain/shared/period';

class InMemoryExpenseRepository implements ExpenseRepository {
  private items: Expense[] = [];
  private seq = 0;

  list(userId: string, filter: ExpenseFilter): Promise<ExpensePage> {
    const filtered = this.items.filter(
      (e) =>
        e.userId === userId &&
        (!filter.categoryId || e.categoryId === filter.categoryId) &&
        (!filter.type || e.type === filter.type) &&
        (filter.forDaughter === undefined || e.forDaughter === filter.forDaughter) &&
        (!filter.month || !filter.year || belongsToPeriod(e.date, filter.month, filter.year)),
    );
    const byCategory = new Map<string, number>();
    for (const e of filtered) {
      byCategory.set(e.categoryId, (byCategory.get(e.categoryId) ?? 0) + Number(e.amount));
    }
    const totalsByCategory: CategoryTotal[] = [...byCategory.entries()].map(([categoryId, total]) => ({
      categoryId,
      categoryName: categoryId,
      total: total.toFixed(2),
    }));
    return Promise.resolve({
      data: filtered,
      page: filter.page,
      pageSize: filter.pageSize,
      total: filtered.length,
      totalAmount: filtered.reduce((a, e) => a + Number(e.amount), 0).toFixed(2),
      totalsByCategory,
    });
  }

  findById(id: string, userId: string): Promise<Expense | null> {
    return Promise.resolve(this.items.find((e) => e.id === id && e.userId === userId) ?? null);
  }

  create(data: CreateExpenseData): Promise<Expense> {
    const expense: Expense = {
      id: `exp-${++this.seq}`,
      currency: 'BOB',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data,
    };
    this.items.push(expense);
    return Promise.resolve(expense);
  }

  update(id: string, userId: string, data: UpdateExpenseData): Promise<Expense> {
    const item = this.items.find((e) => e.id === id && e.userId === userId);
    if (!item) throw new Error('not found');
    Object.assign(item, data);
    return Promise.resolve(item);
  }

  delete(id: string, userId: string): Promise<void> {
    this.items = this.items.filter((e) => !(e.id === id && e.userId === userId));
    return Promise.resolve();
  }
}

class FakeAuditLogger implements AuditLogger {
  entries: AuditEntry[] = [];
  record(entry: AuditEntry): Promise<void> {
    this.entries.push(entry);
    return Promise.resolve();
  }
}

const USER = 'user-1';
const base = (over: Partial<Omit<CreateExpenseData, 'userId'>> = {}) => ({
  categoryId: 'cat-food',
  amount: '100.00',
  date: new Date('2026-06-10T00:00:00Z'),
  description: null,
  paymentMethod: PaymentMethod.CASH,
  type: ExpenseType.PERSONAL,
  businessId: null,
  storeId: null,
  accountId: null,
  forDaughter: false,
  ...over,
});

describe('ExpenseUseCases', () => {
  let uc: ExpenseUseCases;
  let audit: FakeAuditLogger;

  beforeEach(() => {
    audit = new FakeAuditLogger();
    uc = new ExpenseUseCases(new InMemoryExpenseRepository(), audit);
  });

  it('crea un gasto y audita', async () => {
    const e = await uc.create(USER, base());
    expect(e.id).toBeDefined();
    expect(audit.entries[0]).toEqual(
      expect.objectContaining({ action: 'CREATE', entity: 'Expense' }),
    );
  });

  it('rechaza monto no positivo', async () => {
    await expect(uc.create(USER, base({ amount: '0.00' }))).rejects.toThrow(
      'El monto debe ser mayor que 0',
    );
  });

  it('calcula totales por categoría', async () => {
    await uc.create(USER, base({ categoryId: 'cat-food', amount: '100.00' }));
    await uc.create(USER, base({ categoryId: 'cat-food', amount: '50.50' }));
    await uc.create(USER, base({ categoryId: 'cat-fun', amount: '30.00' }));

    const result = await uc.list(USER, { month: 6, year: 2026, page: 1, pageSize: 20 });
    const food = result.totalsByCategory.find((c) => c.categoryId === 'cat-food');
    expect(food?.total).toBe('150.50');
    expect(result.totalAmount).toBe('180.50');
  });

  it('filtra gastos de la hija', async () => {
    await uc.create(USER, base({ forDaughter: true, amount: '40.00' }));
    await uc.create(USER, base({ forDaughter: false, amount: '60.00' }));
    const daughter = await uc.list(USER, { forDaughter: true, page: 1, pageSize: 20 });
    expect(daughter.totalAmount).toBe('40.00');
  });

  it('recalcula al eliminar', async () => {
    const e = await uc.create(USER, base({ amount: '100.00' }));
    await uc.create(USER, base({ amount: '25.00' }));
    await uc.remove(USER, e.id);
    const result = await uc.list(USER, { page: 1, pageSize: 20 });
    expect(result.totalAmount).toBe('25.00');
  });
});
