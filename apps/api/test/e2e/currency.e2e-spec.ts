import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Currency', email: 'e2e-currency-a@finanzas360.test', password: 'password-A1' };

describe('Settings + ingresos en USD (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;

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

  it('devuelve el tipo de cambio por defecto y lo actualiza', async () => {
    const initial = await request(server()).get('/api/v1/settings').set(auth()).expect(200);
    expect(initial.body.usdRate).toBe('6.9600');

    const updated = await request(server())
      .put('/api/v1/settings')
      .set(auth())
      .send({ usdRate: '7.00' })
      .expect(200);
    expect(updated.body.usdRate).toBe('7.0000');
  });

  it('rechaza un tipo de cambio no positivo (400)', async () => {
    await request(server()).put('/api/v1/settings').set(auth()).send({ usdRate: '0' }).expect(400);
  });

  it('registra un ingreso en USD', async () => {
    const res = await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({ source: 'FREELANCE', amount: '50.00', currency: 'USD', date: '2026-06-05', paymentMethod: 'BANK_TRANSFER', status: 'RECEIVED' })
      .expect(201);
    expect(res.body.currency).toBe('USD');
    expect(res.body.amount).toBe('50.00');
  });

  it('rechaza una moneda no soportada (400)', async () => {
    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({ source: 'FREELANCE', amount: '50.00', currency: 'EUR', date: '2026-06-05', paymentMethod: 'CASH', status: 'RECEIVED' })
      .expect(400);
  });

  it('consolida el total de ingresos en BOB al tipo de cambio actual', async () => {
    // Agrega un ingreso en BOB; ya hay 50 USD. Tipo de cambio = 7.00.
    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({ source: 'TEACHING', amount: '100.00', currency: 'BOB', date: '2026-06-10', paymentMethod: 'CASH', status: 'RECEIVED' })
      .expect(201);

    const res = await request(server()).get('/api/v1/incomes?month=6&year=2026').set(auth()).expect(200);
    // 100 BOB + 50 USD * 7.00 = 450.00
    expect(res.body.totalAmountBob).toBe('450.00');
    expect(res.body.usdRate).toBe('7.0000');
    const usd = res.body.totalsByCurrency.find((t: { currency: string }) => t.currency === 'USD');
    expect(usd.total).toBe('50.00');
  });

  it('el dashboard refleja los ingresos convertidos a BOB', async () => {
    const res = await request(server()).get('/api/v1/dashboard?month=6&year=2026').set(auth()).expect(200);
    // mismos 450.00 consolidados
    expect(res.body.totalIncome).toBe('450.00');
  });

  it('requiere autenticación en settings', async () => {
    await request(server()).get('/api/v1/settings').expect(401);
  });
});
