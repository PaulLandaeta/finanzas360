import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Dash User', email: 'e2e-dash-a@finanzas360.test', password: 'password-A1' };

describe('Dashboard patrimonial (e2e)', () => {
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

  it('calcula patrimonio neto y próximos vencimientos con datos reales', async () => {
    // Cuenta + ingreso recibido (capital) + ingreso pendiente (por cobrar).
    const acc = await request(server())
      .post('/api/v1/accounts')
      .set(auth())
      .send({ name: 'Caja', type: 'CASH', currency: 'BOB' })
      .expect(201);

    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({
        source: 'OTHER',
        amount: '10000.00',
        date: '2026-06-05',
        paymentMethod: 'CASH',
        status: 'RECEIVED',
        accountId: acc.body.id,
      })
      .expect(201);

    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({
        source: 'OTHER',
        amount: '2000.00',
        date: '2026-06-06',
        paymentMethod: 'CASH',
        status: 'PENDING',
      })
      .expect(201);

    // Deuda: saldo 3000 (3 cuotas de 1000) → reduce patrimonio.
    await request(server())
      .post('/api/v1/debts')
      .set(auth())
      .send({
        creditor: 'Banco',
        principal: '3000.00',
        installmentAmount: '1000.00',
        installments: 3,
        startDate: '2026-07-10',
      })
      .expect(201);

    // Servicio recurrente con un pago próximo.
    await request(server())
      .post('/api/v1/services')
      .set(auth())
      .send({
        name: 'Internet',
        recurring: true,
        frequency: 'MONTHLY',
        defaultAmount: '250.00',
        startDate: '2026-06-15',
      })
      .expect(201);

    const res = await request(server())
      .get('/api/v1/dashboard')
      .query({ month: 6, year: 2026 })
      .set(auth())
      .expect(200);

    // Capital = 10000 (recibido); el PENDING no entra a cuentas pero sí a "por cobrar de ingresos".
    expect(res.body.accountsCapital).toBe('10000.00');
    expect(res.body.pendingIncome).toBe('2000.00');
    expect(res.body.debtOutstanding).toBe('3000.00');
    // Patrimonio neto = capital 10000 + por cobrar préstamos 0 − deudas 3000 = 7000.
    expect(res.body.netWorth).toBe('7000.00');
    expect(Array.isArray(res.body.upcomingDebtPayments)).toBe(true);
  });

  it('requiere autenticación', async () => {
    await request(server()).get('/api/v1/dashboard').query({ month: 6, year: 2026 }).expect(401);
  });
});
