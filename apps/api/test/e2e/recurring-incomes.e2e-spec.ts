import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import type { GenerateDueRecurringIncomes } from '../../src/application/use-cases/recurring-income/generate-due-recurring-incomes.use-case';
import { CLOCK } from '../../src/domain/shared/clock';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { GENERATE_DUE_RECURRING_INCOMES } from '../../src/infrastructure/scheduler/recurring-income.scheduler';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Rec User A', email: 'e2e-rec-a@finanzas360.test', password: 'password-A1' };
const B = { name: 'Rec User B', email: 'e2e-rec-b@finanzas360.test', password: 'password-B1' };

// Reloj fijo: "hoy" = 2026-03-15, para que el catch-up sea determinista.
const TODAY = new Date('2026-03-15T00:00:00.000Z');

describe('Recurring incomes (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let tokenA: string;
  let tokenB: string;
  let recId: string;

  const authA = () => ({ Authorization: `Bearer ${tokenA}` });
  const authB = () => ({ Authorization: `Bearer ${tokenB}` });
  const server = () => app.getHttpServer();
  const generate = (): Promise<unknown> =>
    app.get<GenerateDueRecurringIncomes>(GENERATE_DUE_RECURRING_INCOMES).run();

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

  it('crea una plantilla recurrente activa con su próxima fecha (FR-049)', async () => {
    const res = await request(server())
      .post('/api/v1/recurring-incomes')
      .set(authA())
      .send({
        source: 'BUSINESS',
        amount: '5000.00',
        paymentMethod: 'BANK_TRANSFER',
        frequency: 'MONTHLY',
        startDate: '2026-01-10',
      })
      .expect(201);
    recId = res.body.id;
    expect(res.body.status).toBe('ACTIVE');
    expect(res.body.nextRunDate).toBe('2026-01-10');
  });

  it('genera con catch-up los periodos vencidos como PENDING (FR-050/FR-051)', async () => {
    await generate();
    const res = await request(server())
      .get(`/api/v1/recurring-incomes/${recId}/generated`)
      .set(authA())
      .expect(200);
    // Ene 10, Feb 10, Mar 10 → 3 ingresos pendientes.
    expect(res.body).toHaveLength(3);
    expect(res.body.every((i: { status: string }) => i.status === 'PENDING')).toBe(true);
    expect(res.body.map((i: { date: string }) => i.date).sort()).toEqual([
      '2026-01-10',
      '2026-02-10',
      '2026-03-10',
    ]);

    // El cursor avanzó al siguiente periodo.
    const tpl = await request(server())
      .get(`/api/v1/recurring-incomes/${recId}`)
      .set(authA())
      .expect(200);
    expect(tpl.body.nextRunDate).toBe('2026-04-10');
  });

  it('es idempotente: una segunda generación no duplica', async () => {
    await generate();
    const res = await request(server())
      .get(`/api/v1/recurring-incomes/${recId}/generated`)
      .set(authA())
      .expect(200);
    expect(res.body).toHaveLength(3);
  });

  it('los ingresos generados aparecen vinculados en /incomes', async () => {
    const res = await request(server()).get('/api/v1/incomes').set(authA()).expect(200);
    const generated = res.body.data.filter(
      (i: { recurringIncomeId: string | null }) => i.recurringIncomeId === recId,
    );
    expect(generated).toHaveLength(3);
  });

  it('pausada no genera nuevos ingresos (FR-052)', async () => {
    await request(server()).post(`/api/v1/recurring-incomes/${recId}/pause`).set(authA()).expect(201);
    await generate();
    const res = await request(server())
      .get(`/api/v1/recurring-incomes/${recId}/generated`)
      .set(authA())
      .expect(200);
    expect(res.body).toHaveLength(3);
  });

  it('reanudar vuelve a estado ACTIVE (FR-052)', async () => {
    const res = await request(server())
      .post(`/api/v1/recurring-incomes/${recId}/resume`)
      .set(authA())
      .expect(201);
    expect(res.body.status).toBe('ACTIVE');
  });

  it('cancelar no borra los ingresos ya generados (FR-054)', async () => {
    await request(server()).delete(`/api/v1/recurring-incomes/${recId}`).set(authA()).expect(204);
    const tpl = await request(server())
      .get(`/api/v1/recurring-incomes/${recId}`)
      .set(authA())
      .expect(200);
    expect(tpl.body.status).toBe('CANCELLED');
    const gen = await request(server())
      .get(`/api/v1/recurring-incomes/${recId}/generated`)
      .set(authA())
      .expect(200);
    expect(gen.body).toHaveLength(3);
  });

  it('aislamiento multi-tenant: otro usuario no accede a la plantilla (404)', async () => {
    await request(server()).get(`/api/v1/recurring-incomes/${recId}`).set(authB()).expect(404);
  });

  it('rechaza endDate anterior a startDate (400)', async () => {
    await request(server())
      .post('/api/v1/recurring-incomes')
      .set(authA())
      .send({
        source: 'OTHER',
        amount: '100.00',
        paymentMethod: 'CASH',
        frequency: 'MONTHLY',
        startDate: '2026-05-10',
        endDate: '2026-01-10',
      })
      .expect(400);
  });

  it('requiere autenticación', async () => {
    await request(server()).get('/api/v1/recurring-incomes').expect(401);
  });
});
