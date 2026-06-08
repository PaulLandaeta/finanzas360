import { GenerateDueRecurringIncomes } from '../../../src/application/use-cases/recurring-income/generate-due-recurring-incomes.use-case';
import type { AuditEntry, AuditLogger } from '../../../src/domain/audit/ports';
import type { Income } from '../../../src/domain/income/income';
import type {
  CreateIncomeData,
  IncomeFilter,
  IncomePage,
  IncomeRepository,
  UpdateIncomeData,
} from '../../../src/domain/income/ports';
import type { RecurringIncome } from '../../../src/domain/recurring-income/recurring-income';
import type {
  CreateRecurringIncomeData,
  RecurringIncomeRepository,
  UpdateRecurringIncomeData,
} from '../../../src/domain/recurring-income/ports';
import type { Clock } from '../../../src/domain/shared/clock';

const d = (s: string): Date => new Date(`${s}T00:00:00.000Z`);
const iso = (date: Date): string => date.toISOString().slice(0, 10);

// Doble in-memory de IncomeRepository: solo create/existsForRecurring se usan en la generación.
class FakeIncomeRepository implements IncomeRepository {
  incomes: Income[] = [];
  private seq = 0;

  create(data: CreateIncomeData): Promise<Income> {
    const income: Income = {
      ...data,
      id: `inc-${++this.seq}`,
      recurringIncomeId: data.recurringIncomeId ?? null,
      createdAt: new Date(0),
      updatedAt: new Date(0),
    };
    this.incomes.push(income);
    return Promise.resolve(income);
  }

  existsForRecurring(recurringIncomeId: string, date: Date): Promise<boolean> {
    return Promise.resolve(
      this.incomes.some(
        (i) => i.recurringIncomeId === recurringIncomeId && i.date.getTime() === date.getTime(),
      ),
    );
  }

  list(_userId: string, _filter: IncomeFilter): Promise<IncomePage> {
    throw new Error('not used');
  }
  findById(): Promise<Income | null> {
    throw new Error('not used');
  }
  update(_id: string, _userId: string, _data: UpdateIncomeData): Promise<Income> {
    throw new Error('not used');
  }
  delete(): Promise<void> {
    throw new Error('not used');
  }
}

class FakeRecurringIncomeRepository implements RecurringIncomeRepository {
  templates: RecurringIncome[] = [];
  failOnUpdateFor: string | null = null;

  listDue(today: Date): Promise<RecurringIncome[]> {
    return Promise.resolve(
      this.templates.filter(
        (t) => t.status === 'ACTIVE' && t.nextRunDate.getTime() <= today.getTime(),
      ),
    );
  }
  update(id: string, _userId: string, data: UpdateRecurringIncomeData): Promise<RecurringIncome> {
    if (this.failOnUpdateFor === id) throw new Error('boom');
    const t = this.templates.find((x) => x.id === id)!;
    Object.assign(t, data);
    return Promise.resolve(t);
  }
  list(): Promise<RecurringIncome[]> {
    return Promise.resolve(this.templates);
  }
  findById(id: string): Promise<RecurringIncome | null> {
    return Promise.resolve(this.templates.find((t) => t.id === id) ?? null);
  }
  create(_data: CreateRecurringIncomeData): Promise<RecurringIncome> {
    throw new Error('not used');
  }
  delete(): Promise<void> {
    throw new Error('not used');
  }
}

class FakeAuditLogger implements AuditLogger {
  entries: AuditEntry[] = [];
  record(entry: AuditEntry): Promise<void> {
    this.entries.push(entry);
    return Promise.resolve();
  }
}

const template = (over: Partial<RecurringIncome> = {}): RecurringIncome => ({
  id: 'tpl-1',
  userId: 'user-1',
  source: 'BUSINESS',
  categoryId: null,
  amount: '5000.00',
  currency: 'BOB',
  description: 'Sueldo',
  paymentMethod: 'BANK_TRANSFER',
  businessId: null,
  accountId: null,
  frequency: 'MONTHLY',
  startDate: d('2026-01-10'),
  endDate: null,
  nextRunDate: d('2026-01-10'),
  lastGeneratedDate: null,
  status: 'ACTIVE',
  createdAt: new Date(0),
  updatedAt: new Date(0),
  ...over,
});

