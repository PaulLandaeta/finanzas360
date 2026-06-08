import { IncomeSource, IncomeStatus, PaymentMethod } from '@finanzas360/shared';
import { IncomeUseCases } from '../../../src/application/use-cases/income/income.use-cases';
import type { AuditEntry, AuditLogger } from '../../../src/domain/audit/ports';
import type { Income } from '../../../src/domain/income/income';
import type {
  CreateIncomeData,
  IncomeFilter,
  IncomePage,
  IncomeRepository,
  UpdateIncomeData,
} from '../../../src/domain/income/ports';
import type { Settings, SettingsRepository } from '../../../src/domain/settings/ports';
import { belongsToPeriod } from '../../../src/domain/shared/period';

// Fake repository in-memory que simula filtros y totales por moneda (FR-007/FR-008).
class InMemoryIncomeRepository implements IncomeRepository {
  private items: Income[] = [];
  private seq = 0;

  list(userId: string, filter: IncomeFilter): Promise<IncomePage> {
    const filtered = this.items.filter(
      (i) =>
        i.userId === userId &&
        (!filter.source || i.source === filter.source) &&
        (!filter.categoryId || i.categoryId === filter.categoryId) &&
        (!filter.status || i.status === filter.status) &&
        (!filter.month || !filter.year || belongsToPeriod(i.date, filter.month, filter.year)),
    );
    const byCurrency = new Map<string, number>();
    for (const i of filtered) {
      byCurrency.set(i.currency, (byCurrency.get(i.currency) ?? 0) + Number(i.amount));
    }
    const start = (filter.page - 1) * filter.pageSize;
    return Promise.resolve({
      data: filtered.slice(start, start + filter.pageSize),
      page: filter.page,
      pageSize: filter.pageSize,
      total: filtered.length,
      totalsByCurrency: [...byCurrency.entries()].map(([currency, t]) => ({
        currency,
        total: t.toFixed(2),
      })),
    });
  }

  findById(id: string, userId: string): Promise<Income | null> {
    return Promise.resolve(this.items.find((i) => i.id === id && i.userId === userId) ?? null);
  }

  create(data: CreateIncomeData): Promise<Income> {
    const income: Income = {
      id: `inc-${++this.seq}`,
      recurringIncomeId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data,
    };
    this.items.push(income);
    return Promise.resolve(income);
  }

  update(id: string, userId: string, data: UpdateIncomeData): Promise<Income> {
    const item = this.items.find((i) => i.id === id && i.userId === userId);
    if (!item) throw new Error('not found');
    Object.assign(item, data, { updatedAt: new Date() });
    return Promise.resolve(item);
  }

  delete(id: string, userId: string): Promise<void> {
    this.items = this.items.filter((i) => !(i.id === id && i.userId === userId));
    return Promise.resolve();
  }

  existsForRecurring(recurringIncomeId: string, date: Date): Promise<boolean> {
    return Promise.resolve(
      this.items.some(
        (i) => i.recurringIncomeId === recurringIncomeId && i.date.getTime() === date.getTime(),
      ),
    );
  }
}

class FakeAuditLogger implements AuditLogger {
  entries: AuditEntry[] = [];
  record(entry: AuditEntry): Promise<void> {
    this.entries.push(entry);
    return Promise.resolve();
  }
}

class FakeSettingsRepository implements SettingsRepository {
  usdRate = '6.96';
  get(): Promise<Settings> {
    return Promise.resolve({ usdRate: this.usdRate, currency: 'BOB' });
  }
  updateUsdRate(_userId: string, usdRate: string): Promise<Settings> {
    this.usdRate = usdRate;
    return Promise.resolve({ usdRate, currency: 'BOB' });
  }
}

const USER = 'user-1';
const baseInput = (over: Partial<Omit<CreateIncomeData, 'userId'>> = {}) => ({
  source: IncomeSource.FREELANCE,
  categoryId: null,
  amount: '1000.00',
  currency: 'BOB',
  date: new Date('2026-06-10T00:00:00Z'),
  description: null,
  paymentMethod: PaymentMethod.CASH,
  status: IncomeStatus.PENDING,
  businessId: null,
  accountId: null,
  ...over,
});

