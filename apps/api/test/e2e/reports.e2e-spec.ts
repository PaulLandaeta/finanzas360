import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request, { type Response as SuperResponse } from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Report User', email: 'e2e-reports-a@finanzas360.test', password: 'password-A1' };

describe('Reports (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;

  const auth = () => ({ Authorization: `Bearer ${token}` });
  const server = () => app.getHttpServer();

  // Acumula la respuesta binaria en un Buffer (supertest no lo hace por defecto).
  const binaryParser = (res: SuperResponse, cb: (err: Error | null, body: Buffer) => void): void => {
    const chunks: Buffer[] = [];
    const stream = res as unknown as NodeJS.ReadableStream;
    stream.on('data', (c: Buffer) => chunks.push(Buffer.from(c)));
    stream.on('end', () => cb(null, Buffer.concat(chunks)));
  };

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
      .send({ name: 'Comida', kind: 'EXPENSE' });
    await request(server())
      .post('/api/v1/incomes')
      .set(auth())
      .send({ source: 'FREELANCE', amount: '1000.00', date: '2026-06-05', paymentMethod: 'CASH', status: 'RECEIVED' })
      .expect(201);
    await request(server())
      .post('/api/v1/expenses')
      .set(auth())
      .send({ categoryId: cat.body.id, amount: '400.00', date: '2026-06-10', paymentMethod: 'CASH', type: 'PERSONAL' })
      .expect(201);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: A.email } });
    await app.close();
  });

  it('genera el reporte mensual consolidado (FR-042)', async () => {
    const res = await request(server())
      .get('/api/v1/reports/monthly?month=6&year=2026')
      .set(auth())
      .expect(200);
    expect(res.body.totalIncome).toBe('1000.00');
    expect(res.body.totalExpense).toBe('400.00');
    expect(res.body.netBalance).toBe('600.00');
  });

  it('genera el comparativo de tendencias (FR-043)', async () => {
    const res = await request(server())
      .get('/api/v1/reports/comparison?month=6&year=2026&months=3')
      .set(auth())
      .expect(200);
    expect(res.body.points).toHaveLength(3);
    expect(res.body.points[2]).toMatchObject({ month: 6, year: 2026, netBalance: '600.00' });
  });

  it('exporta a PDF con el content-type correcto', async () => {
    const res = await request(server())
      .get('/api/v1/reports/export?month=6&year=2026&format=pdf')
      .set(auth())
      .buffer(true)
      .parse(binaryParser)
      .expect(200);
    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.headers['content-disposition']).toContain('.pdf');
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(500);
    // Cabecera de archivo PDF "%PDF"
    expect(res.body.slice(0, 4).toString()).toBe('%PDF');
  });

  it('exporta a Excel con el content-type correcto', async () => {
    const res = await request(server())
      .get('/api/v1/reports/export?month=6&year=2026&format=xlsx')
      .set(auth())
      .buffer(true)
      .parse(binaryParser)
      .expect(200);
    expect(res.headers['content-type']).toContain('spreadsheetml');
    expect(res.headers['content-disposition']).toContain('.xlsx');
    expect(res.body.length).toBeGreaterThan(500);
    // Los .xlsx son ZIP → empiezan con "PK"
    expect(res.body.slice(0, 2).toString()).toBe('PK');
  });

  it('rechaza formato inválido (400)', async () => {
    await request(server())
      .get('/api/v1/reports/export?month=6&year=2026&format=csv')
      .set(auth())
      .expect(400);
  });

  it('requiere autenticación', async () => {
    await request(server()).get('/api/v1/reports/monthly?month=6&year=2026').expect(401);
  });
});
