import { GenerateDueServicePayments } from '../../../src/application/use-cases/service/generate-due-service-payments.use-case';
import type { AuditEntry, AuditLogger } from '../../../src/domain/audit/ports';
import type {
  CreatePaymentData,
  CreateServiceData,
  ServiceRepository,
  UpdateServiceData,
} from '../../../src/domain/service/ports';
import type {
  HouseholdService,
  ServicePayment,
  UpcomingServicePayment,
} from '../../../src/domain/service/service';
import type { Clock } from '../../../src/domain/shared/clock';

const d = (s: string): Date => new Date(`${s}T00:00:00.000Z`);
const iso = (date: Date): string => date.toISOString().slice(0, 10);

class FakeServiceRepository implements ServiceRepository {
  services: HouseholdService[] = [];
  payments: ServicePayment[] = [];
  private seq = 0;

  createPayment(data: CreatePaymentData): Promise<ServicePayment> {
    const p: ServicePayment = {
      id: `pay-${++this.seq}`,
      serviceId: data.serviceId,
      amount: data.amount,
      currency: 'BOB',
      dueDate: data.dueDate,
      paidDate: null,
      status: 'PENDING',
      createdAt: new Date(0),
    };
    this.payments.push(p);
    return Promise.resolve(p);
  }
  existsPayment(serviceId: string, dueDate: Date): Promise<boolean> {
    return Promise.resolve(
      this.payments.some((p) => p.serviceId === serviceId && p.dueDate.getTime() === dueDate.getTime()),
    );
  }
  listDueRecurring(today: Date): Promise<HouseholdService[]> {
    return Promise.resolve(
      this.services.filter(
        (s) => s.recurring && s.nextDueDate !== null && s.nextDueDate.getTime() <= today.getTime(),
      ),
    );
  }
  updateService(id: string, _userId: string, data: UpdateServiceData): Promise<HouseholdService> {
    const s = this.services.find((x) => x.id === id)!;
    Object.assign(s, data);
    return Promise.resolve(s);
  }
  // No usados por la generación:
  listServices(): Promise<HouseholdService[]> {
    throw new Error('not used');
  }
  findService(): Promise<HouseholdService | null> {
    throw new Error('not used');
  }
  createService(_data: CreateServiceData): Promise<HouseholdService> {
    throw new Error('not used');
  }
  deleteService(): Promise<void> {
    throw new Error('not used');
  }
  listPayments(): Promise<ServicePayment[]> {
    throw new Error('not used');
  }
  findPayment(): Promise<ServicePayment | null> {
    throw new Error('not used');
  }
  updatePaymentAmount(): Promise<ServicePayment> {
    throw new Error('not used');
  }
  markPaid(): Promise<ServicePayment> {
    throw new Error('not used');
  }
  upcoming(): Promise<UpcomingServicePayment[]> {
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

const service = (over: Partial<HouseholdService> = {}): HouseholdService => ({
  id: 'svc-1',
  userId: 'user-1',
  name: 'Internet',
  recurring: true,
  frequency: 'MONTHLY',
  defaultAmount: '250.00',
  variableAmount: false,
  startDate: d('2026-01-05'),
  nextDueDate: d('2026-01-05'),
  createdAt: new Date(0),
  ...over,
});

describe('GenerateDueServicePayments', () => {
  let repo: FakeServiceRepository;
  let audit: FakeAuditLogger;

  const build = (today: string): GenerateDueServicePayments => {
    const clock: Clock = { today: () => d(today) };
    return new GenerateDueServicePayments(repo, audit, clock);
  };

  beforeEach(() => {
    repo = new FakeServiceRepository();
    audit = new FakeAuditLogger();
  });

  it('genera el pago PENDING con el monto estimado y avanza el cursor', async () => {
    repo.services.push(service());
    const result = await build('2026-01-05').run();

    expect(result.paymentsCreated).toBe(1);
    expect(repo.payments[0]!.status).toBe('PENDING');
    expect(repo.payments[0]!.amount).toBe('250.00');
    expect(iso(repo.services[0]!.nextDueDate!)).toBe('2026-02-05');
  });

  it('hace catch-up de meses perdidos sin duplicar', async () => {
    repo.services.push(service({ nextDueDate: d('2026-01-05') }));
    const result = await build('2026-03-15').run();

    expect(result.paymentsCreated).toBe(3);
    expect(repo.payments.map((p) => iso(p.dueDate))).toEqual([
      '2026-01-05',
      '2026-02-05',
      '2026-03-05',
    ]);

    const second = await build('2026-03-15').run();
    expect(second.paymentsCreated).toBe(0);
  });

  it('no genera para servicios no recurrentes', async () => {
    repo.services.push(service({ recurring: false }));
    const result = await build('2026-06-01').run();
    expect(result.servicesProcessed).toBe(0);
    expect(repo.payments).toHaveLength(0);
  });

  it('marca los pagos generados como automáticos en AuditLog', async () => {
    repo.services.push(service({ nextDueDate: d('2026-01-05') }));
    await build('2026-02-10').run();
    const created = audit.entries.filter((e) => e.entity === 'ServicePayment');
    expect(created).toHaveLength(2);
    expect(created[0]!.snapshot).toMatchObject({ auto: true });
  });
});
