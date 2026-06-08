---
description: "Task list for Finanzas 360 MVP implementation"
---

# Tasks: Finanzas 360 — Gestión Financiera Personal y de Emprendimientos

**Input**: Design documents from `/specs/001-finanzas-360-mvp/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/openapi.yaml

**Tests**: INCLUDED. La constitución (Principio III) y las Assumptions de la spec exigen pruebas
automatizadas para reglas de negocio y cálculos financieros (saldos, interés, utilidades, totales,
prorrateo, stock) con casos límite (cero, negativos, redondeo, precisión decimal).

**Organization**: Tareas agrupadas por historia de usuario (US1–US10) para implementación y prueba
independiente. Stack: monorepo pnpm — backend NestJS + Prisma + PostgreSQL, frontend React + Vite +
Ant Design, Docker. Clean Architecture por capas (NestJS confinado a presentation/infrastructure;
dominio y casos de uso son clases puras).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (distintos archivos, sin dependencias pendientes)
- **[Story]**: Historia de usuario a la que pertenece (US1–US10)
- Cada tarea incluye ruta de archivo exacta

## Path Conventions (monorepo)

- Backend: `apps/api/src/{domain,application,infrastructure,presentation}/`, pruebas en `apps/api/test/`
- Frontend: `apps/web/src/{domain,application,infrastructure,presentation}/`, pruebas en `apps/web/tests/`
- Contratos compartidos: `packages/shared/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialización del monorepo, apps, contenedores y tooling.

- [x] T001 Create monorepo structure (`apps/api`, `apps/web`, `packages/shared`) per plan.md
- [x] T002 [P] Initialize pnpm workspace (`package.json`, `pnpm-workspace.yaml`) with root scripts (lint, typecheck, test)
- [x] T003 [P] Scaffold NestJS app in `apps/api` with `tsconfig` `strict: true` and `apps/api/src/main.ts`
- [x] T004 [P] Scaffold React+Vite+TS app in `apps/web` with `strict: true`; install `antd` + `@ant-design/charts` in `apps/web/package.json`
- [x] T005 [P] Initialize `packages/shared` (tsconfig, build, exports) for shared types + Zod
- [x] T006 [P] Configure ESLint + Prettier across workspace in `.eslintrc`/`.prettierrc` (ban `any`)
- [x] T007 [P] Initialize Prisma in `apps/api/prisma/schema.prisma` (datasource PostgreSQL, generator client)
- [x] T008 [P] Create `apps/api/Dockerfile` (multi-stage Node build for NestJS)
- [x] T009 [P] Create `apps/web/Dockerfile` (Vite build → nginx static serve)
- [x] T010 Create `docker-compose.yml` (services: `db` PostgreSQL 16, `api`, `web`) at repo root
- [x] T011 [P] Setup `@nestjs/config` env loading + `apps/api/.env.example` (DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, PORT)
- [x] T012 [P] Configure Jest in `apps/api` and Vitest+RTL in `apps/web` (test scripts + config files)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Núcleo compartido que DEBE existir antes de cualquier historia: precisión monetaria,
esquema de datos, auth, aislamiento multi-tenant, validación, auditoría, categorías y shell del front.

**⚠️ CRITICAL**: Ninguna historia puede comenzar hasta completar esta fase.

### Dominio compartido y contratos

- [x] T013 [P] Implement `Money` value object (decimal.js, redondeo half-up 2 dec) in `apps/api/src/domain/shared/money.ts`
- [x] T014 [P] Unit tests for `Money` (cero, negativos, redondeo, precisión) in `apps/api/test/unit/shared/money.spec.ts`
- [x] T015 [P] Implement period/date helpers (pertenencia por fecha registrada, límites mes/año) in `apps/api/src/domain/shared/period.ts` + tests
- [x] T016 [P] Define shared enums (IncomeSource, ExpenseType, LoanStatus, …) in `packages/shared/src/enums.ts`
- [x] T017 [P] Define shared base Zod schemas (Money string, pagination, error envelope) in `packages/shared/src/schemas/common.ts`

### Persistencia (PostgreSQL + Prisma)

- [x] T018 Define complete Prisma schema (all entities, enums, relations) per data-model.md in `apps/api/prisma/schema.prisma`
- [x] T019 Add DB integrity (NUMERIC(14,2) for money, `CHECK` amount/stock ≥ 0, UNIQUE email, FKs) to schema/migration in `apps/api/prisma/schema.prisma`
- [x] T020 Generate and apply initial migration in `apps/api/prisma/migrations/`
- [x] T021 [P] Implement `PrismaService` adapter in `apps/api/src/infrastructure/prisma/prisma.service.ts`

### Autenticación, autorización y aislamiento (FR-001/002/003/047, Principio V)

