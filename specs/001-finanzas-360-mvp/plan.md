# Implementation Plan: Finanzas 360 — Gestión Financiera Personal y de Emprendimientos

**Branch**: `001-finanzas-360-mvp` | **Date**: 2026-06-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-finanzas-360-mvp/spec.md`

## Summary

Finanzas 360 es una aplicación web **multi-tenant** (registro abierto, rol único administrador,
aislamiento estricto de datos por usuario) para gestionar finanzas personales y de
emprendimientos: ingresos, gastos, dashboard mensual, préstamos con interés compuesto, tiendas
con inventario y ventas, suscripciones, servicios del hogar, gastos diferenciados de la hija y
reportes exportables (PDF/Excel).

**Enfoque técnico**: Monorepo TypeScript con dos aplicaciones bajo **Clean Architecture por
capas** (dominio → aplicación → infraestructura → presentación). Backend en **NestJS + TypeScript
estricto**, persistencia en **PostgreSQL vía Prisma** (migraciones versionadas, montos en
`NUMERIC`/`Decimal`). Frontend en **React + Vite + TypeScript estricto** con **Ant Design** como
sistema de UI, *mobile-first*, con gráficos en cliente (`@ant-design/charts`). Autenticación JWT
con contraseñas hasheadas (argon2), validación de toda entrada con DTOs + `class-validator`/Zod en
el límite de la aplicación, y log de auditoría inmutable para acciones que modifican dinero.
Reportes PDF/Excel generados en el servidor. **Docker** para entorno local y despliegue
(Dockerfiles multi-stage + `docker-compose`). Paquete `shared` con tipos y esquemas que sirven de
contrato común front/back.

## Technical Context

**Language/Version**: TypeScript 5.x (strict) sobre Node.js 20 LTS (backend) y React 18 (frontend)

**Primary Dependencies**:
- Backend: **NestJS 10**, Prisma 5, `class-validator`/`class-transformer` (+ Zod en `shared`),
  argon2, `@nestjs/jwt` + Passport, decimal.js, exceljs, pdfmake, pino (logging)
- Frontend: React 18, Vite 5, **Ant Design 5** (`antd`) + `@ant-design/charts`, React Router 6,
  TanStack Query 5, react-hook-form + Zod
- Compartido: paquete `@finanzas360/shared` (tipos + esquemas Zod)

**Storage**: PostgreSQL 16 como única fuente de verdad. Montos monetarios en columnas
`NUMERIC(14,2)` mapeadas a `Decimal` de Prisma; aritmética monetaria con `decimal.js` (sin punto
flotante en ninguna capa). Migraciones versionadas y reversibles bajo `apps/api/prisma/migrations`.

**Testing**: Backend con **Jest** (unit de dominio/casos de uso) + **supertest** (e2e HTTP);
frontend con **Vitest** + React Testing Library. Base de datos PostgreSQL efímera (servicio Docker
/ Testcontainers) para pruebas de integración que cruzan la capa de persistencia.

**Target Platform**: Aplicación web responsive *mobile-first* (navegadores modernos móviles y de
escritorio); backend desplegado como contenedor Node en Linux. Conexión estable asumida (sin
offline).

**Project Type**: Web application (monorepo: `apps/api` + `apps/web` + `packages/shared`),
contenerizado con Docker.

**Performance Goals**:
- Dashboard del mes completo en < 3 s (SC-002).
- Reportes mensuales generados en < 5 s (SC-003).
- Registro de un ingreso/gasto completo en < 30 s de interacción (SC-001).

**Constraints**:
- Aislamiento de datos por usuario garantizado en cada consulta (denegar por defecto).
- Precisión monetaria exacta; prohibido `float`/`double` para dinero en UI, dominio y BD.
- Diseño *mobile-first* con objetivos táctiles adecuados y bundle inicial vigilado como criterio
  de aceptación (atención especial: Ant Design es desktop-leaning → usar Grid responsive
  `xs/sm/md` y componentes táctiles).
- Secretos solo por variables de entorno; nunca en el repositorio.
- Código idéntico entre entornos salvo configuración (imágenes Docker parametrizadas por env).

**Scale/Scope**: MVP multi-tenant; ~13 entidades de dominio, 10 historias de usuario (P1–P3),
decenas de usuarios concurrentes esperados en MVP, ~40+ endpoints REST.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principio | Cumplimiento del plan | Estado |
|---|-----------|------------------------|--------|
| I | Clean Architecture (NON-NEGOTIABLE) | Cuatro capas explícitas en `apps/api` y `apps/web` (`domain/`, `application/`, `infrastructure/`, `presentation/`). **El dominio y los casos de uso son clases puras sin decoradores de NestJS**; Nest se usa solo en presentación/infraestructura, donde su contenedor de DI inyecta los adaptadores (que implementan los **puertos** definidos en dominio). Casos de uso no importan Nest, Prisma ni React. | ✅ PASS |
| II | React + TypeScript estricto | Frontend React funcional + Vite + Ant Design con `tsconfig` `strict: true`. `any` prohibido salvo justificación en revisión. Lógica de negocio fuera de componentes (hooks/servicios consumen casos de uso). Backend NestJS también TS estricto. | ✅ PASS |
| III | Testing obligatorio (NON-NEGOTIABLE) | Jest (unit dominio/casos de uso) + supertest (e2e) en backend; Vitest + RTL en frontend. Integración con PostgreSQL efímera. Cálculos financieros (interés compuesto, saldos, utilidades, totales, prorrateo, stock) con casos límite: cero, negativos, redondeo, precisión decimal. CI mantiene la suite en verde. | ✅ PASS |
| IV | PostgreSQL como fuente de verdad | PostgreSQL autoritativo; migraciones Prisma versionadas y reversibles en el repo; montos en `NUMERIC(14,2)` (`Decimal`); integridad con FK, `NOT NULL`, `CHECK` (montos ≥ 0, stock ≥ 0) y unicidad (email). Acceso solo vía adaptadores (PrismaService inyectado en repos de infraestructura). | ✅ PASS |
| V | Seguridad financiera (NON-NEGOTIABLE) | Validación/sanitización de toda entrada con DTOs + `class-validator` (Zod en `shared`) y `ValidationPipe` global. Autenticación JWT (Guard) obligatoria; autorización por propietario del recurso (deny-by-default, aislamiento multi-tenant). Contraseñas con argon2. Secretos por variables de entorno (`@nestjs/config`). TLS en tránsito (despliegue). **AuditLog inmutable** para acciones que modifican dinero. | ✅ PASS |
| VI | Mobile First | Layouts diseñados primero para pantallas pequeñas y escalando hacia arriba usando el Grid responsive de Ant Design (`xs/sm/md`); interacciones táctiles sin dependencia de hover; tamaño de bundle (tree-shaking de `antd`, carga diferida de charts) y carga inicial tratados como criterio de aceptación. | ✅ PASS |

**Restricciones técnicas y de cumplimiento**: precisión monetaria garantizada (Decimal/NUMERIC +
decimal.js); configuración externalizada por entorno (imágenes Docker idénticas entre entornos
salvo variables); decisiones sobre datos personales/financieros documentadas en este plan y en
`data-model.md`/`research.md`.

**Resultado del gate**: ✅ Sin violaciones. *Complexity Tracking* no aplica.

## Project Structure

### Documentation (this feature)

```text
specs/001-finanzas-360-mvp/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (OpenAPI + convenciones)
│   ├── README.md
│   └── openapi.yaml
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created here)
```

### Source Code (repository root)

```text
finanzas360/
├── package.json                 # workspaces (pnpm) + scripts raíz
├── pnpm-workspace.yaml
├── docker-compose.yml           # PostgreSQL + api + web (dev/local) + db de pruebas
├── apps/
│   ├── api/                     # Backend NestJS + TS (Clean Architecture)
│   │   ├── src/
│   │   │   ├── domain/          # entidades, value objects (Money), puertos (interfaces) — sin NestJS
│   │   │   ├── application/     # casos de uso (clases puras) — sin NestJS
│   │   │   ├── infrastructure/  # adaptadores Prisma (repos), auth (argon2/jwt), export (pdf/excel),
│   │   │   │                    #   audit, y módulos NestJS que cablean puertos→adaptadores
│   │   │   └── presentation/    # controladores Nest, DTOs, guards (JWT), pipes (validación), main.ts
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/      # migraciones versionadas y reversibles
│   │   ├── test/                # e2e (supertest) + unit (Jest) junto a src o aquí
│   │   └── Dockerfile           # build multi-stage Node
│   └── web/                     # Frontend React + Vite + Ant Design (mobile-first)
│       ├── src/
│       │   ├── domain/          # tipos de dominio + interfaces de casos de uso del cliente
│       │   ├── application/     # hooks/servicios (TanStack Query) que consumen casos de uso/API
│       │   ├── infrastructure/  # cliente HTTP (adaptador de puertos), almacenamiento de sesión
│       │   └── presentation/    # componentes/páginas (antd), layouts responsive, charts (@ant-design/charts)
│       ├── tests/               # Vitest + RTL
│       └── Dockerfile           # build Vite + servir estático (nginx)
└── packages/
    └── shared/                  # tipos TS + esquemas Zod compartidos (contratos request/response, enums)
        └── src/
```

**Structure Decision**: **Web application en monorepo pnpm** con tres paquetes:
`apps/api` (backend NestJS), `apps/web` (frontend React + Ant Design) y `packages/shared`
(contratos de tipos y esquemas Zod reutilizados por ambas apps). Cada app implementa internamente
las cuatro capas de Clean Architecture (Principio I), con la dependencia siempre dirigida hacia el
dominio. **NestJS se confina a las capas de presentación e infraestructura**: el dominio y los
casos de uso son clases TypeScript puras (sin `@Injectable`/decoradores), y el contenedor de DI de
Nest se limita a registrar los adaptadores que implementan los puertos del dominio. El paquete
`shared` no contiene lógica de negocio: solo tipos y esquemas que materializan los contratos de la
API. Todo el sistema se conteneriza con Docker (Dockerfile por app + `docker-compose` para
orquestar PostgreSQL, API y web).

## Complexity Tracking

> No aplica: el Constitution Check no presenta violaciones. No se introducen desviaciones de los
> seis principios. (NestJS añade un contenedor de DI, pero se mantiene fuera del dominio/casos de
> uso, por lo que no compromete el Principio I.)
