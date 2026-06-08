# Phase 1 — Data Model: Finanzas 360

Modelo de datos para PostgreSQL 16 (vía Prisma). Convenciones:

- **Clave primaria**: `id` UUID (`@default(uuid())`).
- **Dinero**: `Decimal` Prisma → `NUMERIC(14,2)`; nunca `float`. `CHECK (>= 0)` salvo donde se
  indique. Aritmética con `decimal.js` en el dominio.
- **Aislamiento multi-tenant**: toda entidad de negocio referencia `userId` (FK a `User`) y se
  filtra por propietario en cada consulta. Índices compuestos `(userId, date)` donde aplica.
- **Auditoría**: timestamps `createdAt`/`updatedAt`; las acciones que mueven dinero escriben en
  `AuditLog`.
- **Moneda**: campo `currency` (default `'BOB'`) en entidades monetarias para multimoneda futura.
- **Enums** se definen en PostgreSQL (vía Prisma `enum`) y se reexportan desde `packages/shared`.

---

## Enums

| Enum | Valores |
|------|---------|
| `IncomeSource` | `TEACHING`, `FREELANCE`, `STORE`, `LOAN`, `BUSINESS`, `OTHER` |
| `IncomeStatus` | `RECEIVED`, `PENDING` |
| `ExpenseType` | `PERSONAL`, `FAMILY`, `BUSINESS` |
| `CategoryKind` | `INCOME`, `EXPENSE`, `BOTH` |
| `BusinessStatus` | `ACTIVE`, `INACTIVE` |
| `InterestType` | `FIXED`, `PERCENTAGE` |
| `LoanStatus` | `ACTIVE`, `PAID`, `OVERDUE`, `REFINANCED` |
| `StoreStatus` | `ACTIVE`, `INACTIVE` |
| `SubscriptionFrequency` | `MONTHLY`, `ANNUAL`, `WEEKLY` |
| `SubscriptionStatus` | `ACTIVE`, `PAUSED`, `CANCELLED` |
| `ServicePaymentStatus` | `PENDING`, `PAID` |
| `DebtStatus` | `ACTIVE`, `PAUSED`, `PAID`, `CANCELLED` |
| `PaymentMethod` | `CASH`, `BANK_TRANSFER`, `CARD`, `QR`, `OTHER` |
| `AuditAction` | `CREATE`, `UPDATE`, `DELETE` |

---

## Entidades

### User
Propietaria de todos los registros (FR-002, FR-047).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| name | string | NOT NULL |
| email | string | NOT NULL, **UNIQUE** |
| passwordHash | string | NOT NULL (argon2; FR-003) |
| currency | string | default `'BOB'` (preferencia) |
| createdAt | timestamptz | default now() |

**Relaciones**: 1—N con Income, Expense, Category, Business, Loan, Store, Subscription,
HouseholdService, AuditLog.

---

### Category
Categorías y subcategorías para clasificar ingresos y gastos; ampliable (FR-013).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL |
| name | string | NOT NULL |
| kind | CategoryKind | NOT NULL |
| parentId | UUID? | FK → Category (subcategoría); self-relation |
| createdAt | timestamptz | default now() |

**Restricciones**: UNIQUE `(userId, parentId, name)`. Una subcategoría hereda el `kind` de su padre.

---

### Income
Dinero recibido (US1, FR-004–FR-008).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL |
| source | IncomeSource | NOT NULL (FR-005) |
| categoryId | UUID? | FK → Category (kind INCOME/BOTH) |
| amount | Decimal(14,2) | NOT NULL, CHECK > 0 |
| currency | string | default `'BOB'` |
| date | date | NOT NULL (define periodo, FR-046) |
| description | string? | |
| paymentMethod | PaymentMethod | NOT NULL |
| status | IncomeStatus | NOT NULL default `PENDING` |
| businessId | UUID? | FK → Business (asociación opcional) |
| recurringIncomeId | UUID? | FK → RecurringIncome (NULL en ingresos manuales) |
| createdAt / updatedAt | timestamptz | |

**Índices**: `(userId, date)`, `(userId, source)`, `(userId, status)`, `(recurringIncomeId)`.
**Restricción**: `UNIQUE (recurringIncomeId, date)` — impide duplicar el mismo periodo de una
recurrencia (red de seguridad; el cursor `nextRunDate` de la plantilla es la idempotencia primaria).
**Nota**: pagos fraccionados = ingresos independientes, cada uno `RECEIVED` por su monto íntegro
(clarificación de la spec). Naturaleza personal/laboral/negocio se **deriva** de `source` (no se
almacena).