- [x] T022 [P] Define `User` entity + `UserRepository` port in `apps/api/src/domain/auth/`
- [x] T023 [P] Implement argon2 `PasswordHasher` adapter in `apps/api/src/infrastructure/auth/password-hasher.ts`
- [x] T024 Implement `RegisterUser` + `LoginUser` use cases (pure classes) in `apps/api/src/application/use-cases/auth/`
- [x] T025 Implement Prisma `UserRepository` adapter in `apps/api/src/infrastructure/prisma/user.repository.ts`
- [x] T026 Setup `@nestjs/jwt` + Passport JWT strategy + `JwtAuthGuard` in `apps/api/src/presentation/auth/`
- [x] T027 Implement Auth controller (`/auth/register`, `/auth/login`, `/auth/me`) + DTOs (`class-validator`) in `apps/api/src/presentation/auth/auth.controller.ts`
- [x] T028 [P] Implement `@CurrentUser` decorator + ownership enforcement helper (deny-by-default) in `apps/api/src/presentation/common/`
- [x] T029 Configure global `ValidationPipe` + exception filter (uniform `{error:{code,message,details}}`) in `apps/api/src/main.ts` + `apps/api/src/presentation/common/`
- [x] T030 [P] Implement `AuditLog` port + Prisma adapter + transactional audit helper in `apps/api/src/infrastructure/audit/`
- [x] T031 [P] Setup pino logging in `apps/api/src/infrastructure/logging/`
- [x] T032 [P] e2e tests: register/login/me + multi-tenant isolation (401/404) in `apps/api/test/e2e/auth.e2e-spec.ts`

### Categorías (FR-013, compartido por US1/US2)

- [x] T033 [P] Define `Category` entity + `CategoryRepository` port in `apps/api/src/domain/category/`
- [x] T034 Implement Category CRUD use cases + Prisma repo in `apps/api/src/application/use-cases/category/` and `apps/api/src/infrastructure/prisma/category.repository.ts`
- [x] T035 Implement Category controller + DTOs (`/categories`) in `apps/api/src/presentation/category/category.controller.ts`

### Frontend foundational (mobile-first con Ant Design)

- [x] T036 [P] Build app shell + antd `Layout` (responsive `xs/sm/md`, colapsable, táctil) in `apps/web/src/presentation/layouts/AppLayout.tsx`
- [x] T037 [P] Setup React Router with protected routes in `apps/web/src/presentation/routes.tsx`
- [x] T038 [P] Implement HTTP client adapter with JWT injection in `apps/web/src/infrastructure/api/client.ts`
- [x] T039 [P] Setup TanStack Query provider + auth/session context in `apps/web/src/application/providers/`
- [x] T040 [P] Build Login + Register pages (antd `Form`) in `apps/web/src/presentation/pages/auth/`
- [x] T041 [P] Build shared UI helpers: BOB money formatter + month/year period selector in `apps/web/src/presentation/components/`
- [x] T042 [P] Build Categories management page (antd) in `apps/web/src/presentation/pages/categories/`

**Checkpoint**: Foundation lista — autenticación, esquema, aislamiento, categorías y shell del front operativos. Las historias pueden comenzar.

---

## Phase 3: User Story 1 - Registrar y consultar ingresos (Priority: P1) 🎯 MVP

**Goal**: Registrar ingresos (fecha, fuente, categoría, monto, método, estado) y consultar el total por periodo con filtros.

**Independent Test**: Crear ingresos de varias fuentes en un mes, filtrar por fuente/categoría/mes/estado y verificar el total correcto.

### Tests for User Story 1 ⚠️

- [x] T043 [P] [US1] Unit tests: total de ingresos por periodo + filtros + marcar recibido in `apps/api/test/unit/income/income-usecases.spec.ts`
- [x] T044 [P] [US1] e2e tests: `/incomes` CRUD + `/receive` + filtros + aislamiento in `apps/api/test/e2e/incomes.e2e-spec.ts`

### Implementation for User Story 1

- [x] T045 [P] [US1] Define `Income` entity + `IncomeRepository` port in `apps/api/src/domain/income/`
- [x] T046 [US1] Implement Income use cases (create/update/delete/list+filter/markReceived/periodTotal) in `apps/api/src/application/use-cases/income/`
- [x] T047 [US1] Implement Prisma `IncomeRepository` adapter (filtros, agregación total) in `apps/api/src/infrastructure/prisma/income.repository.ts`
- [x] T048 [P] [US1] Define Income DTOs + Zod contract (request/response) in `apps/api/src/presentation/income/dto/` and `packages/shared/src/schemas/income.ts`
- [x] T049 [US1] Implement Income controller (`/incomes`, `/incomes/:id`, `/incomes/:id/receive`) + audit on mutations in `apps/api/src/presentation/income/income.controller.ts`
- [x] T050 [P] [US1] Frontend: income API hooks (TanStack Query) in `apps/web/src/application/hooks/useIncomes.ts`
- [x] T051 [US1] Frontend: incomes list page (antd `Table` + filtros fuente/categoría/mes/estado + total) in `apps/web/src/presentation/pages/incomes/IncomesPage.tsx`
- [x] T052 [US1] Frontend: income create/edit form (antd) + delete + marcar recibido in `apps/web/src/presentation/pages/incomes/IncomeForm.tsx`

**Checkpoint**: US1 funcional e independientemente testeable (MVP base de ingresos).

---

## Phase 4: User Story 2 - Registrar y clasificar gastos (Priority: P1)

**Goal**: Registrar gastos clasificados por categoría/subcategoría y tipo (personal/familiar/negocio), con asociación opcional a emprendimiento, y total por categoría.