describe('GenerateDueRecurringIncomes', () => {
  let repo: FakeRecurringIncomeRepository;
  let incomes: FakeIncomeRepository;
  let audit: FakeAuditLogger;

  const build = (today: string): GenerateDueRecurringIncomes => {
    const clock: Clock = { today: () => d(today) };
    return new GenerateDueRecurringIncomes(repo, incomes, audit, clock);
  };

  beforeEach(() => {
    repo = new FakeRecurringIncomeRepository();
    incomes = new FakeIncomeRepository();
    audit = new FakeAuditLogger();
  });

  it('genera un único ingreso PENDING cuando solo un periodo venció', async () => {
    repo.templates.push(template({ nextRunDate: d('2026-01-10') }));
    const result = await build('2026-01-10').run();

    expect(result.incomesCreated).toBe(1);
    expect(incomes.incomes).toHaveLength(1);
    expect(incomes.incomes[0]!.status).toBe('PENDING');
    expect(incomes.incomes[0]!.recurringIncomeId).toBe('tpl-1');
    expect(iso(incomes.incomes[0]!.date)).toBe('2026-01-10');
    // El cursor avanza al siguiente periodo.
    expect(iso(repo.templates[0]!.nextRunDate)).toBe('2026-02-10');
    expect(iso(repo.templates[0]!.lastGeneratedDate!)).toBe('2026-01-10');
  });

  it('recupera (catch-up) todos los periodos perdidos hasta hoy', async () => {
    repo.templates.push(template({ nextRunDate: d('2026-01-10') }));
    const result = await build('2026-03-15').run();

    // Ene 10, Feb 10, Mar 10 → 3 ingresos; Abr 10 queda como próximo.
    expect(result.incomesCreated).toBe(3);
    expect(incomes.incomes.map((i) => iso(i.date))).toEqual([
      '2026-01-10',
      '2026-02-10',
      '2026-03-10',
    ]);
    expect(iso(repo.templates[0]!.nextRunDate)).toBe('2026-04-10');
  });

  it('es idempotente: una segunda corrida el mismo día no duplica', async () => {
    repo.templates.push(template({ nextRunDate: d('2026-01-10') }));
    await build('2026-02-15').run();
    const countAfterFirst = incomes.incomes.length;
    const second = await build('2026-02-15').run();

    expect(second.incomesCreated).toBe(0);
    expect(incomes.incomes).toHaveLength(countAfterFirst);
  });

  it('no genera para plantillas PAUSED o CANCELLED', async () => {
    repo.templates.push(template({ id: 'p', status: 'PAUSED', nextRunDate: d('2026-01-10') }));
    repo.templates.push(template({ id: 'c', status: 'CANCELLED', nextRunDate: d('2026-01-10') }));
    const result = await build('2026-06-01').run();

    expect(result.templatesProcessed).toBe(0);
    expect(incomes.incomes).toHaveLength(0);
  });

  it('respeta la fecha de fin (no genera más allá de endDate)', async () => {
    repo.templates.push(
      template({ nextRunDate: d('2026-01-10'), endDate: d('2026-02-15') }),
    );
    const result = await build('2026-12-31').run();

    // Solo Ene 10 y Feb 10 caen dentro de endDate.
    expect(result.incomesCreated).toBe(2);
    expect(incomes.incomes.map((i) => iso(i.date))).toEqual(['2026-01-10', '2026-02-10']);
  });

  it('registra AuditLog CREATE por cada ingreso generado', async () => {
    repo.templates.push(template({ nextRunDate: d('2026-01-10') }));
    await build('2026-02-15').run();

    const created = audit.entries.filter((e) => e.entity === 'Income' && e.action === 'CREATE');
    expect(created).toHaveLength(2);
    expect(created[0]!.snapshot).toMatchObject({ auto: true, recurringIncomeId: 'tpl-1' });
  });

  it('aísla fallos: una plantilla que falla no impide procesar las demás', async () => {
    repo.templates.push(template({ id: 'tpl-1', userId: 'u1', nextRunDate: d('2026-01-10') }));
    repo.templates.push(template({ id: 'tpl-2', userId: 'u2', nextRunDate: d('2026-01-10') }));
    repo.failOnUpdateFor = 'tpl-1';

    const result = await build('2026-01-10').run();
    expect(result.failures).toBe(1);
    // La segunda plantilla sí generó su ingreso.
    expect(incomes.incomes.some((i) => i.userId === 'u2')).toBe(true);
  });
});