---

### RecurringIncome (Ingreso recurrente)
Plantilla que **autogenera** registros `Income` periódicos (US11, FR-049–FR-056). No es un movimiento
de dinero: el dinero son los `Income` que crea. Ver [extensions/recurring-income.md](./extensions/recurring-income.md).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL |
| source | IncomeSource | NOT NULL |
| categoryId | UUID? | FK → Category (kind INCOME/BOTH) |
| amount | Decimal(14,2) | NOT NULL, CHECK > 0 |
| currency | string | default `'BOB'` |
| description | string? | |
| paymentMethod | PaymentMethod | NOT NULL |
| businessId | UUID? | FK → Business (asociación opcional) |
| frequency | SubscriptionFrequency | NOT NULL (`MONTHLY`/`WEEKLY`/`ANNUAL`; enum reusado) |
| startDate | date | NOT NULL (primera ocurrencia; ancla de la regla) |
| endDate | date? | NULL = indefinido; no genera después de esta fecha; `>= startDate` |
| nextRunDate | date | NOT NULL (cursor: próxima fecha a generar; init = `startDate`) |
| lastGeneratedDate | date? | última fecha generada (diagnóstico) |
| status | SubscriptionStatus | NOT NULL default `ACTIVE` (`ACTIVE`/`PAUSED`/`CANCELLED`; enum reusado) |
| createdAt / updatedAt | timestamptz | |

**Índices**: `(userId, status)`, `(status, nextRunDate)` (barrido del cron).
**Generación**: cron diario crea un `Income` en estado `PENDING` por cada periodo vencido
(`nextRunDate <= hoy`, acotado por `endDate`), copiando los campos de la plantilla y enlazándolo vía
`Income.recurringIncomeId`. Idempotente y con *catch-up*; lógica en
[extensions/recurring-income.md](./extensions/recurring-income.md). Editar/cancelar la plantilla solo
afecta al futuro y **no** borra los `Income` ya generados.

---

### Expense
Dinero gastado (US2/US9, FR-009–FR-012, FR-039/FR-040).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL |
| categoryId | UUID | FK → Category, NOT NULL (FR-010; kind EXPENSE/BOTH) |
| amount | Decimal(14,2) | NOT NULL, CHECK > 0 |
| currency | string | default `'BOB'` |
| date | date | NOT NULL |
| description | string? | |
| paymentMethod | PaymentMethod | NOT NULL |
| type | ExpenseType | NOT NULL |
| businessId | UUID? | FK → Business (FR-011) |
| storeId | UUID? | FK → Store (gasto de tienda, FR-033) |
| forDaughter | boolean | default false (FR-039) |
| createdAt / updatedAt | timestamptz | |

**Índices**: `(userId, date)`, `(userId, categoryId)`, `(userId, type)`, `(userId, forDaughter)`.
**Regla**: si `forDaughter = true`, `categoryId` debe pertenecer a una categoría de gasto (las
categorías de hija — educación, alimentación, salud, ropa, recreación, transporte, otros — se
modelan como categorías de gasto del usuario).

---

### Business (Emprendimiento)
US5, FR-019–FR-021.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL |
| name | string | NOT NULL |
| type | string | NOT NULL |
| description | string? | |
| status | BusinessStatus | NOT NULL default `ACTIVE` |
| createdAt | timestamptz | |

**Utilidad** = Σ ingresos asociados − Σ gastos asociados, por periodo (calculada, FR-020).
**Eliminación**: bloqueada si tiene ingresos/gastos asociados, o exige reasignación (edge case).

---

### Loan (Préstamo)
US4, FR-022–FR-027, FR-048.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL |
| borrower | string | NOT NULL (prestatario) |
| principal | Decimal(14,2) | NOT NULL, CHECK > 0 |
| currency | string | default `'BOB'` |
| interestType | InterestType | NOT NULL |
| interestValue | Decimal(14,4) | NOT NULL, CHECK >= 0 (monto fijo o tasa % mensual) |
| date | date | NOT NULL |
| dueDate | date | NOT NULL, CHECK `dueDate >= date` |
| status | LoanStatus | NOT NULL default `ACTIVE` |
| notes | string? | |
| refinancedFromId | UUID? | FK → Loan (self; origen de refinanciamiento, FR-048) |
| createdAt / updatedAt | timestamptz | |