**Independent Test**: Registrar gastos en varias categorías/tipos, filtrar por mes/categoría/tipo y verificar total por categoría correcto.

### Tests for User Story 2 ⚠️

- [x] T053 [P] [US2] Unit tests: total por categoría + filtros + recálculo al editar/eliminar in `apps/api/test/unit/expense/expense-usecases.spec.ts`
- [x] T054 [P] [US2] e2e tests: `/expenses` CRUD + filtros + asociación a emprendimiento in `apps/api/test/e2e/expenses.e2e-spec.ts`

### Implementation for User Story 2

- [x] T055 [P] [US2] Define `Expense` entity + `ExpenseRepository` port in `apps/api/src/domain/expense/`
- [x] T056 [US2] Implement Expense use cases (create/update/delete/list+filter/totalsByCategory) in `apps/api/src/application/use-cases/expense/`
- [x] T057 [US2] Implement Prisma `ExpenseRepository` adapter (filtros, agregación por categoría) in `apps/api/src/infrastructure/prisma/expense.repository.ts`
- [x] T058 [P] [US2] Define Expense DTOs + Zod contract in `apps/api/src/presentation/expense/dto/` and `packages/shared/src/schemas/expense.ts`
- [x] T059 [US2] Implement Expense controller (`/expenses`, `/expenses/:id`) + audit on mutations in `apps/api/src/presentation/expense/expense.controller.ts`
- [x] T060 [P] [US2] Frontend: expense API hooks (TanStack Query) in `apps/web/src/application/hooks/useExpenses.ts`
- [x] T061 [US2] Frontend: expenses list page (antd `Table` + filtros mes/categoría/tipo + totales por categoría) in `apps/web/src/presentation/pages/expenses/ExpensesPage.tsx`
- [x] T062 [US2] Frontend: expense create/edit form (antd, tipo + emprendimiento opcional) in `apps/web/src/presentation/pages/expenses/ExpenseForm.tsx`

**Checkpoint**: US1 y US2 funcionan independientemente (fotografía financiera básica).

---

## Phase 5: User Story 3 - Ver dashboard financiero mensual (Priority: P1)

**Goal**: Resumen del mes: ingresos, gastos, balance neto, ingresos por fuente/naturaleza, gastos por categoría, emprendimientos rentables, total prestado/por cobrar, próximos servicios y suscripciones.

**Independent Test**: Con ingresos/gastos cargados, abrir dashboard, cambiar mes/año y verificar que todos los indicadores recalculan para el periodo.

### Tests for User Story 3 ⚠️

- [x] T063 [P] [US3] Unit tests: agregación dashboard (balance neto, naturaleza personal/laboral/negocio derivada de fuente) in `apps/api/test/unit/dashboard/dashboard.spec.ts`
- [x] T064 [P] [US3] e2e tests: `/dashboard?month&year` totales y desgloses + periodo vacío (ceros) in `apps/api/test/e2e/dashboard.e2e-spec.ts`

### Implementation for User Story 3

- [x] T065 [P] [US3] Implement income-nature mapping helper (fuente→personal/laboral/negocio) in `apps/api/src/domain/dashboard/income-nature.ts`
- [x] T066 [US3] Implement `GetDashboard` use case (orquesta ingresos/gastos/préstamos/servicios/suscripciones por periodo) in `apps/api/src/application/use-cases/dashboard/get-dashboard.ts`
- [x] T067 [US3] Implement Dashboard controller (`/dashboard`) + Zod response in `apps/api/src/presentation/dashboard/dashboard.controller.ts` and `packages/shared/src/schemas/dashboard.ts`
- [x] T068 [P] [US3] Frontend: dashboard API hook in `apps/web/src/application/hooks/useDashboard.ts`
- [x] T069 [US3] Frontend: dashboard page con tarjetas + charts (`@ant-design/charts`) y selector de periodo in `apps/web/src/presentation/pages/dashboard/DashboardPage.tsx`
- [x] T070 [US3] Frontend: estado vacío legible (ceros) y diferenciación personal/laboral/negocio in `apps/web/src/presentation/pages/dashboard/`

**Checkpoint**: US1–US3 completas — núcleo de valor (balance del mes en una vista) entregable.

---

## Phase 6: User Story 4 - Gestionar préstamos y sus pagos (Priority: P2)

**Goal**: Registrar préstamos, pagos parciales, saldo pendiente, interés esperado (compuesto mensual/fijo), vencidos, total por cobrar y refinanciamiento.

**Independent Test**: Crear préstamo, registrar pagos parciales y verificar que el saldo baja y se marca "pagado" al llegar a cero; comprobar interés esperado y vencidos.

### Tests for User Story 4 ⚠️

- [x] T071 [P] [US4] Unit tests: interés compuesto mensual + fijo, casos límite (tasa 0, mismas fechas, redondeo) in `apps/api/test/unit/loan/interest.spec.ts`
- [x] T072 [P] [US4] Unit tests: saldo pendiente, transición a PAGADO, OVERDUE derivado, pago > saldo rechazado in `apps/api/test/unit/loan/loan-usecases.spec.ts`
- [x] T073 [P] [US4] e2e tests: `/loans` + `/payments` + `/refinance` + `/summary` in `apps/api/test/e2e/loans.e2e-spec.ts`

