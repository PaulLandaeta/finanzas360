# Phase 0 — Research: Finanzas 360

Este documento resuelve las decisiones técnicas previas al diseño. No quedan ítems
`NEEDS CLARIFICATION`: las decisiones abiertas se confirmaron con el usuario (stack backend,
estructura de repo/ORM, estrategia de exportación) y el resto se deriva de la constitución y la
especificación.

## 1. Stack de backend

- **Decisión**: **NestJS 10** sobre Node.js 20 LTS + TypeScript en modo `strict`.
- **Rationale**: Un solo lenguaje (TypeScript) en front y back permite compartir tipos y esquemas
  de validación (`packages/shared`), reduciendo divergencias en un dominio financiero sensible.
  NestJS aporta un **contenedor de inyección de dependencias** nativo que encaja con Clean
  Architecture: los puertos del dominio se cablean a sus adaptadores en módulos de infraestructura,
  sin que los casos de uso conozcan al framework. Su `ValidationPipe` + DTOs (`class-validator`)
  cubren la validación en el límite (Principio V), y su soporte de testing (`@nestjs/testing` +
  supertest) facilita el Principio III.
- **Disciplina Clean Architecture**: el **dominio y los casos de uso se escriben como clases
  TypeScript puras, sin decoradores `@Injectable` ni imports de Nest**. Nest solo vive en
  `presentation/` (controladores, guards, pipes) e `infrastructure/` (providers que implementan los
  puertos y módulos que los registran). Así NestJS sigue siendo un detalle reemplazable (Principio I).
- **Alternativas consideradas**:
  - *Fastify*: más ligero y framework-agnóstico, pero requiere DI manual; se prefirió la DI nativa
    de NestJS por elección explícita del equipo.
  - *FastAPI (Python)* / *Spring Boot (JVM)*: introducen un segundo ecosistema y rompen el tipado
    compartido front/back; descartados para el MVP.

## 2. Estructura de repositorio y acceso a datos

- **Decisión**: Monorepo con **pnpm workspaces** (`apps/api`, `apps/web`, `packages/shared`) y
  **Prisma 5** como ORM/migrador sobre PostgreSQL 16.
- **Rationale**: El monorepo facilita compartir el paquete `shared` y un pipeline de CI único.
  Prisma aporta migraciones versionadas y reversibles (Principio IV) y un cliente tipado. El acceso
  a Prisma se encapsula tras **puertos (interfaces) de repositorio** definidos en el dominio e
  implementados en `infrastructure/`, de modo que los casos de uso nunca importan Prisma
  (Principio I).
- **Precisión monetaria**: los campos de dinero se declaran `Decimal` en Prisma → `NUMERIC(14,2)`
  en PostgreSQL. En el dominio se usa un Value Object `Money` apoyado en `decimal.js` para toda
  aritmética; queda **prohibido** convertir montos a `number`/`float` (Principio IV y restricción de
  precisión monetaria).
- **Alternativas consideradas**:
  - *Drizzle*: SQL-first y muy tipado, pero Prisma ofrece mejor DX de migraciones para el MVP.
  - *SQL plano + node-pg-migrate*: máximo control pero más código manual y mayor riesgo de error.
  - *Repos separados front/back*: pierde la reutilización de tipos del contrato; descartado.

## 3. Exportación de reportes y gráficos

- **Decisión**: Exportación **PDF y Excel generada en el backend** (pdfmake + exceljs); **gráficos
  del dashboard/reportes renderizados en el frontend** con `@ant-design/charts` (coherente con la
  librería de UI Ant Design).
- **Rationale**: Generar los archivos en el servidor garantiza consistencia de cifras (mismas
  fuentes de cálculo que la API), evita exponer toda la data al cliente y produce exportes
  reproducibles independientes del navegador (FR-043). Los gráficos en cliente cumplen
  *mobile-first* (FR-018, Principio VI) sin recargar el servidor; `@ant-design/charts` se integra de
  forma natural con `antd` y se carga de forma diferida para no penalizar el bundle inicial.
- **Alternativas consideradas**:
  - *Recharts*: válido, pero `@ant-design/charts` mantiene un único ecosistema de UI.
  - *Todo en frontend (jsPDF/SheetJS)*: menos carga de servidor pero exportes dependientes del
    navegador y duplicación de lógica de cálculo; descartado para reportes financieros.

## 3.b Librería de UI del frontend

- **Decisión**: **Ant Design 5 (`antd`)** como sistema de componentes del frontend React + Vite.
- **Rationale**: Provee formularios, tablas, filtros, fechas y feedback listos para producción,
  acelerando US1–US10 con consistencia visual. Se integra con `react-hook-form`/Zod para validación
  y con `@ant-design/charts` para visualización.
- **Mobile First (Principio VI)**: `antd` es desktop-leaning, por lo que el diseño **MUST** partir
  de pantallas pequeñas usando su Grid responsive (`Row`/`Col` con `xs/sm/md`), `Layout` colapsable,
  objetivos táctiles adecuados y sin dependencia de hover. Se vigila el bundle vía tree-shaking de
  `antd` (imports por componente) y carga diferida de charts. Si algún flujo requiere ergonomía
  móvil específica, se evaluará `antd-mobile` puntualmente; el MVP usa `antd` responsive por
  defecto.
- **Alternativas consideradas**: MUI / Chakra (válidas, pero el equipo eligió Ant Design); UI a
  medida (mayor costo, descartada para MVP).

## 4. Autenticación, autorización y aislamiento multi-tenant

- **Decisión**: Autenticación por **JWT** (access token de vida corta) emitido tras login;
  contraseñas hasheadas con **argon2**; registro abierto (FR-047). Autorización **deny-by-default**:
  cada caso de uso recibe el `userId` autenticado y todo repositorio filtra por propietario.