describe('IncomeUseCases', () => {
  let repo: InMemoryIncomeRepository;
  let audit: FakeAuditLogger;
  let settings: FakeSettingsRepository;
  let uc: IncomeUseCases;

  beforeEach(() => {
    repo = new InMemoryIncomeRepository();
    audit = new FakeAuditLogger();
    settings = new FakeSettingsRepository();
    uc = new IncomeUseCases(repo, audit, settings);
  });

  it('crea un ingreso y registra auditoría', async () => {
    const income = await uc.create(USER, baseInput());
    expect(income.id).toBeDefined();
    expect(audit.entries).toEqual([
      expect.objectContaining({ action: 'CREATE', entity: 'Income', userId: USER }),
    ]);
  });

  it('rechaza montos no positivos', async () => {
    await expect(uc.create(USER, baseInput({ amount: '0' }))).rejects.toThrow(
      'El monto debe ser mayor que 0',
    );
  });

  it('calcula el total del periodo y respeta filtros', async () => {
    await uc.create(USER, baseInput({ amount: '1000.00', date: new Date('2026-06-01Z') }));
    await uc.create(USER, baseInput({ amount: '500.50', date: new Date('2026-06-20Z') }));
    await uc.create(USER, baseInput({ amount: '999.00', date: new Date('2026-07-01Z') }));

    const june = await uc.list(USER, { month: 6, year: 2026, page: 1, pageSize: 20 });
    expect(june.total).toBe(2);
    expect(june.totalAmountBob).toBe('1500.50');

    const july = await uc.list(USER, { month: 7, year: 2026, page: 1, pageSize: 20 });
    expect(july.totalAmountBob).toBe('999.00');
  });

  it('filtra por estado', async () => {
    await uc.create(USER, baseInput({ status: IncomeStatus.RECEIVED, amount: '100.00' }));
    await uc.create(USER, baseInput({ status: IncomeStatus.PENDING, amount: '200.00' }));
    const received = await uc.list(USER, {
      status: IncomeStatus.RECEIVED,
      page: 1,
      pageSize: 20,
    });
    expect(received.totalAmountBob).toBe('100.00');
  });

  it('convierte ingresos en USD a BOB al tipo de cambio actual', async () => {
    settings.usdRate = '7.00';
    await uc.create(USER, baseInput({ amount: '100.00', currency: 'BOB', date: new Date('2026-06-05Z') }));
    await uc.create(USER, baseInput({ amount: '50.00', currency: 'USD', date: new Date('2026-06-06Z') }));
    const june = await uc.list(USER, { month: 6, year: 2026, page: 1, pageSize: 20 });
    // 100 BOB + (50 USD * 7.00) = 100 + 350 = 450.00
    expect(june.totalAmountBob).toBe('450.00');
    expect(june.usdRate).toBe('7.00');
    expect(june.totalsByCurrency).toEqual(
      expect.arrayContaining([
        { currency: 'BOB', total: '100.00' },
        { currency: 'USD', total: '50.00' },
      ]),
    );
  });

  it('rechaza monedas no soportadas', async () => {
    await expect(uc.create(USER, baseInput({ currency: 'EUR' }))).rejects.toThrow('Moneda no soportada');
  });

  it('marca un ingreso como recibido', async () => {
    const created = await uc.create(USER, baseInput({ status: IncomeStatus.PENDING }));
    const updated = await uc.markReceived(USER, created.id);
    expect(updated.status).toBe(IncomeStatus.RECEIVED);
  });

  it('aísla por usuario: no encuentra ingresos de otro usuario', async () => {
    const created = await uc.create(USER, baseInput());
    await expect(uc.getById('other-user', created.id)).rejects.toThrow('Ingreso no encontrado');
  });
});
