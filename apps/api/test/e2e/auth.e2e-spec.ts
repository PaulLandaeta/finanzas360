import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/presentation/common/domain-exception.filter';

const A = { name: 'Usuario A', email: 'e2e-a@finanzas360.test', password: 'password-A1' };
const B = { name: 'Usuario B', email: 'e2e-b@finanzas360.test', password: 'password-B1' };

describe('Auth + aislamiento multi-tenant (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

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
    await prisma.user.deleteMany({ where: { email: { in: [A.email, B.email] } } });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [A.email, B.email] } } });
    await app.close();
  });

  const server = (): ReturnType<INestApplication['getHttpServer']> => app.getHttpServer();

  it('registra un usuario y devuelve token sin exponer passwordHash', async () => {
    const res = await request(server()).post('/api/v1/auth/register').send(A).expect(201);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user.email).toBe(A.email);
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rechaza email duplicado con 409 CONFLICT', async () => {
    const res = await request(server()).post('/api/v1/auth/register').send(A).expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('rechaza credenciales inválidas con 401', async () => {
    const res = await request(server())
      .post('/api/v1/auth/login')
      .send({ email: A.email, password: 'wrong' })
      .expect(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rechaza entrada inválida con 400 VALIDATION_ERROR', async () => {
    const res = await request(server())
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: '123' })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('exige autenticación en /auth/me (401 sin token)', async () => {
    await request(server()).get('/api/v1/auth/me').expect(401);
  });

  it('devuelve el usuario autenticado en /auth/me', async () => {
    const login = await request(server())
      .post('/api/v1/auth/login')
      .send({ email: A.email, password: A.password })
      .expect(200);
    const res = await request(server())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`)
      .expect(200);
    expect(res.body.email).toBe(A.email);
  });

  it('aísla datos entre usuarios: B no ve las categorías de A', async () => {
    const tokenA = (
      await request(server()).post('/api/v1/auth/login').send({ email: A.email, password: A.password })
    ).body.token as string;
    const tokenB = (await request(server()).post('/api/v1/auth/register').send(B)).body
      .token as string;

    const created = await request(server())
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Sueldo', kind: 'INCOME' })
      .expect(201);
    const categoryId = created.body.id as string;

    const listB = await request(server())
      .get('/api/v1/categories')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);
    expect(listB.body.find((c: { id: string }) => c.id === categoryId)).toBeUndefined();

    // B no puede modificar la categoría de A (no pertenece → 404).
    await request(server())
      .put(`/api/v1/categories/${categoryId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Hack' })
      .expect(404);
  });
});