- **Rationale**: Cumple FR-001/FR-002/FR-003 y el Principio V. El aislamiento se aplica en la capa
  de aplicación (el `userId` es parámetro obligatorio de cada caso de uso) y se refuerza con FKs y
  filtros en consultas, evitando fugas entre inquilinos (SC-010).
- **Alternativas consideradas**: sesiones con cookie de servidor (válido, pero JWT simplifica un
  front SPA); descartado RBAC complejo (fuera del MVP: rol único administrador).

## 5. Log de auditoría inmutable

- **Decisión**: Tabla `AuditLog` append-only que registra acciones que crean/editan/eliminan dinero
  o saldos (ingresos, gastos, pagos de préstamo, ventas, refinanciamientos): actor (`userId`),
  acción, entidad, id, instante y snapshot mínimo.
- **Rationale**: Requisito explícito del Principio V ("acciones que modifican dinero MUST
  registrarse en un log de auditoría inmutable"). Se escribe dentro de la misma transacción que la
  operación de negocio; no se ofrece endpoint de borrado/edición.

## 6. Cálculo de interés de préstamos (FR-026)

- **Decisión**: Interés **fijo** = monto fijo sumado al capital. Interés **porcentual** = interés
  **compuesto con capitalización mensual** entre fecha del préstamo y fecha límite:
  `montoEsperado = principal × (1 + tasaMensual)^meses`, con `meses` = número de periodos mensuales
  completos+fracción según convención documentada; interés esperado = `montoEsperado − principal`.
  Aritmética con `decimal.js`, redondeo a 2 decimales (BOB) con modo half-up documentado.
- **Rationale**: Confirmado en clarificación de la spec (Session 2026-06-03). Centralizado en un
  servicio de dominio puro y cubierto con pruebas de casos límite (cero meses, tasa cero, fechas
  iguales, redondeo).
- **Refinanciamiento (FR-048)**: cerrar el préstamo origen en estado `REFINANCED`, crear uno nuevo
  con `principal` = saldo de capital pendiente del origen (descartando interés pendiente) y
  `refinancedFromId` apuntando al origen, todo en una transacción.

## 7. Pertenencia a periodo, totales y recálculo

- **Decisión**: La pertenencia a un mes/año se determina por la **fecha registrada** del registro
  (FR-046). Los totales/saldos/utilidades **no se almacenan precalculados**: se computan por
  consulta/caso de uso a partir de los registros vigentes, garantizando recálculo automático ante
  crear/editar/eliminar (FR-045). Excepción: `currentStock` de productos es estado material y se
  actualiza transaccionalmente con cada venta.
- **Rationale**: Evita datos derivados desincronizados; el rendimiento se cubre con índices por
  `(userId, date)` y agregaciones SQL.

## 8. Prorrateo de suscripciones a base mensual (FR-035)

- **Decisión**: Gasto mensual = `MONTHLY` → monto; `ANNUAL` → monto/12; `WEEKLY` → monto×52/12.
  Solo cuentan suscripciones en estado `ACTIVE`. Redondeo a 2 decimales con `decimal.js`.
- **Rationale**: Resumen mensual consistente (Assumption de la spec); cubierto con pruebas.

## 9. Moneda y multimoneda futura (FR-044)

- **Decisión**: Moneda por defecto **BOB**. Se incluye una columna `currency` (default `'BOB'`) en
  entidades monetarias y/o preferencia a nivel de usuario, sin lógica de conversión en el MVP.
- **Rationale**: No bloquear multimoneda futuro sin añadir complejidad ahora.

## 10. Diferenciación de ingresos personal/laboral/negocio (Dashboard, FR-017)

- **Decisión**: Se deriva de la `source` del ingreso (mapeo documentado: docencia/freelance →
  laboral; tiendas/emprendimientos → negocio; resto → personal). El mapeo vive en un helper de
  dominio reutilizable.
- **Rationale**: Coincide con la Assumption de la spec; no requiere campo adicional obligatorio.

## 11. Testing y CI

- **Decisión**: Backend con **Jest** (unit de dominio/casos de uso) + **supertest** para e2e HTTP
  (`@nestjs/testing`); integración de persistencia con PostgreSQL efímera (Testcontainers o servicio
  Docker en CI). Frontend con **Vitest** + React Testing Library. CI ejecuta lint, typecheck
  (`tsc --noEmit`), pruebas y `prisma migrate` (Flujo de Trabajo y Puertas de Calidad de la
  constitución).
- **Rationale**: Jest es el camino nativo de NestJS y simplifica el e2e con supertest; Vitest encaja
  con Vite en el frontend. Cumple Principio III y las puertas automatizadas; mantiene la suite en
  verde como condición de fusión.

## 12. Contenerización y despliegue (Docker)

- **Decisión**: **Docker** para entorno local y despliegue. `Dockerfile` multi-stage por app
  (`apps/api`: build NestJS → imagen Node slim; `apps/web`: build Vite → estáticos servidos por
  nginx). `docker-compose.yml` orquesta PostgreSQL, API y web para desarrollo, más una base de datos
  efímera para pruebas de integración/CI.
- **Rationale**: Garantiza que el código sea idéntico entre entornos salvo configuración por
  variables de entorno (Restricciones técnicas de la constitución), reproduce PostgreSQL local sin
  instalación manual y habilita un pipeline de CI consistente.
- **Configuración**: todas las imágenes se parametrizan por variables de entorno (`DATABASE_URL`,
  `JWT_SECRET`, etc.); ningún secreto se hornea en la imagen ni se commitea (Principio V).
- **Alternativas consideradas**: ejecución nativa sin contenedores (más fricción de entorno),
  descartada por elección explícita del equipo.