### Implementation for User Story 4

- [x] T074 [P] [US4] Define `Loan` + `LoanPayment` entities + `LoanRepository` port in `apps/api/src/domain/loan/`
- [x] T075 [P] [US4] Implement interest domain service (compuesto mensual + fijo, FR-026) in `apps/api/src/domain/loan/interest.service.ts`
- [x] T076 [US4] Implement Loan use cases (create/update/list, addPayment, computeBalance/status, summary) in `apps/api/src/application/use-cases/loan/`
- [x] T077 [US4] Implement `RefinanceLoan` use case (cierra REFINANCED, crea nuevo con saldo capital + `refinancedFromId`, transaccional) in `apps/api/src/application/use-cases/loan/refinance-loan.ts`
- [x] T078 [US4] Implement Prisma `LoanRepository` adapter (préstamo + pagos, transacciones) in `apps/api/src/infrastructure/prisma/loan.repository.ts`
- [x] T079 [US4] Implement Loan controller (`/loans`, `/loans/:id/payments`, `/loans/:id/refinance`, `/loans/summary`) + audit in `apps/api/src/presentation/loan/loan.controller.ts` + DTOs/Zod
- [x] T080 [P] [US4] Frontend: loan API hooks in `apps/web/src/application/hooks/useLoans.ts`
- [x] T081 [US4] Frontend: loans list + detail (saldo, interés esperado, vencidos, pagos) in `apps/web/src/presentation/pages/loans/LoansPage.tsx`
- [x] T082 [US4] Frontend: forms para crear préstamo, registrar pago y refinanciar (antd) in `apps/web/src/presentation/pages/loans/`

**Checkpoint**: US4 funcional e independiente.

---

## Phase 7: User Story 5 - Gestionar emprendimientos y su utilidad (Priority: P2)

**Goal**: Administrar emprendimientos, asociar ingresos/gastos y calcular/comparar utilidad por periodo.

**Independent Test**: Crear dos emprendimientos, asociar ingresos/gastos y verificar utilidad (ingresos−gastos) y comparación correctas.

### Tests for User Story 5 ⚠️

- [x] T083 [P] [US5] Unit tests: utilidad por emprendimiento + comparación (mayor utilidad) in `apps/api/test/unit/business/business.spec.ts`
- [x] T084 [P] [US5] e2e tests: `/businesses` CRUD + `/summary` + `/comparison` + eliminación con dependencias (409) in `apps/api/test/e2e/businesses.e2e-spec.ts`

### Implementation for User Story 5

- [x] T085 [P] [US5] Define `Business` entity + `BusinessRepository` port in `apps/api/src/domain/business/`
- [x] T086 [US5] Implement Business use cases (CRUD, summary por periodo, comparison) in `apps/api/src/application/use-cases/business/`
- [x] T087 [US5] Implement Prisma `BusinessRepository` adapter (agregación ingresos/gastos asociados) + bloqueo de borrado con dependencias in `apps/api/src/infrastructure/prisma/business.repository.ts`
- [x] T088 [US5] Implement Business controller (`/businesses`, `/summary`, `/comparison`) + DTOs/Zod in `apps/api/src/presentation/business/business.controller.ts`
- [x] T089 [P] [US5] Frontend: business API hooks in `apps/web/src/application/hooks/useBusinesses.ts`
- [x] T090 [US5] Frontend: businesses list + detail (utilidad) + comparación (chart) in `apps/web/src/presentation/pages/businesses/`

**Checkpoint**: US5 funcional; ingresos/gastos ahora asociables y comparables por emprendimiento.

---

## Phase 8: User Story 6 - Gestionar tiendas, productos y ventas (Priority: P2)

**Goal**: Administrar tiendas, productos con stock, ventas que descuentan stock automáticamente, utilidad por venta/tienda y alerta de stock bajo.

**Independent Test**: Crear tienda + producto con stock, registrar venta y verificar descuento de stock, cálculo de utilidad y alerta de stock bajo; venta sin stock se rechaza.

### Tests for User Story 6 ⚠️

- [x] T091 [P] [US6] Unit tests: utilidad por venta/tienda + flag stock bajo in `apps/api/test/unit/store/store.spec.ts`
- [x] T092 [P] [US6] Unit/integration tests: venta descuenta stock transaccional; stock insuficiente rechaza (409) in `apps/api/test/unit/store/sale.spec.ts`
- [x] T093 [P] [US6] e2e tests: `/stores` + `/products` + `/sales` + `/comparison` in `apps/api/test/e2e/stores.e2e-spec.ts`

### Implementation for User Story 6

