import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Loans A', email: 'e2e-loan-a@finanzas360.test', password: 'password-A1' };

describe('Loans (e2e)', () => {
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

  const newLoan = (over: Record<string, unknown> = {}) => ({
    borrower: 'Carlos',
    principal: '1000.00',
    interestType: 'FIXED',
    interestValue: '100.00',
    date: '2026-01-01',
    dueDate: '2027-06-01', // futuro → ACTIVE (no vencido)
    ...over,
  });

  let loanId: string;

  it('crea un préstamo con saldo pendiente inicial', async () => {
    const res = await request(server()).post('/api/v1/loans').set(auth()).send(newLoan()).expect(201);
    loanId = res.body.id;
    expect(res.body.pendingBalance).toBe('1000.00');
    expect(res.body.status).toBe('ACTIVE');
    expect(res.body.expectedInterest).toBe('100.00');
  });

  it('registra un pago parcial y reduce el saldo', async () => {
    const res = await request(server())
      .post(`/api/v1/loans/${loanId}/payments`)
      .set(auth())
      .send({ amount: '300.00', date: '2026-02-01', paymentMethod: 'CASH' })
      .expect(201);
    expect(res.body.pendingBalance).toBe('700.00');
  });

  it('rechaza un pago que excede el saldo (409)', async () => {
    await request(server())
      .post(`/api/v1/loans/${loanId}/payments`)
      .set(auth())
      .send({ amount: '5000.00', date: '2026-02-15', paymentMethod: 'CASH' })
      .expect(409);
  });

  it('marca PAGADO al saldar el préstamo', async () => {
    const res = await request(server())
      .post(`/api/v1/loans/${loanId}/payments`)
      .set(auth())
      .send({ amount: '700.00', date: '2026-03-01', paymentMethod: 'CASH' })
      .expect(201);
    expect(res.body.pendingBalance).toBe('0.00');
    expect(res.body.status).toBe('PAID');
  });

  it('interés compuesto mensual vía API', async () => {
    const res = await request(server())
      .post('/api/v1/loans')
      .set(auth())
      .send(newLoan({ interestType: 'PERCENTAGE', interestValue: '5', date: '2026-01-01', dueDate: '2026-04-01' }))
      .expect(201);
    expect(res.body.expectedInterest).toBe('157.63');
  });

  it('refinancia un préstamo activo con saldo', async () => {
    const created = await request(server())
      .post('/api/v1/loans')
      .set(auth())
      .send(newLoan({ principal: '900.00' }))
      .expect(201);
    await request(server())
      .post(`/api/v1/loans/${created.body.id}/payments`)
      .set(auth())
      .send({ amount: '300.00', date: '2026-02-01', paymentMethod: 'CASH' })
      .expect(201);

    const refi = await request(server())
      .post(`/api/v1/loans/${created.body.id}/refinance`)
      .set(auth())
      .send({ dueDate: '2026-12-01', interestType: 'FIXED', interestValue: '60.00' })
      .expect(201);
    expect(refi.body.principal).toBe('600.00');
    expect(refi.body.refinancedFromId).toBe(created.body.id);

    const origin = await request(server()).get(`/api/v1/loans/${created.body.id}`).set(auth()).expect(200);
    expect(origin.body.status).toBe('REFINANCED');
  });

  it('summary devuelve total por cobrar e interés esperado', async () => {
    const res = await request(server()).get('/api/v1/loans/summary').set(auth()).expect(200);
    expect(res.body).toHaveProperty('totalReceivable');
    expect(res.body).toHaveProperty('totalExpectedInterest');
    expect(Array.isArray(res.body.overdueLoans)).toBe(true);
  });
});
