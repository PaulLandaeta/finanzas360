import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import type { GenerateDueServicePayments } from '../../src/application/use-cases/service/generate-due-service-payments.use-case';
import { CLOCK } from '../../src/domain/shared/clock';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { GENERATE_DUE_SERVICE_PAYMENTS } from '../../src/infrastructure/scheduler/service-payment.scheduler';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Svc User', email: 'e2e-services-a@finanzas360.test', password: 'password-A1' };

describe('Household services (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let serviceId: string;
  let paymentId: string;

  const auth = () => ({ Authorization: `Bearer ${token}` });
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.deleteMany({ where: { email: A.email } });
    token = (await request(server()).post('/api/v1/auth/register').send(A)).body.token;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: A.email } });
    await app.close();
  });

  it('crea servicio y registra un pago pendiente (FR-036)', async () => {
    const svc = await request(server())
      .post('/api/v1/services')
      .set(auth())
      .send({ name: 'Luz' })
      .expect(201);
    serviceId = svc.body.id;

    const pay = await request(server())
      .post(`/api/v1/services/${serviceId}/payments`)
      .set(auth())
      .send({ amount: '120.00', dueDate: '2026-06-20' })
      .expect(201);
    paymentId = pay.body.id;
    expect(pay.body.status).toBe('PENDING');
    expect(pay.body.amount).toBe('120.00');
  });

  it('lista próximos pagos pendientes con nombre de servicio (FR-037)', async () => {
    const res = await request(server()).get('/api/v1/services/payments/upcoming').set(auth()).expect(200);
    const item = res.body.find((p: { id: string }) => p.id === paymentId);
    expect(item.serviceName).toBe('Luz');
    expect(item.status).toBe('PENDING');
  });

  it('marca un pago como pagado (FR-038)', async () => {
    const res = await request(server())
      .post(`/api/v1/services/payments/${paymentId}/pay`)
      .set(auth())
      .send({ paidDate: '2026-06-03' })
      .expect(201);
    expect(res.body.status).toBe('PAID');
    expect(res.body.paidDate).toBe('2026-06-03');

    const upcoming = await request(server()).get('/api/v1/services/payments/upcoming').set(auth()).expect(200);
    expect(upcoming.body.find((p: { id: string }) => p.id === paymentId)).toBeUndefined();
  });

  it('rechaza marcar pagado dos veces (409)', async () => {
    await request(server())
      .post(`/api/v1/services/payments/${paymentId}/pay`)
      .set(auth())
      .send({ paidDate: '2026-06-04' })
      .expect(409);
  });

  it('consulta histórico de pagos por servicio (FR-039)', async () => {
    const res = await request(server()).get(`/api/v1/services/${serviceId}/payments`).set(auth()).expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].status).toBe('PAID');
  });

  it('requiere autenticación', async () => {
    await request(server()).get('/api/v1/services').expect(401);
  });
});

const R = { name: 'Svc Rec', email: 'e2e-services-rec@finanzas360.test', password: 'password-R1' };
const TODAY = new Date('2026-03-15T00:00:00.000Z');

describe('Household services — recurrencia (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;

  const auth = () => ({ Authorization: `Bearer ${token}` });
  const server = () => app.getHttpServer();
  const generate = (): Promise<unknown> =>
    app.get<GenerateDueServicePayments>(GENERATE_DUE_SERVICE_PAYMENTS).run();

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
    await prisma.user.deleteMany({ where: { email: R.email } });
    token = (await request(server()).post('/api/v1/auth/register').send(R)).body.token;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: R.email } });
    await app.close();
  });

  it('servicio fijo (internet) autogenera pagos PENDING con catch-up', async () => {
    const svc = await request(server())
      .post('/api/v1/services')
      .set(auth())
      .send({
        name: 'Internet',
        recurring: true,
        frequency: 'MONTHLY',
        defaultAmount: '250.00',
        startDate: '2026-01-05',
      })
      .expect(201);
    expect(svc.body.recurring).toBe(true);
    expect(svc.body.nextDueDate).toBe('2026-01-05');

    await generate();

    const pays = await request(server())
      .get(`/api/v1/services/${svc.body.id}/payments`)
      .set(auth())
      .expect(200);
    // Ene, Feb, Mar → 3 pagos pendientes de Bs 250.
    expect(pays.body).toHaveLength(3);
    expect(pays.body.every((p: { amount: string }) => p.amount === '250.00')).toBe(true);
    expect(pays.body.every((p: { status: string }) => p.status === 'PENDING')).toBe(true);
  });

  it('servicio variable (luz): editar el monto del pendiente antes de pagar', async () => {
    const svc = await request(server())
      .post('/api/v1/services')
      .set(auth())
      .send({
        name: 'Luz',
        recurring: true,
        frequency: 'MONTHLY',
        defaultAmount: '300.00',
        variableAmount: true,
        startDate: '2026-03-10',
      })
      .expect(201);

    await generate();
    const pays = await request(server())
      .get(`/api/v1/services/${svc.body.id}/payments`)
      .set(auth())
      .expect(200);
    expect(pays.body).toHaveLength(1);
    const paymentId = pays.body[0].id;

    // Llega la factura real: ajusto el monto.
    const edited = await request(server())
      .patch(`/api/v1/services/payments/${paymentId}`)
      .set(auth())
      .send({ amount: '342.50' })
      .expect(200);
    expect(edited.body.amount).toBe('342.50');
  });

  it('servicio recurrente sin monto estimado es rechazado (400)', async () => {
    await request(server())
      .post('/api/v1/services')
      .set(auth())
      .send({ name: 'Gas', recurring: true, frequency: 'MONTHLY', startDate: '2026-01-05' })
      .expect(400);
  });
});