- [x] T094 [P] [US6] Define `Store`, `Product`, `Sale` entities + repository ports in `apps/api/src/domain/store/`
- [x] T095 [US6] Implement Store/Product use cases (CRUD, lowStock flag) in `apps/api/src/application/use-cases/store/`
- [x] T096 [US6] Implement `RegisterSale` use case (valida stock, descuenta transaccional, calcula utilidad, copia unitPrice/unitCost) in `apps/api/src/application/use-cases/store/register-sale.ts`
- [x] T097 [US6] Implement Store comparison use case (utilidad por tienda) in `apps/api/src/application/use-cases/store/store-comparison.ts`
- [x] T098 [US6] Implement Prisma adapters (Store/Product/Sale) with transactional stock update in `apps/api/src/infrastructure/prisma/store.repository.ts`
- [x] T099 [US6] Implement Store controller (`/stores`, `/stores/:id/products`, `/stores/:id/sales`, `/stores/comparison`) + audit on sales in `apps/api/src/presentation/store/store.controller.ts` + DTOs/Zod
- [x] T100 [P] [US6] Frontend: store/product/sale API hooks in `apps/web/src/application/hooks/useStores.ts`
- [x] T101 [US6] Frontend: stores + products page (antd, alerta stock bajo) in `apps/web/src/presentation/pages/stores/StoresPage.tsx`
- [x] T102 [US6] Frontend: register sale form con validación de stock (mensaje claro en 409) in `apps/web/src/presentation/pages/stores/SaleForm.tsx`
- [x] T103 [US6] Frontend: comparación de utilidad entre tiendas (chart) in `apps/web/src/presentation/pages/stores/StoreComparison.tsx`

**Checkpoint**: US6 funcional e independiente (control operativo de tiendas).

---

## Phase 9: User Story 7 - Gestionar suscripciones recurrentes (Priority: P3)

**Goal**: Registrar suscripciones, calcular gasto mensual total (prorrateo), próximos vencimientos y cancelar/pausar.

**Independent Test**: Registrar suscripciones de distintas frecuencias, verificar gasto mensual total y próximos vencimientos; cancelar una y confirmar que deja de contar.

### Tests for User Story 7 ⚠️

- [x] T104 [P] [US7] Unit tests: prorrateo mensual (MONTHLY/ANNUAL/WEEKLY) + solo activas + redondeo in `apps/api/test/unit/subscription/subscription.spec.ts`
- [x] T105 [P] [US7] e2e tests: `/subscriptions` CRUD + cancelar/pausar + `/summary` in `apps/api/test/e2e/subscriptions.e2e-spec.ts`

### Implementation for User Story 7

- [x] T106 [P] [US7] Define `Subscription` entity + repository port + monthly-cost domain helper in `apps/api/src/domain/subscription/`
- [x] T107 [US7] Implement Subscription use cases (CRUD, cancel/pause, monthly summary + upcoming) in `apps/api/src/application/use-cases/subscription/`
- [x] T108 [US7] Implement Prisma `SubscriptionRepository` adapter in `apps/api/src/infrastructure/prisma/subscription.repository.ts`
- [x] T109 [US7] Implement Subscription controller (`/subscriptions`, `/subscriptions/:id`, `/subscriptions/summary`) + DTOs/Zod in `apps/api/src/presentation/subscription/subscription.controller.ts`
- [x] T110 [P] [US7] Frontend: subscription API hooks in `apps/web/src/application/hooks/useSubscriptions.ts`
- [x] T111 [US7] Frontend: subscriptions page (gasto mensual total, próximos, cancelar/pausar) in `apps/web/src/presentation/pages/subscriptions/SubscriptionsPage.tsx`

**Checkpoint**: US7 funcional e independiente.

---

## Phase 10: User Story 8 - Gestionar servicios del hogar (Priority: P3)

**Goal**: Registrar servicios del hogar y sus pagos, ver próximos pagos, marcar pagado y consultar histórico por servicio.

**Independent Test**: Registrar pagos de varios servicios, marcar uno como pagado y verificar próximos pagos e histórico por servicio.

### Tests for User Story 8 ⚠️

- [x] T112 [P] [US8] Unit tests: próximos pagos (PENDING por dueDate) + transición a PAGADO con paidDate in `apps/api/test/unit/service/service.spec.ts`
- [x] T113 [P] [US8] e2e tests: `/services` + `/services/:id/payments` + `/payments/:id/pay` in `apps/api/test/e2e/services.e2e-spec.ts`

### Implementation for User Story 8

- [x] T114 [P] [US8] Define `HouseholdService` + `ServicePayment` entities + repository port in `apps/api/src/domain/service/`
- [x] T115 [US8] Implement Service use cases (CRUD servicio, registrar pago, marcar pagado, próximos, histórico) in `apps/api/src/application/use-cases/service/`
- [x] T116 [US8] Implement Prisma `ServiceRepository` adapter in `apps/api/src/infrastructure/prisma/service.repository.ts`
- [x] T117 [US8] Implement Service controller (`/services`, `/services/:id/payments`, `/services/payments/:id/pay`) + DTOs/Zod in `apps/api/src/presentation/service/service.controller.ts`
- [x] T118 [P] [US8] Frontend: service API hooks in `apps/web/src/application/hooks/useServices.ts`
- [x] T119 [US8] Frontend: services page (próximos pagos, marcar pagado, histórico por servicio) in `apps/web/src/presentation/pages/services/ServicesPage.tsx`

**Checkpoint**: US8 funcional e independiente.

---

## Phase 11: User Story 9 - Diferenciar y analizar gastos de la hija (Priority: P3)

