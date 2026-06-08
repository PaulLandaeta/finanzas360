# Quickstart — Finanzas 360

Guía para levantar el entorno de desarrollo del monorepo. Cumple las puertas de la constitución
(typecheck, lint, pruebas, migraciones).

## Requisitos

- Node.js 20 LTS
- pnpm 9+
- Docker + Docker Compose (PostgreSQL, API y web contenerizados)

## Estructura del monorepo

```text
finanzas360/
├── apps/api      # Backend NestJS + TS (domain/application/infrastructure/presentation)
├── apps/web      # Frontend React + Vite + Ant Design (mobile-first)
└── packages/shared  # Tipos + esquemas Zod compartidos (contratos)
```

## 1. Instalación

```bash
pnpm install
```

## 2. Variables de entorno

Crear `apps/api/.env` (nunca commitear secretos — Principio V):

```env
DATABASE_URL="postgresql://finanzas:finanzas@localhost:5432/finanzas360?schema=public"
JWT_SECRET="<secreto-largo-aleatorio>"
JWT_EXPIRES_IN="15m"
PORT=3000
# Recurrencias (US11/US12/US13): zona horaria y crones de los barridos diarios
APP_TIMEZONE="America/La_Paz"
RECURRING_INCOME_CRON="5 0 * * *"
RECURRING_SERVICE_CRON="10 0 * * *"
RECURRING_DEBT_CRON="15 0 * * *"
```

Frontend `apps/web/.env`:

```env
VITE_API_BASE_URL="http://localhost:3000/api/v1"
```

## 3. Entorno con Docker

```bash
docker compose up -d db        # solo PostgreSQL 16, o
docker compose up --build      # PostgreSQL + API + web (stack completo)
```

Aplicar migraciones y datos base (contra la BD del compose):

```bash
pnpm --filter api prisma migrate dev   # aplica migraciones versionadas
pnpm --filter api prisma db seed       # categorías base / datos demo (opcional)
```

## 4. Desarrollo (sin contenedor de app)

```bash
docker compose up -d db        # solo la base de datos
pnpm --filter api start:dev    # NestJS en http://localhost:3000
pnpm --filter web dev          # Vite en http://localhost:5173
```

## 5. Puertas de calidad (deben pasar antes de fusionar)

```bash
pnpm lint                              # ESLint (todas las apps)
pnpm typecheck                         # tsc --noEmit (strict en todas las apps)
pnpm --filter api test                 # Jest: unit dominio/casos de uso
pnpm --filter api test:e2e             # supertest: e2e HTTP (BD efímera)
pnpm --filter web test                 # Vitest + RTL
pnpm --filter api prisma migrate deploy   # verifica migraciones
```

Las pruebas de integración/e2e usan una PostgreSQL efímera (Testcontainers o servicio Docker en
CI). Los cálculos financieros (interés compuesto, saldos, utilidades, prorrateo, stock) incluyen
casos límite: cero, negativos, redondeo y precisión decimal (Principio III).

## 6. Flujo de verificación rápida (smoke)

1. `POST /api/v1/auth/register` → recibir token.
2. Crear una categoría, un ingreso y un gasto del mes actual.
3. `GET /api/v1/dashboard?month=<m>&year=<y>` → verificar `netBalance = totalIncome − totalExpense`.
4. Crear un préstamo, registrar un pago parcial y confirmar que `pendingBalance` baja.
5. Crear tienda + producto, registrar una venta y confirmar que `currentStock` baja y `profit` se
   calcula; intentar vender más que el stock → `409 CONFLICT`.
6. `GET /api/v1/reports/export?month=<m>&year=<y>&format=pdf` → descargar PDF.

## Mapeo a Clean Architecture (cada app)

- `domain/`: entidades, Value Object `Money` (decimal.js), servicios de dominio (interés, prorrateo)
  y **puertos** (interfaces de repositorios/servicios). **Sin imports de NestJS/Prisma/React ni
  decoradores.**
- `application/`: casos de uso (clases puras) que orquestan el dominio mediante puertos; reciben el
  `userId` autenticado. Sin NestJS.
- `infrastructure/`: adaptadores Prisma (implementan los puertos vía `PrismaService`), auth
  (argon2/jwt), export (pdfmake/exceljs), auditoría, y **módulos NestJS** que registran y cablean
  puertos → adaptadores.
- `presentation/`: backend → controladores NestJS, DTOs (`class-validator`), guards (JWT), pipes de
  validación, `main.ts`; frontend → componentes/páginas con **Ant Design**, layouts responsive
  (`Row`/`Col` `xs/sm/md`), hooks (TanStack Query) y charts (`@ant-design/charts`).

## Docker — artefactos

- `apps/api/Dockerfile`: build multi-stage (instala deps → compila NestJS → imagen Node slim de
  runtime).
- `apps/web/Dockerfile`: build Vite → estáticos servidos por nginx.
- `docker-compose.yml`: servicios `db` (PostgreSQL 16), `api` y `web`; parametrizados por variables
  de entorno; ningún secreto horneado en la imagen.
