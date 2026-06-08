import { ServiceUseCases } from '../../../src/application/use-cases/service/service.use-cases';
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

class InMemoryServiceRepository implements ServiceRepository {
  services: HouseholdService[] = [];
  payments: ServicePayment[] = [];
  private seq = 0;

  listServices(userId: string): Promise<HouseholdService[]> {
    return Promise.resolve(this.services.filter((s) => s.userId === userId));
  }
  findService(id: string, userId: string): Promise<HouseholdService | null> {
    return Promise.resolve(this.services.find((s) => s.id === id && s.userId === userId) ?? null);
  }
  createService(data: CreateServiceData): Promise<HouseholdService> {
    const s: HouseholdService = {
      id: `svc-${++this.seq}`,
      userId: data.userId,
      name: data.name,
      recurring: data.recurring,
      frequency: data.frequency,
      defaultAmount: data.defaultAmount,
      variableAmount: data.variableAmount,
      startDate: data.startDate,
      nextDueDate: data.nextDueDate,
      createdAt: new Date(),
    };
    this.services.push(s);
    return Promise.resolve(s);
  }
  updateService(id: string, userId: string, data: UpdateServiceData): Promise<HouseholdService> {
    const s = this.services.find((x) => x.id === id && x.userId === userId)!;
    Object.assign(s, data);
    return Promise.resolve(s);
  }
  deleteService(id: string, userId: string): Promise<void> {
    this.services = this.services.filter((s) => !(s.id === id && s.userId === userId));
    return Promise.resolve();
  }
  private owns(serviceId: string, userId: string): boolean {
    return this.services.some((s) => s.id === serviceId && s.userId === userId);
  }
  listPayments(serviceId: string): Promise<ServicePayment[]> {
    return Promise.resolve(this.payments.filter((p) => p.serviceId === serviceId));
  }
  findPayment(paymentId: string, userId: string): Promise<ServicePayment | null> {
    const p = this.payments.find((x) => x.id === paymentId);
    if (!p || !this.owns(p.serviceId, userId)) return Promise.resolve(null);
    return Promise.resolve(p);
  }
  createPayment(data: CreatePaymentData): Promise<ServicePayment> {
    const p: ServicePayment = {
      id: `pay-${++this.seq}`,
      serviceId: data.serviceId,
      amount: data.amount,
      currency: 'BOB',
      dueDate: data.dueDate,
      paidDate: null,
      status: 'PENDING',
      createdAt: new Date(),
    };
    this.payments.push(p);
    return Promise.resolve(p);
  }
  updatePaymentAmount(paymentId: string, _userId: string, amount: string): Promise<ServicePayment> {
    const p = this.payments.find((x) => x.id === paymentId)!;
    p.amount = amount;
    return Promise.resolve(p);
  }
  markPaid(paymentId: string, _userId: string, paidDate: Date): Promise<ServicePayment> {
    const p = this.payments.find((x) => x.id === paymentId)!;
    p.status = 'PAID';
    p.paidDate = paidDate;
    return Promise.resolve(p);
  }
  upcoming(userId: string): Promise<UpcomingServicePayment[]> {
    return Promise.resolve(
      this.payments
        .filter((p) => p.status === 'PENDING' && this.owns(p.serviceId, userId))
        .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
        .map((p) => ({ ...p, serviceName: this.services.find((s) => s.id === p.serviceId)!.name })),
    );
  }
  listDueRecurring(today: Date): Promise<HouseholdService[]> {
    return Promise.resolve(
      this.services.filter(
        (s) => s.recurring && s.nextDueDate !== null && s.nextDueDate.getTime() <= today.getTime(),
      ),
    );
  }
  existsPayment(serviceId: string, dueDate: Date): Promise<boolean> {
    return Promise.resolve(
      this.payments.some((p) => p.serviceId === serviceId && p.dueDate.getTime() === dueDate.getTime()),
    );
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

describe('ServiceUseCases', () => {
  let repo: InMemoryServiceRepository;
  let audit: FakeAuditLogger;
  let uc: ServiceUseCases;

  beforeEach(() => {
    repo = new InMemoryServiceRepository();
    audit = new FakeAuditLogger();
    uc = new ServiceUseCases(repo, audit);
  });

  it('registra un pago (PENDING) y audita la mutación (N1)', async () => {
    const svc = await uc.createService(USER, { name: 'Luz', recurring: false });
    const pay = await uc.registerPayment(USER, svc.id, {
      amount: '120.00',
      dueDate: new Date('2026-06-20T00:00:00.000Z'),
    });
    expect(pay.status).toBe('PENDING');
    expect(audit.entries).toHaveLength(1);
    expect(audit.entries[0]!.entity).toBe('ServicePayment');
  });

  it('lista próximos pagos PENDING ordenados por dueDate', async () => {
    const svc = await uc.createService(USER, { name: 'Agua', recurring: false });
    await uc.registerPayment(USER, svc.id, { amount: '50.00', dueDate: new Date('2026-07-10T00:00:00.000Z') });
    await uc.registerPayment(USER, svc.id, { amount: '60.00', dueDate: new Date('2026-06-15T00:00:00.000Z') });
    const upcoming = await uc.upcoming(USER);
    expect(upcoming).toHaveLength(2);
    expect(upcoming[0]!.amount).toBe('60.00');
    expect(upcoming[0]!.serviceName).toBe('Agua');
  });

  it('marca pagado: transición a PAID con paidDate y audita', async () => {
    const svc = await uc.createService(USER, { name: 'Internet', recurring: false });
    const pay = await uc.registerPayment(USER, svc.id, { amount: '200.00', dueDate: new Date('2026-06-20T00:00:00.000Z') });
    audit.entries = [];
    const paidDate = new Date('2026-06-03T00:00:00.000Z');
    const updated = await uc.markPaid(USER, pay.id, paidDate);
    expect(updated.status).toBe('PAID');
    expect(updated.paidDate).toEqual(paidDate);
    expect((await uc.upcoming(USER))).toHaveLength(0);
    expect(audit.entries).toHaveLength(1);
    expect(audit.entries[0]!.action).toBe('UPDATE');
  });

  it('rechaza marcar pagado dos veces (409)', async () => {
    const svc = await uc.createService(USER, { name: 'Gas', recurring: false });
    const pay = await uc.registerPayment(USER, svc.id, { amount: '80.00', dueDate: new Date('2026-06-20T00:00:00.000Z') });
    await uc.markPaid(USER, pay.id, new Date('2026-06-03T00:00:00.000Z'));
    await expect(uc.markPaid(USER, pay.id, new Date('2026-06-04T00:00:00.000Z'))).rejects.toThrow('ya está');
  });

  it('aísla: no marca pagado un pago de otro usuario', async () => {
    const svc = await uc.createService(USER, { name: 'Luz', recurring: false });
    const pay = await uc.registerPayment(USER, svc.id, { amount: '100.00', dueDate: new Date('2026-06-20T00:00:00.000Z') });
    await expect(uc.markPaid('otro', pay.id, new Date())).rejects.toThrow('no encontrad');
  });
});