**Goal**: Clasificar gastos como de la hija por categoría, diferenciarlos de gastos generales y analizar evolución mensual. (Extiende US2.)

**Independent Test**: Registrar gastos de la hija en varias categorías/meses y verificar que total mensual y evolución se muestran separados de los generales.

### Tests for User Story 9 ⚠️

- [x] T120 [P] [US9] Unit tests: total mensual de gastos de la hija + evolución (filtro `forDaughter`) in `apps/api/test/unit/expense/daughter.spec.ts`
- [x] T121 [P] [US9] e2e tests: filtro `forDaughter` y resumen mensual/evolución in `apps/api/test/e2e/daughter-expenses.e2e-spec.ts`

### Implementation for User Story 9

- [x] T122 [US9] Implement `DaughterExpensesSummary` use case (total mensual + evolución por categoría) in `apps/api/src/application/use-cases/expense/daughter-summary.ts`
- [x] T123 [US9] Add `forDaughter` filter + summary endpoint to Expense controller in `apps/api/src/presentation/expense/expense.controller.ts`
- [x] T124 [US9] Frontend: marcar gasto como de la hija en el form de gasto (antd switch + categoría) in `apps/web/src/presentation/pages/expenses/ExpenseForm.tsx`
- [x] T125 [US9] Frontend: daughter expenses analysis page (total mensual + evolución chart) in `apps/web/src/presentation/pages/expenses/DaughterExpensesPage.tsx`

**Checkpoint**: US9 funcional, diferenciada de gastos generales.

---

## Phase 12: User Story 10 - Generar reportes financieros mensuales (Priority: P3)

**Goal**: Reporte mensual consolidado (balance, ingresos por fuente, gastos por categoría, utilidad por emprendimiento/tienda, préstamos, suscripciones), comparativo entre periodos y exportación a PDF/Excel.

**Independent Test**: Con datos cargados, generar cada reporte, verificar que las cifras coinciden con los módulos de origen y exportar a PDF y Excel.

### Tests for User Story 10 ⚠️

- [x] T126 [P] [US10] Unit tests: consolidación de reporte mensual + comparativo de tendencias in `apps/api/test/unit/report/report.spec.ts`
- [x] T127 [P] [US10] e2e tests: `/reports/monthly`, `/reports/comparison`, `/reports/export?format=pdf|xlsx` (content-type) in `apps/api/test/e2e/reports.e2e-spec.ts`

### Implementation for User Story 10

- [x] T128 [P] [US10] Implement `GetMonthlyReport` + `GetComparison` use cases (reutiliza agregaciones de ingresos/gastos/negocios/tiendas/préstamos/suscripciones) in `apps/api/src/application/use-cases/report/`
- [x] T129 [P] [US10] Define export ports + implement PDF adapter (pdfmake) in `apps/api/src/infrastructure/export/pdf-report.exporter.ts`
- [x] T130 [P] [US10] Implement Excel adapter (exceljs) in `apps/api/src/infrastructure/export/xlsx-report.exporter.ts`
- [x] T131 [US10] Implement Report controller (`/reports/monthly`, `/reports/comparison`, `/reports/export`) + DTOs/Zod in `apps/api/src/presentation/report/report.controller.ts`
- [x] T132 [P] [US10] Frontend: report API hooks + download handling in `apps/web/src/application/hooks/useReports.ts`
- [x] T133 [US10] Frontend: monthly report page (tablas + charts) in `apps/web/src/presentation/pages/reports/ReportPage.tsx`
- [x] T134 [US10] Frontend: comparativo mensual (tendencias chart) in `apps/web/src/presentation/pages/reports/ComparisonPage.tsx`
- [x] T135 [US10] Frontend: botones de exportación PDF/Excel in `apps/web/src/presentation/pages/reports/`

**Checkpoint**: Todas las historias (US1–US10) funcionales e independientes.

---

## Phase 12b: User Story 11 - Automatizar ingresos recurrentes (Priority: P3)

**Purpose**: Plantillas de ingreso recurrente que autogeneran `Income` en estado `PENDING` mediante
cron diario. Diseño en `extensions/recurring-income.md` (FR-049–FR-056).

### Tests for User Story 11 ⚠️

- [x] T145 [P] [US11] Unit tests de `RecurrenceRule.computeNextRunDate` (MONTHLY/WEEKLY/ANNUAL; clamping 31→fin de mes, 29-feb no bisiesto; endDate) in `apps/api/test/unit/recurring-income/recurrence-rule.spec.ts`
- [x] T146 [P] [US11] Unit tests de `GenerateDueRecurringIncomes` con `Clock` fijo (corrida normal, catch-up N periodos, idempotencia doble-corrida, PAUSED/CANCELLED/endDate, AuditLog) in `apps/api/test/unit/recurring-income/generate.spec.ts`
- [x] T147 [P] [US11] e2e tests: `/recurring-incomes` CRUD + pause/resume/cancel + `/generated` + aislamiento multi-tenant in `apps/api/test/e2e/recurring-incomes.e2e-spec.ts`

### Implementation for User Story 11

