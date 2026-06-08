import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Banks', email: 'e2e-accounts-a@finanzas360.test', password: 'password-A1' };

describe('Cuentas / Capital por banco (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let bnbId: string;
  let yoloId: string;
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
      .send({ name: 'Varios', kind: 'EXPENSE' });
    categoryId = cat.body.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: A.email } });
    await app.close();
  });

  it('crea cuentas de banco', async () => {
    const bnb = await request(server())
      .post('/api/v1/accounts')
      .set(auth())
      .send({ name: 'BNB', type: 'BANK' })
      .expect(201);
    bnbId = bnb.body.id;
    expect(bnb.body.currency).toBe('BOB');

    const yolo = await request(server())
      .post('/api/v1/accounts')
      .set(auth())
      .send({ name: 'Yolo', type: 'WALLET' })
      .expect(201);
    yoloId = yolo.body.id;

    const list = await request(server()).get('/api/v1/accounts').set(auth()).expect(200);
    expect(list.body).toHaveLength(2);
  });

  it('rechaza nombre de cuenta duplicado (409)', async () => {
    await request(server())
      .post('/api/v1/accounts')
      .set(auth())
      .send({ name: 'BNB' })
      .expect(409);
  });

  it('calcula el capital por banco = ingresos − gastos', async () => {
    // BNB: +1000 ingreso, -300 gasto = 700. Yolo: +500 ingreso = 500.
    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({ source: 'FREELANCE', amount: '1000.00', date: '2026-06-05', paymentMethod: 'BANK_TRANSFER', status: 'RECEIVED', accountId: bnbId })
      .expect(201);
    await request(server())
      .post('/api/v1/expenses')
      .set(auth())
      .send({ categoryId, amount: '300.00', date: '2026-06-10', paymentMethod: 'CARD', type: 'PERSONAL', accountId: bnbId })
      .expect(201);
    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({ source: 'STORE', amount: '500.00', date: '2026-06-12', paymentMethod: 'QR', status: 'RECEIVED', accountId: yoloId })
      .expect(201);

    const res = await request(server()).get('/api/v1/accounts/capital').set(auth()).expect(200);
    const bnb = res.body.accounts.find((a: { id: string }) => a.id === bnbId);
    const yolo = res.body.accounts.find((a: { id: string }) => a.id === yoloId);
    expect(bnb.balanceBob).toBe('700.00');
    expect(yolo.balanceBob).toBe('500.00');
    // capital total = 700 + 500 = 1200
    expect(res.body.totalBob).toBe('1200.00');
  });

  it('convierte el saldo cuando el ingreso es en USD', async () => {
    await request(server()).put('/api/v1/settings').set(auth()).send({ usdRate: '7.00' }).expect(200);
    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({ source: 'FREELANCE', amount: '100.00', currency: 'USD', date: '2026-06-15', paymentMethod: 'CASH', status: 'RECEIVED', accountId: yoloId })
      .expect(201);

    const res = await request(server()).get('/api/v1/accounts/capital').set(auth()).expect(200);
    const yolo = res.body.accounts.find((a: { id: string }) => a.id === yoloId);
    // 500 BOB + 100 USD * 7.00 = 500 + 700 = 1200.00
    expect(yolo.balanceBob).toBe('1200.00');
  });

  it('borrar una cuenta desasocia sus movimientos (no los elimina)', async () => {
    await request(server()).delete(`/api/v1/accounts/${yoloId}`).set(auth()).expect(204);
    // El ingreso sigue existiendo, sin cuenta.
    const incomes = await request(server()).get('/api/v1/incomes?month=6&year=2026').set(auth()).expect(200);
    const orphan = incomes.body.data.find((i: { accountId: string | null; source: string }) => i.source === 'STORE');
    expect(orphan.accountId).toBeNull();
  });

  it('requiere autenticación', async () => {
    await request(server()).get('/api/v1/accounts').expect(401);
  });
});
