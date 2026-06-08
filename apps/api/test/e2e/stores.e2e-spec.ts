import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Store A', email: 'e2e-store-a@finanzas360.test', password: 'password-A1' };

describe('Stores (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let storeId: string;
  let productId: string;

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

  it('crea tienda y producto con stock', async () => {
    const store = await request(server())
      .post('/api/v1/stores')
      .set(auth())
      .send({ name: 'Tienda 1', status: 'ACTIVE' })
      .expect(201);
    storeId = store.body.id;

    const product = await request(server())
      .post(`/api/v1/stores/${storeId}/products`)
      .set(auth())
      .send({ name: 'Café', purchasePrice: '10.00', salePrice: '15.00', currentStock: 10, minStock: 3 })
      .expect(201);
    productId = product.body.id;
    expect(product.body.lowStock).toBe(false);
  });

  it('registra una venta, descuenta stock y calcula utilidad (FR-030/032)', async () => {
    const sale = await request(server())
      .post(`/api/v1/stores/${storeId}/sales`)
      .set(auth())
      .send({ productId, quantity: 4, date: '2026-06-10' })
      .expect(201);
    expect(sale.body.total).toBe('60.00');
    expect(sale.body.profit).toBe('20.00');

    const products = await request(server()).get(`/api/v1/stores/${storeId}/products`).set(auth()).expect(200);
    expect(products.body[0].currentStock).toBe(6);
  });

  it('rechaza venta sin stock suficiente (409, FR-031)', async () => {
    await request(server())
      .post(`/api/v1/stores/${storeId}/sales`)
      .set(auth())
      .send({ productId, quantity: 999, date: '2026-06-11' })
      .expect(409);
  });

  it('señala stock bajo cuando cae bajo el mínimo (FR-033)', async () => {
    // stock actual 6, vendemos 4 → 2 < minStock 3 → lowStock
    await request(server())
      .post(`/api/v1/stores/${storeId}/sales`)
      .set(auth())
      .send({ productId, quantity: 4, date: '2026-06-12' })
      .expect(201);
    const products = await request(server()).get(`/api/v1/stores/${storeId}/products`).set(auth()).expect(200);
    expect(products.body[0].currentStock).toBe(2);
    expect(products.body[0].lowStock).toBe(true);
  });

  it('compara utilidad por tienda (FR-032)', async () => {
    const res = await request(server())
      .get('/api/v1/stores/comparison?month=6&year=2026')
      .set(auth())
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    const t1 = res.body.find((s: { storeId: string }) => s.storeId === storeId);
    // 8 unidades vendidas * utilidad 5 c/u = 40.00 (sin gastos de tienda)
    expect(t1.totalProfit).toBe('40.00');
  });
});
