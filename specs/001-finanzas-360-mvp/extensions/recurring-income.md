# Extensión de diseño — Ingresos recurrentes (autogeneración periódica)

**Feature padre**: `001-finanzas-360-mvp` · **Fecha**: 2026-06-04 · **Estado**: propuesta
**Relacionado**: [data-model.md](../data-model.md), [spec.md](../spec.md), [plan.md](../plan.md),
[contracts/openapi.yaml](../contracts/openapi.yaml)

## 1. Resumen

Permite definir **plantillas de ingreso recurrente** (p. ej. sueldo, alquiler cobrado, mensualidad)
que el sistema **materializa automáticamente** como registros `Income` en cada fecha programada. Esto
cubre la necesidad "crear ingresos recurrentes para que cada mes entre".

### Decisiones de diseño (confirmadas)

| Decisión | Elección | Implicación |
|----------|----------|-------------|
| Estado del ingreso generado | **`PENDING`** | El usuario confirma la recepción → pasa a `RECEIVED`. No infla ingresos reales con dinero no recibido; aparece en "pendiente por cobrar" del dashboard (US3). |
| Mecanismo de generación | **Cron diario** (`@nestjs/schedule`) | Proceso en el servidor genera los `Income` vencidos aunque el usuario no inicie sesión. Requiere contenedor activo. |
| Frecuencias | **`MONTHLY` / `WEEKLY` / `ANNUAL`** | Reusa el enum `SubscriptionFrequency` ya existente en `packages/shared`. |
| Condición de fin | **Indefinido + `endDate` opcional** | Por defecto se repite hasta pausar/cancelar; `endDate` opcional fija un término. |

## 2. Modelo de datos

### 2.1 Nueva entidad: `RecurringIncome` (plantilla)

Plantilla que describe **qué** ingreso crear y **cuándo** repetirlo. No es un movimiento de dinero
por sí misma; los movimientos son los `Income` que genera.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL (aislamiento multi-tenant) |
| source | IncomeSource | NOT NULL |
| categoryId | UUID? | FK → Category (kind INCOME/BOTH) |
| amount | Decimal(14,2) | NOT NULL, CHECK > 0 |
| currency | string | default `'BOB'` |
| description | string? | |
| paymentMethod | PaymentMethod | NOT NULL |
| businessId | UUID? | FK → Business (asociación opcional) |
| frequency | SubscriptionFrequency | NOT NULL (`MONTHLY`/`WEEKLY`/`ANNUAL`) |
| startDate | date | NOT NULL — fecha de la primera ocurrencia (ancla de la regla) |
| endDate | date? | NULL = indefinido; si se fija, no se genera después de esta fecha |
| nextRunDate | date | NOT NULL — **cursor**: fecha de la próxima ocurrencia a generar |
| lastGeneratedDate | date? | última fecha efectivamente generada (auditoría/diagnóstico) |
| status | SubscriptionStatus | NOT NULL default `ACTIVE` (`ACTIVE`/`PAUSED`/`CANCELLED`) |
| createdAt / updatedAt | timestamptz | |

**Índices**: `(userId, status)`, `(status, nextRunDate)` (este último para el barrido del cron).
**Invariantes**:
- `nextRunDate` se inicializa = `startDate` al crear.
- La "ancla" (día del mes / día de semana / mes-día) se deriva de `startDate`.
- `endDate >= startDate` cuando está presente.

> **Reuso de enums**: se reutilizan `SubscriptionFrequency` y `SubscriptionStatus` para no
> introducir enums duplicados. Alternativa futura: renombrar a un `Frequency`/`RecurrenceStatus`
> genérico en `packages/shared` si se quiere desacoplar de Suscripciones.

### 2.2 Cambio en `Income`

Se añade un vínculo nullable a la plantilla que lo originó (trazabilidad e idempotencia):

| Campo nuevo | Tipo | Reglas |
|-------------|------|--------|
| recurringIncomeId | UUID? | FK → RecurringIncome, NULL para ingresos manuales |

**Nueva restricción**: `UNIQUE (recurringIncomeId, date)` — impide generar dos veces el mismo
periodo para una misma plantilla (red de seguridad; el cursor `nextRunDate` es la fuente primaria
de idempotencia).
**Índice**: `(recurringIncomeId)`.

### 2.3 Relaciones (delta del diagrama)

```
User 1───N RecurringIncome 1───N Income   (Income.recurringIncomeId, opcional)
```

## 3. Regla de recurrencia (dominio puro)

Lógica sin dependencias de framework, ubicada en `domain/` y cubierta por tests de casos límite.

**`computeNextRunDate(current: Date, frequency): Date`**
- `MONTHLY`: +1 mes, **fijando el día al mínimo entre el día ancla y el último día del mes destino**
  (ej. ancla 31 → 30 abr / 28 feb).
