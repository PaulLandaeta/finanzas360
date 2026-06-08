import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

// FR-045: todos los totales/saldos/utilidades se RECALCULAN desde los registros en cada
// lectura — nunca se persisten agregados. Verificamos create → edit → delete.
const A = { name: 'Recalc', email: 'e2e-recalc-a@finanzas360.test', password: 'password-A1' };

describe('Recálculo transversal (integración, FR-045)', () => {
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
      .send({ name: 'Varios', kind: 'EXPENSE' });
    categoryId = cat.body.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: A.email } });
    await app.close();
  });

  const dashboard = async () =>
    (await request(server()).get('/api/v1/dashboard?month=6&year=2026').set(auth()).expect(200)).body;

  it('el balance del dashboard se recalcula al crear, editar y eliminar', async () => {
    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({ source: 'FREELANCE', amount: '1000.00', date: '2026-06-05', paymentMethod: 'CASH', status: 'RECEIVED' })
      .expect(201);
    const expense = await request(server())
      .post('/api/v1/expenses')
      .set(auth())
      .send({ categoryId, amount: '400.00', date: '2026-06-10', paymentMethod: 'CASH', type: 'PERSONAL' })
      .expect(201);

    // Tras crear: 1000 - 400 = 600
    let d = await dashboard();
    expect(d.netBalance).toBe('600.00');

    // Editar el gasto a 250 → balance recalculado 1000 - 250 = 750
    await request(server())
      .put(`/api/v1/expenses/${expense.body.id}`)
      .set(auth())
      .send({ amount: '250.00' })
      .expect(200);
    d = await dashboard();
    expect(d.netBalance).toBe('750.00');

    // Eliminar el gasto → balance recalculado = 1000
    await request(server()).delete(`/api/v1/expenses/${expense.body.id}`).set(auth()).expect(204);
    d = await dashboard();
    expect(d.netBalance).toBe('1000.00');
    expect(d.totalExpense).toBe('0.00');
  });

  it('el saldo pendiente de un préstamo se recalcula al registrar un pago', async () => {
    const loan = await request(server())
      .post('/api/v1/loans')
      .set(auth())
      .send({
        borrower: 'Juan',
        principal: '1000.00',
        interestType: 'FIXED',
        interestValue: '0.00',
        date: '2026-06-01',
        dueDate: '2027-06-01',
      })
      .expect(201);
    expect(loan.body.pendingBalance).toBe('1000.00');

    await request(server())
      .post(`/api/v1/loans/${loan.body.id}/payments`)
      .set(auth())
      .send({ amount: '300.00', date: '2026-06-15', paymentMethod: 'CASH' })
      .expect(201);

    const after = await request(server()).get(`/api/v1/loans/${loan.body.id}`).set(auth()).expect(200);
    // 1000 - 300 = 700 recalculado desde los pagos
    expect(after.body.pendingBalance).toBe('700.00');
  });

  it('la utilidad por tienda se recalcula al registrar una venta', async () => {
    const store = await request(server())
      .post('/api/v1/stores')
      .set(auth())
      .send({ name: 'Kiosco', status: 'ACTIVE' })
      .expect(201);
    const product = await request(server())
      .post(`/api/v1/stores/${store.body.id}/products`)
      .set(auth())
      .send({ name: 'Item', purchasePrice: '10.00', salePrice: '15.00', currentStock: 10, minStock: 1 })
      .expect(201);

    await request(server())
      .post(`/api/v1/stores/${store.body.id}/sales`)
      .set(auth())
      .send({ productId: product.body.id, quantity: 4, date: '2026-06-12' })
      .expect(201);

    const comparison = await request(server())
      .get('/api/v1/stores/comparison?month=6&year=2026')
      .set(auth())
      .expect(200);
    const row = comparison.body.find((s: { storeId: string }) => s.storeId === store.body.id);
    // utilidad 5 * 4 unidades = 20.00 recalculado desde las ventas
    expect(row.totalProfit).toBe('20.00');
  });
});