**Derivados (calculados, no almacenados)**:
- `paidAmount` = Σ pagos.
- `pendingBalance` = `principal − paidAmount` (capital). Al llegar a 0 → estado `PAID` (FR-024).
- `expectedInterest` según FR-026 (fijo: `interestValue`; porcentual: compuesto mensual).
- `OVERDUE` si `dueDate < hoy` y `pendingBalance > 0` (FR-025) — derivado en consulta.

**Transiciones de estado**: `ACTIVE → PAID` (saldo 0) · `ACTIVE → OVERDUE` (vencido con saldo,
derivado) · `ACTIVE → REFINANCED` (al refinanciar; se crea Loan nuevo con `principal = pendingBalance`
y `refinancedFromId = origen`).

---

### LoanPayment (Pago de préstamo)
FR-023.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| loanId | UUID | FK → Loan, NOT NULL |
| amount | Decimal(14,2) | NOT NULL, CHECK > 0 |
| date | date | NOT NULL |
| paymentMethod | PaymentMethod | NOT NULL |
| note | string? | |
| createdAt | timestamptz | |

**Regla**: la suma de pagos NO puede exceder `principal` pendiente; un pago que excede se rechaza o
se limita al saldo y cierra el préstamo (edge case). Hereda `userId` vía Loan.

---

### Store (Tienda)
US6, FR-028.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL |
| name | string | NOT NULL |
| description | string? | |
| status | StoreStatus | NOT NULL default `ACTIVE` |
| createdAt | timestamptz | |

---

### Product (Producto)
FR-029, FR-033.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| storeId | UUID | FK → Store, NOT NULL |
| name | string | NOT NULL |
| category | string? | |
| purchasePrice | Decimal(14,2) | NOT NULL, CHECK >= 0 |
| salePrice | Decimal(14,2) | NOT NULL, CHECK >= 0 |
| currentStock | int | NOT NULL, CHECK >= 0 (estado material) |
| minStock | int | NOT NULL default 0, CHECK >= 0 |
| createdAt / updatedAt | timestamptz | |

**Stock bajo** = `currentStock < minStock` (señalado, FR-033). `currentStock` se actualiza
transaccionalmente con cada venta.

---

### Sale (Venta)
FR-030–FR-032.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| storeId | UUID | FK → Store, NOT NULL |
| productId | UUID | FK → Product, NOT NULL |
| quantity | int | NOT NULL, CHECK > 0 |
| unitPrice | Decimal(14,2) | NOT NULL, CHECK >= 0 (precio de venta al momento) |
| unitCost | Decimal(14,2) | NOT NULL, CHECK >= 0 (precio de compra al momento) |
| total | Decimal(14,2) | NOT NULL = unitPrice × quantity |
| date | date | NOT NULL |
| createdAt | timestamptz | |

**Reglas**: en una transacción, valida `currentStock >= quantity` (si no, rechaza, FR-031),
descuenta stock (FR-030) y calcula utilidad `(unitPrice − unitCost) × quantity` (FR-032).
`unitPrice`/`unitCost` se copian del producto al vender para preservar histórico.

---

### Subscription (Suscripción)
US7, FR-034–FR-036.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL |
| name | string | NOT NULL |
| category | string? | |
| amount | Decimal(14,2) | NOT NULL, CHECK > 0 |
| currency | string | default `'BOB'` |
| frequency | SubscriptionFrequency | NOT NULL |
| nextPaymentDate | date | NOT NULL |
| paymentMethod | PaymentMethod | NOT NULL |
| status | SubscriptionStatus | NOT NULL default `ACTIVE` |
| createdAt / updatedAt | timestamptz | |

**Gasto mensual** (solo `ACTIVE`): MONTHLY = amount; ANNUAL = amount/12; WEEKLY = amount×52/12.

---

### HouseholdService (Servicio del hogar)
US8, FR-037–FR-038. Recurrencia (US12, FR-062–FR-064): ver
[extensions/services-recurrence.md](./extensions/services-recurrence.md).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL |
| name | string | NOT NULL (luz, agua, gas, internet, telefonía, alquiler, expensas, otros) |
| recurring | boolean | default false (autogenera pagos) |
| frequency | SubscriptionFrequency? | requerido si recurring |
| defaultAmount | Decimal(14,2)? | CHECK > 0; estimado/fijo para la generación |
| variableAmount | boolean | default false (monto cambia: luz/agua) |
| startDate | date? | ancla de la recurrencia |
| nextDueDate | date? | cursor de próxima generación |
| createdAt | timestamptz | |

**Índice**: `(recurring, nextDueDate)`.
**Relación**: 1—N con ServicePayment (histórico por servicio, FR-038).
**Generación**: cron diario crea un `ServicePayment` `PENDING` por periodo vencido (idempotente,
catch-up). En servicios variables el monto se ajusta antes de pagar.

