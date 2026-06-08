import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import type { GenerateDueDebtInstallments } from '../../src/application/use-cases/debt/generate-due-debt-installments.use-case';
import { CLOCK } from '../../src/domain/shared/clock';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { GENERATE_DUE_DEBT_INSTALLMENTS } from '../../src/infrastructure/scheduler/debt-installment.scheduler';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Debt User A', email: 'e2e-debt-a@finanzas360.test', password: 'password-A1' };
const B = { name: 'Debt User B', email: 'e2e-debt-b@finanzas360.test', password: 'password-B1' };
const TODAY = new Date('2026-03-15T00:00:00.000Z');

describe('Debts (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let tokenA: string;
  let tokenB: string;
  let debtId: string;

  const authA = () => ({ Authorization: `Bearer ${tokenA}` });
  const authB = () => ({ Authorization: `Bearer ${tokenB}` });
  const server = () => app.getHttpServer();
  const generate = (): Promise<unknown> =>
    app.get<GenerateDueDebtInstallments>(GENERATE_DUE_DEBT_INSTALLMENTS).run();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CLOCK)
      .useValue({ today: () => TODAY })
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.deleteMany({ where: { email: { in: [A.email, B.email] } } });
    tokenA = (await request(server()).post('/api/v1/auth/register').send(A)).body.token;
    tokenB = (await request(server()).post('/api/v1/auth/register').send(B)).body.token;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [A.email, B.email] } } });
    await app.close();
  });

  it('crea una deuda con saldo inicial = cuota × nº cuotas (FR-057)', async () => {
    const res = await request(server())
      .post('/api/v1/debts')
      .set(authA())
      .send({
        creditor: 'Banco Sol',
        description: 'Hipoteca casa',
        principal: '180000.00',
        installmentAmount: '3200.00',
        installments: 3,
        startDate: '2026-01-10',
      })
      .expect(201);
    debtId = res.body.id;
    expect(res.body.status).toBe('ACTIVE');
    expect(res.body.outstanding).toBe('9600.00'); // 3200 × 3
    expect(res.body.paidInstallments).toBe(0);
    expect(res.body.nextDueDate).toBe('2026-01-10');
  });

  it('autogenera las cuotas vencidas como PENDING, acotadas al nº de cuotas (FR-058/FR-059)', async () => {
    await generate();
    const pays = await request(server())
      .get(`/api/v1/debts/${debtId}/payments`)
      .set(authA())
      .expect(200);
    // Ene, Feb, Mar = 3 cuotas (no más, aunque pasen meses).
    expect(pays.body).toHaveLength(3);
    expect(pays.body.every((p: { status: string }) => p.status === 'PENDING')).toBe(true);
  });

  it('pagar todas las cuotas marca la deuda como PAID (FR-060)', async () => {
    const pays = await request(server()).get(`/api/v1/debts/${debtId}/payments`).set(authA());
    for (const p of pays.body) {
      await request(server())
        .post(`/api/v1/debts/payments/${p.id}/pay`)
        .set(authA())
        .send({ paidDate: '2026-03-12' })
        .expect(201);
    }
    const debt = await request(server()).get(`/api/v1/debts/${debtId}`).set(authA()).expect(200);
    expect(debt.body.status).toBe('PAID');
    expect(debt.body.outstanding).toBe('0.00');
    expect(debt.body.paidInstallments).toBe(3);
  });

  it('resumen: saldo total y cuota mensual (FR-061)', async () => {
    const res = await request(server()).post('/api/v1/debts').set(authA()).send({
      creditor: 'Banco Auto',
      principal: '45000.00',
      installmentAmount: '1800.00',
      installments: 24,
      startDate: '2026-04-10',
    });
    expect(res.status).toBe(201);
    const summary = await request(server()).get('/api/v1/debts/summary').set(authA()).expect(200);
    // Solo la deuda de auto sigue ACTIVE (la hipoteca quedó PAID con saldo 0).
    expect(summary.body.activeCount).toBe(1);
    expect(summary.body.monthlyTotal).toBe('1800.00');
    expect(summary.body.totalOutstanding).toBe('43200.00'); // 1800 × 24
  });

  it('pausar detiene la generación de cuotas (FR-058)', async () => {
    const created = await request(server()).post('/api/v1/debts').set(authA()).send({
      creditor: 'Banco X',
      principal: '1000.00',
      installmentAmount: '100.00',
      installments: 12,
      startDate: '2026-01-10',
    });
    await request(server()).post(`/api/v1/debts/${created.body.id}/pause`).set(authA()).expect(201);
    await generate();
    const pays = await request(server())
      .get(`/api/v1/debts/${created.body.id}/payments`)
      .set(authA())
      .expect(200);
    expect(pays.body).toHaveLength(0);
  });

  it('aislamiento multi-tenant: otro usuario no accede a la deuda (404)', async () => {
    await request(server()).get(`/api/v1/debts/${debtId}`).set(authB()).expect(404);
  });

  it('rechaza nº de cuotas no positivo (400)', async () => {
    await request(server())
      .post('/api/v1/debts')
      .set(authA())
      .send({
        creditor: 'X',
        principal: '1000.00',
        installmentAmount: '100.00',
        installments: 0,
        startDate: '2026-01-10',
      })
      .expect(400);
  });

  it('requiere autenticación', async () => {
    await request(server()).get('/api/v1/debts').expect(401);
  });
});