- [x] T148 [US11] Prisma: modelo `RecurringIncome`, FK `Income.recurringIncomeId`, índices y `UNIQUE (recurringIncomeId, date)` + migración versionada in `apps/api/prisma/`
- [x] T149 [P] [US11] Shared: tipos `RecurringIncome` + DTOs Zod (reuso `SubscriptionFrequency`/`SubscriptionStatus`) in `packages/shared/src/schemas/recurring-income.ts`
- [x] T150 [P] [US11] Domain: entidad `RecurringIncome` + VO `RecurrenceRule` + puertos `RecurringIncomeRepository` y `Clock` in `apps/api/src/domain/recurring-income/`
- [x] T151 [US11] Application: casos de uso (create/update/pause/resume/cancel/list/listGenerated + `GenerateDueRecurringIncomes`) in `apps/api/src/application/use-cases/recurring-income/`
- [x] T152 [US11] Infrastructure: `RecurringIncomeRepository` Prisma, `SystemClock`, y `RecurringIncomeScheduler` con `@Cron` (`@nestjs/schedule`, `APP_TIMEZONE`/`RECURRING_INCOME_CRON`) que invoca el caso de uso in `apps/api/src/infrastructure/`
- [x] T153 [US11] Presentation: `RecurringIncomeController` (`/recurring-incomes`, `/:id`, `/pause`, `/resume`, `/generated`) + DTOs/Zod + AuditLog en generación in `apps/api/src/presentation/recurring-income/`
- [x] T154 [P] [US11] Frontend: hooks de API in `apps/web/src/application/hooks/useRecurringIncomes.ts`
- [x] T155 [US11] Frontend: página de recurrencias (lista + form frecuencia/fechas, pausar/cancelar), badge "automático" y confirmar recepción del `PENDING`; integrar pendientes en dashboard (US3) in `apps/web/src/presentation/pages/recurring-incomes/`

**Checkpoint**: US11 funcional e independiente; ingresos recurrentes se autogeneran como `PENDING`.

---

## Phase 12c: User Story 12 - Servicios recurrentes (Priority: P3)

**Purpose**: Autogeneración de pagos de servicios (fijo + variable). Diseño en
`extensions/services-recurrence.md` (FR-062–FR-064).

- [x] T156 [P] [US12] Prisma: campos de recurrencia en `HouseholdService` (recurring/frequency/defaultAmount/variableAmount/startDate/nextDueDate) + migración + CHECK
- [x] T157 [P] [US12] Shared: `SubscriptionFrequency` reusado; tipos de servicio recurrente
- [x] T158 [US12] Domain/Application: extender `ServiceUseCases` (create/update con recurrencia, editar monto) + `GenerateDueServicePayments` (reusa `RecurrenceRule`/`Clock`)
- [x] T159 [US12] Infrastructure: repo Prisma extendido + `ServicePaymentScheduler` (`@Cron`)
- [x] T160 [US12] Presentation: DTOs + endpoints `PATCH /services/:id`, `PATCH /services/payments/:id`, create con recurrencia
- [x] T161 [P] [US12] Tests: unit `GenerateDueServicePayments` + e2e servicios recurrentes
- [x] T162 [US12] Frontend: alta con switch recurrente, badge "Auto", ajustar monto del pendiente in `apps/web/src/presentation/pages/services/`

**Checkpoint**: US12 funcional; servicios recurrentes autogeneran su pago `PENDING`.

---

## Phase 12d: User Story 13 - Deudas / pasivos (Priority: P3)

**Purpose**: Módulo de deudas (por pagar) con cuota autogenerada. Diseño en `extensions/debts.md`
(FR-057–FR-061).

- [x] T163 [US13] Prisma: modelos `Debt` + `DebtPayment` + enum `DebtStatus`, índices, UNIQUE `(debtId,dueDate)`, CHECK + migración
- [x] T164 [P] [US13] Shared: enum `DebtStatus` + DTOs Zod in `packages/shared/src/schemas/debt.ts`
- [x] T165 [P] [US13] Domain: entidades + `debt-math` (saldo/cuotas) + puertos in `apps/api/src/domain/debt/`
- [x] T166 [US13] Application: `DebtUseCases` (CRUD, pagar cuota → PAID, resumen) + `GenerateDueDebtInstallments`
- [x] T167 [US13] Infrastructure: `PrismaDebtRepository` + `DebtInstallmentScheduler` (`@Cron`)
- [x] T168 [US13] Presentation: `DebtController` (`/debts`, `/:id`, `/pause`,`/resume`, `/payments`, `/summary`) + DTOs + módulo
- [x] T169 [P] [US13] Tests: unit `debt-math` + `GenerateDueDebtInstallments` + e2e deudas
- [x] T170 [US13] Frontend: `useDebts` + `DebtsPage` (saldo, progreso de cuotas, pagar, pausar) + ruta + menú

**Checkpoint**: US13 funcional; deudas autogeneran cuotas y calculan saldo; separadas de Préstamos.

---

## Phase 13: Polish & Cross-Cutting Concerns

**Purpose**: Mejoras transversales, calidad y validación final.

