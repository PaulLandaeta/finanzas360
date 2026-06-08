# Extensión de diseño — Servicios del hogar recurrentes

**Feature padre**: `001-finanzas-360-mvp` · **Fecha**: 2026-06-06 · **Estado**: implementado
**Relacionado**: [data-model.md](../data-model.md), [recurring-income.md](./recurring-income.md)

## Resumen

Los servicios del hogar (luz, agua, internet) pueden marcarse como **recurrentes**: el sistema
autogenera un `ServicePayment` en estado `PENDING` cada periodo, reutilizando el mismo motor que los
ingresos recurrentes (`RecurrenceRule` + `Clock` + cron diario).

- **Fijo (internet)**: `defaultAmount` es el monto exacto; el pendiente se genera listo.
- **Variable (luz, agua)**: `variableAmount = true`; el pendiente se genera con el estimado y el
  usuario lo ajusta al llegar la factura (`PATCH /services/payments/:id`).

## Modelo de datos (delta de `HouseholdService`)

| Campo nuevo | Tipo | Reglas |
|-------------|------|--------|
| recurring | boolean | default false |
| frequency | SubscriptionFrequency? | requerido si recurring |
| defaultAmount | Decimal(14,2)? | `> 0`; requerido si recurring (estimado/fijo) |
| variableAmount | boolean | default false (pista de UI) |
| startDate | date? | ancla de la regla |
| nextDueDate | date? | cursor de próxima generación |

**Índice**: `(recurring, nextDueDate)`. **CHECK**: `defaultAmount > 0`.

## Generación

Cron diario (`RECURRING_SERVICE_CRON`, default `10 0 * * *`) → `GenerateDueServicePayments`:
genera un `ServicePayment` PENDING por cada periodo vencido (catch-up), idempotente
(cursor `nextDueDate` + `existsPayment(serviceId, dueDate)`), aísla fallos por servicio, escribe
`AuditLog`. El monto es `defaultAmount`; en variables el usuario lo edita antes de pagar.

## Endpoints añadidos

- `PATCH /services/:id` — editar servicio (incluye config de recurrencia).
- `PATCH /services/payments/:id` — ajustar el monto de un pago PENDING (servicios variables).
- `POST /services` ahora acepta `recurring`/`frequency`/`defaultAmount`/`variableAmount`/`startDate`.

## FRs

- **FR-062**: Los usuarios MUST poder marcar un servicio como recurrente (frecuencia, fecha de inicio,
  monto estimado) y el sistema MUST autogenerar su pago `PENDING` cada periodo.
- **FR-063**: En servicios de monto variable, los usuarios MUST poder ajustar el monto del pago
  pendiente antes de marcarlo pagado.
- **FR-064**: La generación MUST ser idempotente y recuperar periodos perdidos (catch-up).
