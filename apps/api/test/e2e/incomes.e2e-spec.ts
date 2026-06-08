import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Ingresos A', email: 'e2e-inc-a@finanzas360.test', password: 'password-A1' };
const B = { name: 'Ingresos B', email: 'e2e-inc-b@finanzas360.test', password: 'password-B1' };

describe('Incomes (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let tokenA: string;
  let tokenB: string;

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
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
    await prisma.user.deleteMany({ where: { email: { in: [A.email, B.email] } } });

    tokenA = (await request(server()).post('/api/v1/auth/register').send(A)).body.token;
    tokenB = (await request(server()).post('/api/v1/auth/register').send(B)).body.token;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [A.email, B.email] } } });
    await app.close();
  });

  const newIncome = (over: Record<string, unknown> = {}) => ({
    source: 'FREELANCE',
    amount: '1500.00',
    date: '2026-06-10',
    paymentMethod: 'CASH',
    status: 'PENDING',
    ...over,
  });

  it('crea un ingreso (201) y rechaza monto inválido (400)', async () => {
    const created = await request(server())
      .post('/api/v1/incomes')
      .set(auth(tokenA))
      .send(newIncome())
      .expect(201);
    expect(created.body.amount).toBe('1500.00');
    expect(created.body.status).toBe('PENDING');

    await request(server())
      .post('/api/v1/incomes')
      .set(auth(tokenA))
      .send(newIncome({ amount: '-5' }))
      .expect(400);
  });

  it('lista por periodo con total correcto (FR-008)', async () => {
    await request(server())
      .post('/api/v1/incomes')
      .set(auth(tokenA))
      .send(newIncome({ amount: '500.50', date: '2026-06-20' }))
      .expect(201);

    const res = await request(server())
      .get('/api/v1/incomes?month=6&year=2026')
      .set(auth(tokenA))
      .expect(200);
    expect(res.body.total).toBeGreaterThanOrEqual(2);
    expect(Number(res.body.totalAmountBob)).toBeCloseTo(2000.5, 2);
  });

  it('marca un ingreso como recibido (FR-006)', async () => {
    const created = await request(server())
      .post('/api/v1/incomes')
      .set(auth(tokenA))
      .send(newIncome({ status: 'PENDING' }))
      .expect(201);
    const received = await request(server())
      .post(`/api/v1/incomes/${created.body.id}/receive`)
      .set(auth(tokenA))
      .expect(200);
    expect(received.body.status).toBe('RECEIVED');
  });

  it('edita y elimina un ingreso', async () => {
    const created = await request(server())
      .post('/api/v1/incomes')
      .set(auth(tokenA))
      .send(newIncome({ amount: '100.00' }))
      .expect(201);
    const id = created.body.id as string;

    const updated = await request(server())
      .put(`/api/v1/incomes/${id}`)
      .set(auth(tokenA))
      .send({ amount: '250.00' })
      .expect(200);
    expect(updated.body.amount).toBe('250.00');

    await request(server()).delete(`/api/v1/incomes/${id}`).set(auth(tokenA)).expect(204);
    await request(server()).get(`/api/v1/incomes/${id}`).set(auth(tokenA)).expect(404);
  });

  it('aísla ingresos entre usuarios (B no ve ni modifica los de A)', async () => {
    const created = await request(server())
      .post('/api/v1/incomes')
      .set(auth(tokenA))
      .send(newIncome())
      .expect(201);
    const id = created.body.id as string;

    await request(server()).get(`/api/v1/incomes/${id}`).set(auth(tokenB)).expect(404);
    await request(server())
      .put(`/api/v1/incomes/${id}`)
      .set(auth(tokenB))
      .send({ amount: '1.00' })
      .expect(404);
  });

  it('exige autenticación', async () => {
    await request(server()).get('/api/v1/incomes').expect(401);
  });
});