- [x] T136 [P] Verificar recálculo transversal de totales/saldos/utilidades al crear/editar/eliminar (FR-045) con pruebas de integración in `apps/api/test/integration/recalculation.spec.ts`
- [x] T137 [P] Validar manejo de montos inválidos (negativos/no numéricos) y mensajes claros en todas las entradas (edge cases) in `apps/api/test/unit/validation/`
- [x] T138 [P] Security hardening: revisar deny-by-default, rate limiting de auth y cabeceras seguras (helmet) in `apps/api/src/main.ts`
- [x] T139 [P] Optimizar índices PostgreSQL `(userId, date)` y rendimiento del dashboard (<3s) y reportes (<5s) (SC-002/003)
- [x] T140 [P] Verificar mobile-first y bundle (tree-shaking antd, carga diferida de charts) como criterio de aceptación (Principio VI)
- [x] T141 [P] Setup CI pipeline (lint, typecheck, Jest, Vitest, `prisma migrate deploy`) in `.github/workflows/ci.yml`
- [x] T142 [P] Prisma seed (categorías base, datos demo) in `apps/api/prisma/seed.ts`
- [x] T143 [P] Documentación: actualizar `README.md` raíz con setup Docker y arquitectura
- [x] T144 Run quickstart.md validation (smoke flow completo) y confirmar exportes PDF/Excel

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias — inicia de inmediato.
- **Foundational (Phase 2)**: depende de Setup — **BLOQUEA** todas las historias.
- **User Stories (Phases 3–12)**: dependen de Foundational. Pueden ir en paralelo (con equipo) o
  secuencial por prioridad (P1 → P2 → P3).
- **Polish (Phase 13)**: depende de las historias deseadas completas.

### User Story Dependencies

- **US1, US2 (P1)**: independientes tras Foundational (categorías ya disponibles).
- **US3 (P1)**: independientemente testeable; consume datos de US1/US2 si existen (degrada a ceros).
- **US4, US5, US6 (P2)**: independientes entre sí tras Foundational. US5 usa la asociación opcional
  `businessId` ya presente en Income/Expense; US6 es autónoma.
- **US7, US8 (P3)**: independientes.
- **US9 (P3)**: extiende el módulo de gastos (US2); requiere US2 para UI completa pero el filtro
  `forDaughter` ya existe en el esquema.
- **US10 (P3)**: reutiliza agregaciones de otros módulos; independientemente testeable con los datos
  disponibles.

### Within Each User Story

- Tests primero (deben fallar antes de implementar) → entidades/puertos (dominio) → casos de uso
  (aplicación) → adaptadores Prisma (infraestructura) → controladores/DTOs (presentación) → frontend.

### Parallel Opportunities

- Todas las tareas `[P]` de Setup pueden ir en paralelo.
- En Foundational, los bloques de dominio compartido, auth y front shell marcados `[P]` son
  paralelizables (auth controller/guard dependen del puerto y use cases).
- Tras Foundational, las historias pueden desarrollarse en paralelo por distintas personas.
- Dentro de una historia, tests `[P]`, entidades `[P]` y hooks de frontend `[P]` corren en paralelo.

---

## Parallel Example: User Story 1

```bash
# Tests de US1 juntos:
Task: "Unit tests: total + filtros + markReceived in apps/api/test/unit/income/income-usecases.spec.ts"
Task: "e2e tests: /incomes CRUD + receive + filtros in apps/api/test/e2e/incomes.e2e-spec.ts"

# Entidad y DTOs/hook en paralelo:
Task: "Income entity + IncomeRepository port in apps/api/src/domain/income/"
Task: "Income DTOs + Zod contract in packages/shared/src/schemas/income.ts"
Task: "Income API hooks in apps/web/src/application/hooks/useIncomes.ts"
```

---

## Implementation Strategy

### MVP First (núcleo P1)

1. Completar Phase 1 (Setup) y Phase 2 (Foundational — CRÍTICO, bloquea todo).
2. Completar US1 (ingresos), US2 (gastos) y US3 (dashboard).
3. **DETENER y VALIDAR**: balance neto del mes en una vista (SC-004). Deploy/demo del MVP.

### Incremental Delivery

1. Setup + Foundational → base lista.
2. + US1 → + US2 → + US3 → **MVP** (fotografía financiera + dashboard).
3. + US4/US5/US6 (P2) → préstamos, emprendimientos, tiendas.
4. + US7/US8/US9/US10 (P3) → suscripciones, servicios, gastos de la hija, reportes/export.
5. Cada historia añade valor sin romper las anteriores.

### Parallel Team Strategy

Tras Foundational: Dev A → US1/US3; Dev B → US2/US9; Dev C → US4; Dev D → US6. Integran de forma
independiente por la separación de capas y módulos.

---

## Notes

- `[P]` = distintos archivos, sin dependencias pendientes.
- `[Story]` mapea cada tarea a su historia para trazabilidad.
- Las pruebas de cálculos financieros DEBEN cubrir cero, negativos, redondeo y precisión decimal.
- Dominio y casos de uso son clases puras (sin decoradores NestJS) — Principio I.
- Dinero siempre como `Decimal`/`NUMERIC` + decimal.js; nunca float.
- Toda mutación de dinero escribe en `AuditLog` dentro de la transacción (Principio V).
- Commit tras cada tarea o grupo lógico; detenerse en cada checkpoint para validar la historia.
