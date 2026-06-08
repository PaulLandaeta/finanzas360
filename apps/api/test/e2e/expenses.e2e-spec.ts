import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Gastos A', email: 'e2e-exp-a@finanzas360.test', password: 'password-A1' };
const B = { name: 'Gastos B', email: 'e2e-exp-b@finanzas360.test', password: 'password-B1' };

describe('Expenses + Dashboard (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let tokenA: string;
  let tokenB: string;
  let userAId: string;
  let categoryId: string;
  let businessId: string;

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

    const regA = await request(server()).post('/api/v1/auth/register').send(A);
    tokenA = regA.body.token;
    userAId = regA.body.user.id;
    tokenB = (await request(server()).post('/api/v1/auth/register').send(B)).body.token;

    const cat = await request(server())
      .post('/api/v1/categories')
      .set(auth(tokenA))
      .send({ name: 'Alimentación', kind: 'EXPENSE' });
    categoryId = cat.body.id;

    // Emprendimiento creado directamente (la API de Business llega en US5).
    const business = await prisma.business.create({
      data: { userId: userAId, name: 'Tienda X', type: 'retail' },
    });
    businessId = business.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [A.email, B.email] } } });
    await app.close();
  });

  const newExpense = (over: Record<string, unknown> = {}) => ({
    categoryId,
    amount: '80.00',
    date: '2026-06-12',
    paymentMethod: 'CASH',
    type: 'PERSONAL',
    ...over,
  });

  it('crea un gasto (201) y rechaza monto inválido (400)', async () => {
    const created = await request(server())
      .post('/api/v1/expenses')
      .set(auth(tokenA))
      .send(newExpense())
      .expect(201);
    expect(created.body.amount).toBe('80.00');

    await request(server())
      .post('/api/v1/expenses')
      .set(auth(tokenA))
      .send(newExpense({ amount: '0' }))
      .expect(400);
  });

  it('asocia un gasto a un emprendimiento y filtra por él (FR-011)', async () => {
    await request(server())
      .post('/api/v1/expenses')
      .set(auth(tokenA))
      .send(newExpense({ type: 'BUSINESS', businessId, amount: '120.00' }))
      .expect(201);

    const res = await request(server())
      .get(`/api/v1/expenses?businessId=${businessId}`)
      .set(auth(tokenA))
      .expect(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data[0].businessId).toBe(businessId);
  });

  it('calcula totales por categoría (FR-012)', async () => {
    const res = await request(server())
      .get('/api/v1/expenses?month=6&year=2026')
      .set(auth(tokenA))
      .expect(200);
    const cat = res.body.totalsByCategory.find(
      (c: { categoryId: string }) => c.categoryId === categoryId,
    );
    expect(Number(cat.total)).toBeGreaterThanOrEqual(200);
  });

  it('dashboard refleja balance neto del periodo (FR-014)', async () => {
    await request(server())
      .post('/api/v1/incomes')
      .set(auth(tokenA))
      .send({
        source: 'FREELANCE',
        amount: '1000.00',
        date: '2026-06-05',
        paymentMethod: 'CASH',
        status: 'RECEIVED',
      })
      .expect(201);

    const res = await request(server())
      .get('/api/v1/dashboard?month=6&year=2026')
      .set(auth(tokenA))
      .expect(200);
    expect(Number(res.body.totalIncome)).toBeCloseTo(1000, 2);
    expect(Number(res.body.totalExpense)).toBeGreaterThanOrEqual(200);
    expect(Number(res.body.netBalance)).toBeCloseTo(
      Number(res.body.totalIncome) - Number(res.body.totalExpense),
      2,
    );
    expect(Number(res.body.incomeByNature.labor)).toBeCloseTo(1000, 2);
  });

  it('dashboard de periodo vacío devuelve ceros (edge case)', async () => {
    const res = await request(server())
      .get('/api/v1/dashboard?month=1&year=2020')
      .set(auth(tokenA))
      .expect(200);
    expect(res.body.totalIncome).toBe('0.00');
    expect(res.body.netBalance).toBe('0.00');
  });

  it('aísla gastos entre usuarios', async () => {
    const created = await request(server())
      .post('/api/v1/expenses')
      .set(auth(tokenA))
      .send(newExpense())
      .expect(201);
    await request(server())
      .get(`/api/v1/expenses/${created.body.id}`)
      .set(auth(tokenB))
      .expect(404);
  });
});
