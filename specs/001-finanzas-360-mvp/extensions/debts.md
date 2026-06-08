# Extensión de diseño — Deudas / pasivos (hipotecas, créditos)

**Feature padre**: `001-finanzas-360-mvp` · **Fecha**: 2026-06-06 · **Estado**: implementado
**Relacionado**: [data-model.md](../data-model.md), [recurring-income.md](./recurring-income.md)

## Resumen

Nuevo módulo para las **deudas del usuario** (lo que TÚ debes): hipotecas, crédito de auto, etc.
Es el **opuesto** del módulo Préstamos (`Loan`), que modela dinero **prestado a terceros** (por
cobrar). Por eso las deudas viven en su propio sector y no contaminan el "total por cobrar".

Cada deuda tiene **cuota fija**, **nº de cuotas** y **saldo pendiente** calculado. La cuota de cada
periodo se **autogenera** como `DebtPayment` en estado `PENDING` (mismo motor recurrente), y el
usuario la marca pagada. Al pagarse todas, la deuda pasa a `PAID`.

## Modelo de datos

### Debt
`id, userId, creditor, description?, principal, currency, interestRate?, installmentAmount,
installments, frequency (default MONTHLY), startDate, nextDueDate, status (DebtStatus), createdAt,
updatedAt`. Índices `(userId, status)`, `(status, nextDueDate)`. CHECK: `principal>0`,
`installmentAmount>0`, `installments>0`, `interestRate>=0`.

### DebtPayment
`id, debtId, amount, currency, dueDate, paidDate?, status (ServicePaymentStatus), note?, createdAt`.
UNIQUE `(debtId, dueDate)`. Idempotencia de la generación.

### Enum DebtStatus
`ACTIVE | PAUSED | PAID | CANCELLED`.

**Cálculos (no persistidos, FR-045)**: `total = cuota × nº cuotas`; `saldo = total − Σ pagadas`;
`cuotas pagadas = nº de DebtPayment PAID`.

## Generación

Cron diario (`RECURRING_DEBT_CRON`, default `15 0 * * *`) → `GenerateDueDebtInstallments`: genera la
cuota PENDING de cada periodo vencido **hasta completar el nº de cuotas** (nunca más), idempotente
(cursor + UNIQUE), catch-up, AuditLog. Solo deudas `ACTIVE`.

## Endpoints

`GET/POST /debts`, `GET/PATCH/DELETE /debts/:id` (DELETE = cancelar), `POST /debts/:id/pause|resume`,
`GET /debts/:id/payments`, `POST /debts/payments/:paymentId/pay`, `GET /debts/summary`.

## FRs

- **FR-057**: Los usuarios MUST poder registrar deudas (acreedor, monto financiado, tasa opcional,
  cuota, nº de cuotas, frecuencia, fecha de inicio); el saldo inicial = cuota × nº cuotas.
- **FR-058**: El sistema MUST autogenerar la cuota `PENDING` de cada periodo; pausar/cancelar detiene
  la generación. La generación es idempotente y con catch-up.
- **FR-059**: La generación MUST NOT crear más cuotas que el número pactado.
- **FR-060**: Al pagarse todas las cuotas, la deuda MUST pasar a estado `PAID`.
- **FR-061**: El sistema MUST calcular el saldo pendiente total y la cuota mensual equivalente, y
  listar las próximas cuotas a vencer.
- **FR-062..FR-064**: ver [services-recurrence.md](./services-recurrence.md).
