import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Sub User', email: 'e2e-subs-a@finanzas360.test', password: 'password-A1' };

describe('Subscriptions (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let subId: string;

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

  it('crea suscripción con costo mensual prorrateado (FR-034)', async () => {
    const res = await request(server())
      .post('/api/v1/subscriptions')
      .set(auth())
      .send({
        name: 'Netflix',
        amount: '120.00',
        frequency: 'ANNUAL',
        nextPaymentDate: '2026-07-01',
        paymentMethod: 'CARD',
      })
      .expect(201);
    subId = res.body.id;
    expect(res.body.monthlyCost).toBe('10.00');
    expect(res.body.status).toBe('ACTIVE');
  });

  it('resume el gasto mensual total de las activas (FR-035)', async () => {
    await request(server())
      .post('/api/v1/subscriptions')
      .set(auth())
      .send({ name: 'Spotify', amount: '30.00', frequency: 'MONTHLY', nextPaymentDate: '2026-06-20', paymentMethod: 'QR' })
      .expect(201);

    const res = await request(server()).get('/api/v1/subscriptions/summary').set(auth()).expect(200);
    // Netflix anual 10.00 + Spotify mensual 30.00 = 40.00
    expect(res.body.monthlyTotal).toBe('40.00');
    expect(res.body.activeCount).toBe(2);
    expect(res.body.upcoming.length).toBe(2);
  });

  it('pausa una suscripción y la excluye del total (FR-035)', async () => {
    await request(server()).post(`/api/v1/subscriptions/${subId}/pause`).set(auth()).expect(201);
    const res = await request(server()).get('/api/v1/subscriptions/summary').set(auth()).expect(200);
    expect(res.body.monthlyTotal).toBe('30.00');
    expect(res.body.activeCount).toBe(1);
  });

  it('cancela una suscripción', async () => {
    const res = await request(server()).post(`/api/v1/subscriptions/${subId}/cancel`).set(auth()).expect(201);
    expect(res.body.status).toBe('CANCELLED');
  });

  it('rechaza monto inválido (422/400)', async () => {
    await request(server())
      .post('/api/v1/subscriptions')
      .set(auth())
      .send({ name: 'X', amount: '-5', frequency: 'MONTHLY', nextPaymentDate: '2026-06-20', paymentMethod: 'CASH' })
      .expect(400);
  });

  it('requiere autenticación', async () => {
    await request(server()).get('/api/v1/subscriptions').expect(401);
  });
});
