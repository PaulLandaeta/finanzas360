import { GenerateDueDebtInstallments } from '../../../src/application/use-cases/debt/generate-due-debt-installments.use-case';
import type { AuditEntry, AuditLogger } from '../../../src/domain/audit/ports';
import type { Debt, DebtPayment, UpcomingDebtPayment } from '../../../src/domain/debt/debt';
import type {
  CreateDebtData,
  CreateDebtPaymentData,
  DebtRepository,
  UpdateDebtData,
} from '../../../src/domain/debt/ports';
import type { Clock } from '../../../src/domain/shared/clock';

const d = (s: string): Date => new Date(`${s}T00:00:00.000Z`);
const iso = (date: Date): string => date.toISOString().slice(0, 10);

class FakeDebtRepository implements DebtRepository {
  debts: Debt[] = [];
  payments: DebtPayment[] = [];
  private seq = 0;

  createPayment(data: CreateDebtPaymentData): Promise<DebtPayment> {
    const p: DebtPayment = {
      id: `dp-${++this.seq}`,
      debtId: data.debtId,
      amount: data.amount,
      currency: 'BOB',
      dueDate: data.dueDate,
      paidDate: null,
      status: 'PENDING',
      note: null,
      createdAt: new Date(0),
    };
    this.payments.push(p);
    return Promise.resolve(p);
  }
  countPayments(debtId: string): Promise<number> {
    return Promise.resolve(this.payments.filter((p) => p.debtId === debtId).length);
  }
  existsPayment(debtId: string, dueDate: Date): Promise<boolean> {
    return Promise.resolve(
      this.payments.some((p) => p.debtId === debtId && p.dueDate.getTime() === dueDate.getTime()),
    );
  }
  listDue(today: Date): Promise<Debt[]> {
    return Promise.resolve(
      this.debts.filter((x) => x.status === 'ACTIVE' && x.nextDueDate.getTime() <= today.getTime()),
    );
  }
  update(id: string, _userId: string, data: UpdateDebtData): Promise<Debt> {
    const debt = this.debts.find((x) => x.id === id)!;
    Object.assign(debt, data);
    return Promise.resolve(debt);
  }
  // No usados por la generación:
  list(): Promise<Debt[]> {
    throw new Error('not used');
  }
  findById(): Promise<Debt | null> {
    throw new Error('not used');
  }
  create(_data: CreateDebtData): Promise<Debt> {
    throw new Error('not used');
  }
  delete(): Promise<void> {
    throw new Error('not used');
  }
  listPayments(): Promise<DebtPayment[]> {
    throw new Error('not used');
  }
  findPayment(): Promise<DebtPayment | null> {
    throw new Error('not used');
  }
  markPaid(): Promise<DebtPayment> {
    throw new Error('not used');
  }
  upcoming(): Promise<UpcomingDebtPayment[]> {
    throw new Error('not used');
  }
}

class FakeAuditLogger implements AuditLogger {
  entries: AuditEntry[] = [];
  record(e: AuditEntry): Promise<void> {
    this.entries.push(e);
    return Promise.resolve();
  }
}

const debt = (over: Partial<Debt> = {}): Debt => ({
  id: 'debt-1',
  userId: 'user-1',
  creditor: 'Banco',
  description: 'Hipoteca',
  principal: '180000.00',
  currency: 'BOB',
  interestRate: null,
  installmentAmount: '3200.00',
  installments: 240,
  frequency: 'MONTHLY',
  startDate: d('2026-01-10'),
  nextDueDate: d('2026-01-10'),
  status: 'ACTIVE',
  createdAt: new Date(0),
  updatedAt: new Date(0),
  ...over,
});

describe('GenerateDueDebtInstallments', () => {
  let repo: FakeDebtRepository;
  let audit: FakeAuditLogger;

  const build = (today: string): GenerateDueDebtInstallments => {
    const clock: Clock = { today: () => d(today) };
    return new GenerateDueDebtInstallments(repo, audit, clock);
  };

  beforeEach(() => {
    repo = new FakeDebtRepository();
    audit = new FakeAuditLogger();
  });

  it('genera la cuota PENDING del periodo y avanza el cursor', async () => {
    repo.debts.push(debt());
    const result = await build('2026-01-10').run();
    expect(result.installmentsCreated).toBe(1);
    expect(repo.payments[0]!.amount).toBe('3200.00');
    expect(repo.payments[0]!.status).toBe('PENDING');
    expect(iso(repo.debts[0]!.nextDueDate)).toBe('2026-02-10');
  });

  it('hace catch-up de cuotas perdidas', async () => {
    repo.debts.push(debt({ nextDueDate: d('2026-01-10') }));
    const result = await build('2026-03-15').run();
    expect(result.installmentsCreated).toBe(3);
  });

  it('nunca genera más cuotas que el nº pactado', async () => {
    repo.debts.push(debt({ installments: 2, nextDueDate: d('2026-01-10') }));
    const result = await build('2026-12-31').run();
    expect(result.installmentsCreated).toBe(2);
    expect(repo.payments).toHaveLength(2);
  });

  it('es idempotente: segunda corrida no duplica', async () => {
    repo.debts.push(debt({ nextDueDate: d('2026-01-10') }));
    await build('2026-02-15').run();
    const second = await build('2026-02-15').run();
    expect(second.installmentsCreated).toBe(0);
  });

  it('no genera para deudas PAUSED/CANCELLED/PAID', async () => {
    repo.debts.push(debt({ id: 'a', status: 'PAUSED' }));
    repo.debts.push(debt({ id: 'b', status: 'PAID' }));
    repo.debts.push(debt({ id: 'c', status: 'CANCELLED' }));
    const result = await build('2026-06-01').run();
    expect(result.debtsProcessed).toBe(0);
  });

  it('marca las cuotas generadas como automáticas en AuditLog', async () => {
    repo.debts.push(debt({ nextDueDate: d('2026-01-10') }));
    await build('2026-02-15').run();
    const created = audit.entries.filter((e) => e.entity === 'DebtPayment');
    expect(created).toHaveLength(2);
    expect(created[0]!.snapshot).toMatchObject({ auto: true });
  });
});
