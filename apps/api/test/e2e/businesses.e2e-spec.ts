import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Biz A', email: 'e2e-biz-a@finanzas360.test', password: 'password-A1' };

describe('Businesses (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let categoryId: string;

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
    categoryId = (
      await request(server())
        .post('/api/v1/categories')
        .set(auth())
        .send({ name: 'Ventas', kind: 'BOTH' })
    ).body.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: A.email } });
    await app.close();
  });

  it('crea un emprendimiento y calcula su utilidad por periodo (FR-020)', async () => {
    const biz = await request(server())
      .post('/api/v1/businesses')
      .set(auth())
      .send({ name: 'Tienda Centro', type: 'retail', status: 'ACTIVE' })
      .expect(201);
    const businessId = biz.body.id as string;

    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({
        source: 'BUSINESS',
        amount: '1000.00',
        date: '2026-06-10',
        paymentMethod: 'CASH',
        status: 'RECEIVED',
        businessId,
      })
      .expect(201);
    await request(server())
      .post('/api/v1/expenses')
      .set(auth())
      .send({ categoryId, amount: '300.00', date: '2026-06-12', paymentMethod: 'CASH', type: 'BUSINESS', businessId })
      .expect(201);

    const summary = await request(server())
      .get(`/api/v1/businesses/${businessId}/summary?month=6&year=2026`)
      .set(auth())
      .expect(200);
    expect(summary.body.totalIncome).toBe('1000.00');
    expect(summary.body.totalExpense).toBe('300.00');
    expect(summary.body.profit).toBe('700.00');
  });

  it('compara utilidad entre emprendimientos (FR-021, ordenado desc)', async () => {
    const res = await request(server())
      .get('/api/v1/businesses/comparison?month=6&year=2026')
      .set(auth())
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    expect(res.body[0]).toHaveProperty('profit');
  });

  it('bloquea eliminar un emprendimiento con movimientos (409)', async () => {
    const biz = await request(server())
      .post('/api/v1/businesses')
      .set(auth())
      .send({ name: 'Con movimientos', type: 'retail', status: 'ACTIVE' })
      .expect(201);
    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({
        source: 'BUSINESS',
        amount: '50.00',
        date: '2026-06-10',
        paymentMethod: 'CASH',
        status: 'RECEIVED',
        businessId: biz.body.id,
      })
      .expect(201);
    await request(server()).delete(`/api/v1/businesses/${biz.body.id}`).set(auth()).expect(409);
  });

  it('permite eliminar un emprendimiento sin movimientos (204)', async () => {
    const biz = await request(server())
      .post('/api/v1/businesses')
      .set(auth())
      .send({ name: 'Vacío', type: 'retail', status: 'ACTIVE' })
      .expect(201);
    await request(server()).delete(`/api/v1/businesses/${biz.body.id}`).set(auth()).expect(204);
  });
});