---

### ServicePayment (Pago de servicio)
FR-037–FR-038.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| serviceId | UUID | FK → HouseholdService, NOT NULL |
| amount | Decimal(14,2) | NOT NULL, CHECK > 0 |
| currency | string | default `'BOB'` |
| dueDate | date | NOT NULL |
| paidDate | date? | NULL hasta pagar |
| status | ServicePaymentStatus | NOT NULL default `PENDING` |
| createdAt / updatedAt | timestamptz | |

**Transición**: `PENDING → PAID` registra `paidDate`. Próximos pagos = `PENDING` ordenados por
`dueDate`.

---

### Debt (Deuda / pasivo)
US13, FR-057–FR-061. Lo que **el usuario debe** (hipoteca, crédito de auto) — opuesto a `Loan` (por
cobrar). Ver [extensions/debts.md](./extensions/debts.md).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL |
| creditor | string | NOT NULL (acreedor) |
| description | string? | |
| principal | Decimal(14,2) | NOT NULL, CHECK > 0 (monto financiado) |
| currency | string | default `'BOB'` |
| interestRate | Decimal(14,4)? | CHECK >= 0 (% anual, informativo) |
| installmentAmount | Decimal(14,2) | NOT NULL, CHECK > 0 (cuota) |
| installments | int | NOT NULL, CHECK > 0 (nº de cuotas) |
| frequency | SubscriptionFrequency | NOT NULL default `MONTHLY` |
| startDate | date | NOT NULL (primera cuota) |
| nextDueDate | date | NOT NULL (cursor de generación) |
| status | DebtStatus | NOT NULL default `ACTIVE` |
| createdAt / updatedAt | timestamptz | |

**Índices**: `(userId, status)`, `(status, nextDueDate)`.
**Cálculos** (no persistidos, FR-045): `saldo = cuota × nº cuotas − Σ pagadas`. `PAID` cuando todas
las cuotas están pagadas.

---

### DebtPayment (Cuota de deuda)
FR-058–FR-060. Cuota autogenerada por periodo.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| debtId | UUID | FK → Debt, NOT NULL |
| amount | Decimal(14,2) | NOT NULL, CHECK > 0 |
| currency | string | default `'BOB'` |
| dueDate | date | NOT NULL |
| paidDate | date? | NULL hasta pagar |
| status | ServicePaymentStatus | NOT NULL default `PENDING` |
| note | string? | |
| createdAt | timestamptz | |

**Restricción**: UNIQUE `(debtId, dueDate)` (idempotencia de la generación).
**Generación**: cron diario crea la cuota `PENDING` de cada periodo vencido, hasta completar
`installments` (nunca más); idempotente y con catch-up.

---

### AuditLog (inmutable)
Principio V — acciones que modifican dinero/saldos.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User, NOT NULL (actor) |
| action | AuditAction | NOT NULL |
| entity | string | NOT NULL (p. ej. `Income`, `LoanPayment`, `Sale`) |
| entityId | UUID | NOT NULL |
| snapshot | jsonb? | datos mínimos relevantes |
| createdAt | timestamptz | default now() |

**Append-only**: sin endpoints de UPDATE/DELETE. Se escribe en la misma transacción que la
operación auditada.

---

## Diagrama de relaciones (resumen)

```text
User 1───N Income ───N? Business
User 1───N RecurringIncome 1───N Income   (Income.recurringIncomeId, opcional)
User 1───N Expense ──N? Business, N? Store, (forDaughter)
User 1───N Category ──N? Category (parent)
User 1───N Business
User 1───N Loan 1───N LoanPayment
        Loan ───? Loan (refinancedFrom)
User 1───N Debt 1───N DebtPayment
User 1───N Store 1───N Product 1───N Sale
User 1───N Subscription
User 1───N HouseholdService 1───N ServicePayment
        HouseholdService ──(recurring)→ autogenera ServicePayment
User 1───N AuditLog
```

## Reglas transversales

- **FR-045**: ningún total/saldo/utilidad se persiste precalculado (excepto `currentStock`); se
  recalcula en cada consulta a partir de los registros vigentes.
- **FR-046**: la pertenencia a periodo se determina por la fecha registrada (`date` / `dueDate` /
  `nextPaymentDate` según corresponda).
- **Aislamiento**: cada caso de uso recibe `userId` autenticado; los repos filtran por propietario
  y las FKs encadenan al `User` (SC-010).