- `WEEKLY`: +7 días.
- `ANNUAL`: +1 año (29-feb → 28-feb en años no bisiestos).

**Zona horaria**: la frontera de "día" se evalúa con la zona horaria de la app
(`APP_TIMEZONE`, p. ej. `America/La_Paz`), ya que `date` no lleva hora. Evita generar un día antes/después.

## 4. Generación automática

### 4.1 Disparador

Componente *scheduler* en **infraestructura/presentación** con `@Cron` (`@nestjs/schedule`),
ejecución diaria (sugerido `00:05` hora de `APP_TIMEZONE`). El decorador `@Cron` vive **fuera** del
caso de uso (Principio I: dominio y casos de uso puros). El scheduler solo invoca al caso de uso
inyectando un puerto `Clock` (`today()`), lo que permite tests deterministas.

### 4.2 Caso de uso: `GenerateDueRecurringIncomes`

```
para cada RecurringIncome con status = ACTIVE
                         y nextRunDate <= today
                         y (endDate IS NULL o nextRunDate <= endDate):
  en una transacción por plantilla:
    mientras nextRunDate <= today y (endDate IS NULL o nextRunDate <= endDate):
      si NO existe Income(recurringIncomeId, date = nextRunDate):
        crear Income {
          ...campos copiados de la plantilla,
          date   = nextRunDate,
          status = PENDING,
          recurringIncomeId = plantilla.id
        }
        escribir AuditLog CREATE (Principio V)
      lastGeneratedDate = nextRunDate
      nextRunDate = computeNextRunDate(nextRunDate, frequency)
```

**Propiedades**:
- **Catch-up**: el `while` recupera todos los periodos perdidos entre la última corrida y hoy
  (servidor caído, recurrencia creada con `startDate` pasada, etc.).
- **Idempotente**: `nextRunDate` solo avanza tras generar; un re-run no retrocede. La unicidad
  `(recurringIncomeId, date)` es la red secundaria.
- **Aislamiento de fallos**: transacción por plantilla; si una falla, las demás continúan.
- **Multi-tenant**: cada `Income` hereda el `userId` de la plantilla.
- **Borrado manual de un generado**: como `nextRunDate` ya avanzó, **no se regenera** (se respeta la
  decisión del usuario de eliminarlo).

### 4.3 Edición / ciclo de vida (solo afecta al futuro)

- **Editar plantilla**: cambios aplican **solo a generaciones futuras**; los `Income` ya creados no
  se tocan (FR-053).
- **Pausar** (`ACTIVE → PAUSED`): no genera nuevos; conserva `nextRunDate`.
- **Reanudar** (`PAUSED → ACTIVE`): al reanudar, el catch-up genera los periodos pendientes desde
  `nextRunDate` (comportamiento por defecto; documentado para que el usuario lo conozca).
- **Cancelar** (`→ CANCELLED`): deja de generar; **no** borra los `Income` ya creados (FR-054).
- **`endDate` alcanzada**: deja de generar (queda inerte aunque siga `ACTIVE`); el filtro del cron lo excluye.

## 5. Requisitos funcionales nuevos (extensión de la spec)

- **FR-049**: Los usuarios MUST poder crear plantillas de ingreso recurrente con fuente, categoría,
  monto, método de pago, frecuencia (mensual/semanal/anual), fecha de inicio, fecha de fin opcional,
  descripción y negocio opcional.
- **FR-050**: El sistema MUST generar automáticamente, en cada fecha programada, un `Income` en
  estado `PENDING` vinculado a la plantilla, **sin duplicar** el mismo periodo (idempotente).
- **FR-051**: El sistema MUST recuperar periodos perdidos (*catch-up*) generando todos los `Income`
  faltantes entre la última generación y la fecha actual (acotado por `endDate`).
- **FR-052**: Los usuarios MUST poder pausar, reanudar y cancelar una recurrencia; pausada o
  cancelada no genera nuevos `Income`.
- **FR-053**: Editar una plantilla MUST afectar solo a generaciones futuras; los `Income` ya
  creados no se modifican.
- **FR-054**: Cancelar/eliminar una plantilla MUST NOT borrar los `Income` ya generados.
- **FR-055**: Cada `Income` generado automáticamente MUST registrar un `AuditLog` `CREATE`.
- **FR-056**: Los `Income` generados MUST ser editables/eliminables como cualquier ingreso manual
  (la plantilla solo siembra el primer estado).

