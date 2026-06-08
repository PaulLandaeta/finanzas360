# API Contracts — Finanzas 360

Contrato REST entre `apps/web` y `apps/api`. La definición autoritativa está en
[`openapi.yaml`](./openapi.yaml) (OpenAPI 3.1). Los tipos y esquemas Zod derivados viven en
`packages/shared` y son la única fuente de validación compartida front/back.

## Convenciones

- **Base path**: `/api/v1`. Respuestas y peticiones en JSON (`application/json`); exportes en
  `application/pdf` y `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`.
- **Autenticación**: `Authorization: Bearer <jwt>` en todos los endpoints salvo `/auth/register` y
  `/auth/login`. Sin token o token inválido → `401`.
- **Aislamiento multi-tenant**: el `userId` se toma del JWT, **nunca** del cuerpo/query. Acceder a
  un recurso de otro usuario → `404` (no se revela existencia).
- **Dinero**: montos como **string decimal** (p. ej. `"1500.00"`) para preservar precisión exacta;
  nunca número de punto flotante.
- **Fechas**: `date` en formato `YYYY-MM-DD`; timestamps en ISO-8601 UTC.
- **Periodo**: filtros de mes/año vía `?month=1..12&year=YYYY`; la pertenencia se calcula por la
  fecha registrada del recurso.
- **Paginación**: `?page` (1-based) y `?pageSize` (default 20, máx 100); respuesta con
  `{ data, page, pageSize, total }`.
- **Errores**: forma uniforme `{ "error": { "code": string, "message": string, "details"?: object } }`.
  Códigos: `VALIDATION_ERROR` (400), `UNAUTHENTICATED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404),
  `CONFLICT` (409, p. ej. stock insuficiente / pago excede saldo), `UNPROCESSABLE` (422).
- **Validación**: toda entrada se valida con Zod en el límite (Principio V); errores → `400`
  `VALIDATION_ERROR` con `details` por campo.

## Mapa de recursos

| Grupo | Recursos | Historias / FR |
|-------|----------|-----------------|
| Auth | `/auth/register`, `/auth/login`, `/auth/me` | FR-001/003/047 |
| Ingresos | `/incomes` | US1, FR-004–008 |
| Gastos | `/expenses` | US2/US9, FR-009–012, 039–040 |
| Categorías | `/categories` | FR-013 |
| Dashboard | `/dashboard` | US3, FR-014–018 |
| Emprendimientos | `/businesses`, `/businesses/{id}/summary`, `/businesses/comparison` | US5, FR-019–021 |
| Préstamos | `/loans`, `/loans/{id}/payments`, `/loans/{id}/refinance`, `/loans/summary` | US4, FR-022–027, 048 |
| Tiendas | `/stores`, `/stores/{id}/products`, `/stores/{id}/sales`, `/stores/comparison` | US6, FR-028–033 |
| Suscripciones | `/subscriptions`, `/subscriptions/summary` | US7, FR-034–036 |
| Servicios del hogar | `/services`, `/services/{id}/payments` | US8, FR-037–038 |
| Reportes | `/reports/monthly`, `/reports/comparison`, `/reports/export` | US10, FR-041–043 |

Las operaciones que crean/editan/eliminan dinero o saldos generan un registro en `AuditLog`
(Principio V), transparente para el cliente.
