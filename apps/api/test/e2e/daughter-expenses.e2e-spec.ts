import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Hija A', email: 'e2e-daughter-a@finanzas360.test', password: 'password-A1' };

describe('Daughter expenses (e2e)', () => {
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
    const cat = await request(server())
      .post('/api/v1/categories')
      .set(auth())
      .send({ name: 'Escuela', kind: 'EXPENSE' });
    categoryId = cat.body.id;

    // Gastos: 2 de la hija en junio, 1 en abril (hija), 1 general en junio (excluido).
    const mk = (amount: string, date: string, forDaughter: boolean) =>
      request(server())
        .post('/api/v1/expenses')
        .set(auth())
        .send({ categoryId, amount, date, paymentMethod: 'CASH', type: 'FAMILY', forDaughter })
        .expect(201);
    await mk('100.00', '2026-06-05', true);
    await mk('50.00', '2026-06-20', true);
    await mk('30.00', '2026-04-10', true);
    await mk('999.00', '2026-06-10', false);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: A.email } });
    await app.close();
  });

  it('filtra gastos por forDaughter (FR-040)', async () => {
    const res = await request(server())
      .get('/api/v1/expenses?forDaughter=true&month=6&year=2026')
      .set(auth())
      .expect(200);
    expect(res.body.total).toBe(2);
    expect(res.body.data.every((e: { forDaughter: boolean }) => e.forDaughter)).toBe(true);
    expect(res.body.totalAmount).toBe('150.00');
  });

  it('resume el total mensual de la hija y su evolución (FR-041)', async () => {
    const res = await request(server())
      .get('/api/v1/expenses/summary/daughter?month=6&year=2026&months=3')
      .set(auth())
      .expect(200);
    expect(res.body.monthlyTotal).toBe('150.00');
    expect(res.body.byCategory).toHaveLength(1);
    expect(res.body.evolution).toHaveLength(3);
    // abril 30, mayo 0, junio 150
    expect(res.body.evolution[0]).toMatchObject({ month: 4, year: 2026, total: '30.00' });
    expect(res.body.evolution[1]).toMatchObject({ month: 5, year: 2026, total: '0.00' });
    expect(res.body.evolution[2]).toMatchObject({ month: 6, year: 2026, total: '150.00' });
  });

  it('requiere autenticación', async () => {
    await request(server()).get('/api/v1/expenses/summary/daughter?month=6&year=2026').expect(401);
  });
});
