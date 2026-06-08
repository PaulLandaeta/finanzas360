# Finanzas 360

Gestión financiera personal y de emprendimientos (multi-tenant). Monorepo TypeScript.

- **Backend**: `apps/api` — NestJS + Prisma + PostgreSQL (Clean Architecture por capas).
- **Frontend**: `apps/web` — React + Vite + Ant Design (mobile-first).
- **Compartido**: `packages/shared` — tipos y esquemas Zod (contratos front/back).
- **Deploy**: Docker (`docker-compose.yml`, Dockerfiles por app).

Especificación y diseño: [`specs/001-finanzas-360-mvp/`](./specs/001-finanzas-360-mvp/)
(spec, plan, research, data-model, contracts, tasks). Guía de arranque:
[`quickstart.md`](./specs/001-finanzas-360-mvp/quickstart.md).

## Funcionalidades (MVP)

Autenticación multi-tenant (JWT, argon2) y, con aislamiento por usuario:

1. Ingresos (por fuente/naturaleza, estado recibido/pendiente).
2. Gastos (por categoría, tipo, emprendimiento, método de pago).
3. Dashboard (balance neto del periodo, ingresos por naturaleza/fuente, gastos por categoría).
4. Préstamos (interés fijo o porcentual compuesto, pagos, saldo, refinanciación, vencidos).
5. Emprendimientos (ingresos/gastos y utilidad por negocio, comparación).
6. Tiendas (productos, stock, ventas con descuento atómico, utilidad por tienda, stock bajo).
7. Suscripciones (gasto mensual prorrateado, próximos pagos, pausar/cancelar).
8. Servicios del hogar (pagos, próximos vencimientos, marcar pagado, histórico).
9. Gastos en la hija (total mensual, evolución, desglose por categoría).
10. Reportes (mensual consolidado, comparativo de tendencias, exportación PDF y Excel).

## Arquitectura

Clean Architecture por capas, con NestJS confinado a presentación/infraestructura:

```
domain/          entidades + value objects (Money) + puertos (interfaces) — TypeScript puro
application/     casos de uso (clases puras, sin decoradores Nest)
infrastructure/  adaptadores: Prisma (repos), argon2, exportadores PDF/Excel, audit log
presentation/    controllers, DTOs (class-validator), guards, módulos (DI por factory)
```

- **Dinero** siempre como `Decimal`/`NUMERIC` vía el value object `Money` (decimal.js, ROUND_HALF_UP, 2 decimales) — nunca float.
- **Aislamiento**: el `userId` proviene siempre del JWT (nunca del body); los repos filtran por `userId` (deny-by-default).
- **Auditoría**: `AuditLog` append-only en toda mutación de dinero.
- **Recálculo**: totales/saldos/utilidades se recalculan desde los registros en cada lectura (nunca se persisten agregados).
- **Seguridad**: helmet, rate limiting (`@nestjs/throttler`), validación/sanitización en el límite, secretos solo por variables de entorno.

## Setup con Docker (todo el stack)

```bash
cp .env.example .env 2>/dev/null || true   # configura DATABASE_URL, JWT_SECRET, etc.
docker compose up -d --build                # db + api (:3000) + web (:8080)
```

Migraciones y datos demo:

```bash
docker compose exec api node node_modules/.bin/prisma migrate deploy
docker compose exec api pnpm prisma:seed     # usuario demo@finanzas360.test / demo1234
```

## Desarrollo local

```bash
pnpm install                  # instalar dependencias del workspace
docker compose up -d db       # solo PostgreSQL local
pnpm --filter @finanzas360/shared build
pnpm --filter @finanzas360/api prisma:migrate   # migraciones (requiere DB)
pnpm --filter @finanzas360/api prisma:seed      # datos demo (opcional)
pnpm --filter @finanzas360/api start:dev        # API en :3000
pnpm --filter @finanzas360/web dev              # Web en :5173
```

## Puertas de calidad

```bash
pnpm lint && pnpm typecheck && pnpm test        # lint + tipos + unit (api Jest, web Vitest)
pnpm --filter @finanzas360/api test:e2e         # e2e + integración (requiere DB)
```

CI en [`.github/workflows/ci.yml`](./.github/workflows/ci.yml). Estado del avance en
[`tasks.md`](./specs/001-finanzas-360-mvp/tasks.md).