## 6. Contratos REST (delta de OpenAPI)

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/recurring-incomes` | Crear plantilla. |
| GET | `/recurring-incomes` | Listar (filtro `status`). |
| GET | `/recurring-incomes/{id}` | Detalle. |
| PATCH | `/recurring-incomes/{id}` | Editar (solo futuro). |
| POST | `/recurring-incomes/{id}/pause` | `ACTIVE → PAUSED`. |
| POST | `/recurring-incomes/{id}/resume` | `PAUSED → ACTIVE`. |
| DELETE | `/recurring-incomes/{id}` | Cancelar (`→ CANCELLED`, no borra generados). |
| GET | `/recurring-incomes/{id}/generated` | Listar `Income` originados por la plantilla. |

Todas requieren JWT y filtran por propietario (deny-by-default, Principio V).
DTOs validados con `class-validator` (+ esquemas Zod en `shared`).

## 7. Mapeo a Clean Architecture

| Capa | Artefactos |
|------|------------|
| **domain** | Entidad `RecurringIncome`; VO `RecurrenceRule` (`computeNextRunDate`, clamping de día); puertos `RecurringIncomeRepository`, `IncomeRepository`, `Clock`. Sin NestJS/Prisma. |
| **application** | Casos de uso puros: `CreateRecurringIncome`, `UpdateRecurringIncome`, `PauseRecurringIncome`, `ResumeRecurringIncome`, `CancelRecurringIncome`, `ListRecurringIncomes`, `ListGeneratedIncomes`, **`GenerateDueRecurringIncomes`**. |
| **infrastructure** | Adaptadores Prisma de los repos; `SystemClock`; `RecurringIncomeScheduler` con `@Cron` que invoca `GenerateDueRecurringIncomes`; módulo Nest que cablea puertos→adaptadores; migración Prisma. |
| **presentation** | `RecurringIncomeController`, DTOs, guards JWT, pipes de validación. |

## 8. Plan de pruebas (Principio III)

- **Dominio (Jest)**: `computeNextRunDate` para MONTHLY/WEEKLY/ANNUAL; clamping 31→fin de mes,
  29-feb en no bisiesto; `endDate` exacta y excedida; recurrencia con `startDate` pasada.
- **Caso de uso `GenerateDueRecurringIncomes`** con `Clock` fijo: una corrida normal, catch-up de N
  periodos, idempotencia (doble corrida → sin duplicados), respeto a `PAUSED`/`CANCELLED`/`endDate`,
  aislamiento de fallos entre plantillas, escritura de `AuditLog`.
- **e2e (supertest)**: CRUD + pause/resume/cancel; aislamiento multi-tenant (un usuario no ve/genera
  recurrencias de otro); un generado eliminado no reaparece.
- **Frontend (Vitest + RTL)**: formulario de plantilla (frecuencia/fechas), badge de "generado
  automáticamente" y confirmación `PENDING → RECEIVED`.

## 9. Edge cases

| Caso | Comportamiento |
|------|----------------|
| Día ancla 31 en mes corto | Se fija al último día del mes (FR-050 + §3). |
| `startDate` en el pasado | Catch-up genera todos los periodos hasta hoy (FR-051). |
| Servidor caído varios días | Catch-up en la siguiente corrida del cron. |
| Usuario borra un generado | No se regenera (cursor ya avanzó). |
| `endDate` < hoy al crear | No genera nada; plantilla queda inerte. |
| Editar monto | Aplica solo a futuros generados (FR-053). |
| Doble corrida del cron el mismo día | Idempotente (cursor + UNIQUE). |
| Cambio de zona horaria del servidor | La fecha se evalúa con `APP_TIMEZONE`, no la del host. |

## 10. Tareas de implementación (resumen)

1. **shared**: confirmar/exportar tipos `RecurringIncome`, reuso de `SubscriptionFrequency`/`SubscriptionStatus`; esquemas Zod de DTOs.
2. **Prisma**: modelo `RecurringIncome`; FK `Income.recurringIncomeId`; índices; UNIQUE `(recurringIncomeId, date)`; migración versionada.
3. **domain**: entidad + `RecurrenceRule` (con tests) + puertos (`Clock` incluido).
4. **application**: 8 casos de uso (con tests; foco en `GenerateDueRecurringIncomes`).
5. **infrastructure**: repos Prisma; `SystemClock`; `RecurringIncomeScheduler` (`@Cron`, `APP_TIMEZONE`); módulo Nest; instalar `@nestjs/schedule`.
6. **presentation**: controller + DTOs + guards; integrar AuditLog.
7. **web**: pantalla de recurrencias (lista + form), badge "automático", acción confirmar recepción; integrar pendientes en el dashboard (US3).
8. **e2e + docs**: actualizar `openapi.yaml`, `data-model.md`, `quickstart.md` y FRs en `spec.md`.

## 11. Variables de entorno nuevas

| Variable | Descripción | Default sugerido |
|----------|-------------|------------------|
| `APP_TIMEZONE` | Zona horaria para evaluar fechas de generación. | `America/La_Paz` |
| `RECURRING_INCOME_CRON` | Expresión cron del barrido diario. | `5 0 * * *` |
