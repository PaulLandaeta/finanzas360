import { SubscriptionUseCases } from '../../../src/application/use-cases/subscription/subscription.use-cases';
import type { AuditEntry, AuditLogger } from '../../../src/domain/audit/ports';
import type {
  CreateSubscriptionData,
  SubscriptionRepository,
  UpdateSubscriptionData,
} from '../../../src/domain/subscription/ports';
import type { Subscription } from '../../../src/domain/subscription/subscription';
import { monthlyCost } from '../../../src/domain/subscription/subscription-math';

class InMemorySubscriptionRepository implements SubscriptionRepository {
  subs: Subscription[] = [];
  private seq = 0;

  list(userId: string): Promise<Subscription[]> {
    return Promise.resolve(this.subs.filter((s) => s.userId === userId));
  }
  findById(id: string, userId: string): Promise<Subscription | null> {
    return Promise.resolve(this.subs.find((s) => s.id === id && s.userId === userId) ?? null);
  }
  create(data: CreateSubscriptionData): Promise<Subscription> {
    const s: Subscription = { id: `sub-${++this.seq}`, currency: 'BOB', createdAt: new Date(), ...data };
    this.subs.push(s);
    return Promise.resolve(s);
  }
  update(id: string, userId: string, data: UpdateSubscriptionData): Promise<Subscription> {
    const s = this.subs.find((x) => x.id === id && x.userId === userId)!;
    Object.assign(s, data);
    return Promise.resolve(s);
  }
  delete(id: string, userId: string): Promise<void> {
    this.subs = this.subs.filter((s) => !(s.id === id && s.userId === userId));
    return Promise.resolve();
  }
}

class FakeAuditLogger implements AuditLogger {
  entries: AuditEntry[] = [];
  record(e: AuditEntry): Promise<void> {
    this.entries.push(e);
    return Promise.resolve();
  }
}

const USER = 'user-1';

describe('subscription-math (prorrateo mensual)', () => {
  it('MONTHLY devuelve el monto tal cual', () => {
    expect(monthlyCost('50.00', 'MONTHLY').toString()).toBe('50.00');
  });
  it('ANNUAL divide entre 12 (redondeo half-up)', () => {
    expect(monthlyCost('120.00', 'ANNUAL').toString()).toBe('10.00');
    expect(monthlyCost('100.00', 'ANNUAL').toString()).toBe('8.33');
  });
  it('WEEKLY prorratea 52 semanas a 12 meses', () => {
    // 10 * 52 / 12 = 43.333... → 43.33
    expect(monthlyCost('10.00', 'WEEKLY').toString()).toBe('43.33');
  });
});

describe('SubscriptionUseCases', () => {
  let repo: InMemorySubscriptionRepository;
  let audit: FakeAuditLogger;
  let uc: SubscriptionUseCases;

  beforeEach(() => {
    repo = new InMemorySubscriptionRepository();
    audit = new FakeAuditLogger();
    uc = new SubscriptionUseCases(repo, audit);
  });

  function add(over: Partial<Omit<CreateSubscriptionData, 'userId'>> = {}) {
    return uc.create(USER, {
      name: 'Netflix',
      category: null,
      amount: '50.00',
      frequency: 'MONTHLY',
      nextPaymentDate: new Date('2026-06-15T00:00:00.000Z'),
      paymentMethod: 'CARD',
      status: 'ACTIVE',
      ...over,
    });
  }

  it('crea suscripción y audita la mutación (N1)', async () => {
    await add();
    expect(audit.entries).toHaveLength(1);
    expect(audit.entries[0]!.entity).toBe('Subscription');
    expect(audit.entries[0]!.action).toBe('CREATE');
  });

  it('suma el gasto mensual solo de las ACTIVAS, prorrateando', async () => {
    await add({ name: 'A', amount: '50.00', frequency: 'MONTHLY' }); // 50
    await add({ name: 'B', amount: '120.00', frequency: 'ANNUAL' }); // 10
    await add({ name: 'C', amount: '30.00', frequency: 'MONTHLY', status: 'PAUSED' }); // excluida
    const summary = await uc.summary(USER);
    expect(summary.monthlyTotal).toBe('60.00');
    expect(summary.activeCount).toBe(2);
  });

  it('cancelar y pausar cambian el estado y auditan', async () => {
    const s = await add();
    audit.entries = [];
    await uc.pause(USER, s.id);
    expect((await repo.findById(s.id, USER))!.status).toBe('PAUSED');
    await uc.cancel(USER, s.id);
    expect((await repo.findById(s.id, USER))!.status).toBe('CANCELLED');
    expect(audit.entries).toHaveLength(2);
  });

  it('ordena próximos pagos por fecha ascendente', async () => {
    await add({ name: 'Tarde', nextPaymentDate: new Date('2026-07-20T00:00:00.000Z') });
    await add({ name: 'Pronto', nextPaymentDate: new Date('2026-06-05T00:00:00.000Z') });
    const summary = await uc.summary(USER);
    expect(summary.upcoming[0]!.name).toBe('Pronto');
  });

  it('aísla: no opera sobre suscripción de otro usuario', async () => {
    const s = await add();
    await expect(uc.cancel('otro', s.id)).rejects.toThrow('no encontrad');
  });
});
