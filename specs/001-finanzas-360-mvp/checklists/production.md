# Production Readiness Checklist: Finanzas 360 — Sistema Financiero Personal

**Purpose**: Validar la **calidad de los requisitos** (no la implementación) antes de pasar a
producción un sistema financiero personal. Cada ítem pregunta si los requisitos están completos,
claros, consistentes, medibles y con cobertura suficiente para un dominio que maneja dinero y datos
personales. Usar como **puerta formal de release**.
**Created**: 2026-06-03
**Feature**: [spec.md](../spec.md) · [plan.md](../plan.md) · [constitution](../../../.specify/memory/constitution.md)

**Note**: "Unit tests for requirements" — testea si los requisitos están bien escritos, no si el
código funciona.

## Seguridad y privacidad financiera

- [ ] CHK001 ¿Se especifican requisitos de autenticación para **todos** los recursos que exponen información financiera, sin excepciones? [Coverage, Spec §FR-001]
- [ ] CHK002 ¿El requisito de aislamiento multi-tenant está definido de forma inequívoca para **cada** entidad (ingresos, gastos, préstamos, tiendas, etc.)? [Clarity, Spec §FR-002, §FR-047]
- [ ] CHK003 ¿El requisito de almacenamiento de contraseñas indica un estándar explícito (hashing, prohibición de texto plano) y no solo "de forma segura"? [Clarity, Spec §FR-003]
- [ ] CHK004 ¿Existen requisitos para la gestión de secretos (variables de entorno / gestor de secretos) y la prohibición de credenciales en el repositorio? [Gap, Constitution §V]
- [ ] CHK005 ¿Se documentan requisitos de cifrado en tránsito (TLS) para el entorno de producción? [Gap, Constitution §V]
- [ ] CHK006 ¿Está definido **qué acciones** que modifican dinero deben registrarse en el log de auditoría inmutable, con qué campos (quién, qué, cuándo)? [Completeness, Constitution §V]
- [ ] CHK007 ¿Es consistente la cobertura de auditoría entre módulos (p. ej. ¿los pagos de servicios y cambios de suscripción están incluidos igual que ingresos/gastos)? [Consistency, Spec §FR-036/§FR-038]
- [ ] CHK008 ¿Se especifican requisitos de expiración y revocación de sesión/token? [Gap]
- [ ] CHK009 ¿Existen requisitos de protección contra fuerza bruta / límite de intentos en autenticación? [Gap]
- [ ] CHK010 ¿Está definido el comportamiento ante fallo de autorización (denegar por defecto, sin revelar existencia de recursos ajenos)? [Coverage, Spec §SC-010]

## Precisión y corrección de cálculos monetarios

- [ ] CHK011 ¿El requisito de precisión monetaria (tipos decimales exactos, prohibición de punto flotante) está especificado para todas las capas (UI, dominio, BD)? [Clarity, Constitution §IV]
- [ ] CHK012 ¿Se define explícitamente el modo de redondeo y el número de decimales aplicado a todos los cálculos? [Gap]
- [ ] CHK013 ¿El requisito de cálculo de interés es inequívoco, incluyendo capitalización, periodos y fechas límite? [Clarity, Spec §FR-026]
- [ ] CHK014 ¿Se especifica el requisito de recálculo de totales/saldos/utilidades al crear, editar o eliminar registros dependientes? [Completeness, Spec §FR-045]
- [ ] CHK015 ¿La regla de pertenencia de un registro a un periodo (por fecha registrada) está definida sin ambigüedad? [Clarity, Spec §FR-046]
- [ ] CHK016 ¿Pueden "balance neto", "utilidad" y "saldo pendiente" calcularse objetivamente a partir de entradas definidas? [Measurability, Spec §FR-014/§FR-020/§FR-024]
- [ ] CHK017 ¿El prorrateo mensual de suscripciones está cuantificado para cada frecuencia (mensual/anual/semanal)? [Clarity, Spec §FR-035]
- [ ] CHK018 ¿Los requisitos de descuento de stock y rechazo por stock insuficiente son inequívocos y transaccionales? [Clarity, Spec §FR-030/§FR-031]

## Criterios de aceptación medibles

- [ ] CHK019 ¿Los objetivos de rendimiento (dashboard <3 s, reportes <5 s) incluyen las condiciones de carga/datos bajo las que se miden? [Gap, Spec §SC-002/§SC-003]
- [ ] CHK020 ¿El criterio "registrar ingreso/gasto en <30 s" es medible y está acotado a una condición de uso concreta? [Clarity, Spec §SC-001]
- [ ] CHK021 ¿Todos los criterios de éxito son tecnológicamente agnósticos y objetivamente verificables? [Acceptance Criteria, Spec §Success Criteria]
- [ ] CHK022 ¿Existe un esquema de IDs de requisitos y criterios de aceptación que permita trazabilidad extremo a extremo? [Traceability]

## Cobertura de escenarios y casos límite

- [ ] CHK023 ¿Se definen requisitos para montos inválidos (negativos / no numéricos) en ingresos, gastos, pagos y precios? [Coverage, Spec §Edge Cases]
- [ ] CHK024 ¿Está definido el requisito para un pago que excede el saldo pendiente de un préstamo? [Coverage, Spec §Edge Cases]
- [ ] CHK025 ¿Se especifica el comportamiento de dashboard y reportes ante un periodo sin datos (estado vacío legible)? [Coverage, Spec §Edge Cases]
- [ ] CHK026 ¿Están definidos los requisitos de eliminación de entidades con dependencias para emprendimiento, **tienda y préstamo** (no solo emprendimiento)? [Coverage, Spec §Edge Cases]
- [ ] CHK027 ¿El flujo de refinanciamiento tiene requisitos completos (cierre del origen, traslado de capital, descarte de interés, trazabilidad)? [Completeness, Spec §FR-048]
- [ ] CHK028 ¿Se definen requisitos para ediciones concurrentes que afectan saldos o stock? [Coverage, Gap]

## Resiliencia, recuperación y operación (producción)

- [ ] CHK029 ¿Existen requisitos de respaldo (backup) y restauración de la base de datos financiera? [Gap, Recovery]
- [ ] CHK030 ¿Los requisitos de migración de esquema exigen versionado y reversibilidad? [Completeness, Constitution §IV]
- [ ] CHK031 ¿Se especifican requisitos de integridad transaccional para operaciones de varios pasos (venta, pago de préstamo, refinanciamiento)? [Completeness]
- [ ] CHK032 ¿Hay requisitos de disponibilidad / tiempo de actividad para producción? [Gap, NFR]
- [ ] CHK033 ¿Se definen requisitos de monitoreo, alertas y logging para incidentes en producción? [Gap, NFR]
- [ ] CHK034 ¿Existen requisitos de retención, exportación y eliminación de datos personales (privacidad)? [Gap]

## No funcionales: experiencia móvil y reportes

- [ ] CHK035 ¿Los criterios mobile-first son medibles (breakpoints, tamaño de objetivos táctiles, presupuesto de bundle)? [Measurability, Constitution §VI]
- [ ] CHK036 ¿Los requisitos de exportación a PDF/Excel especifican contenido y fidelidad esperados? [Completeness, Spec §FR-043]
- [ ] CHK037 ¿El requisito de "gráficos simples, entendibles sin conocimientos contables" es cuantificable o tiene criterios objetivos? [Ambiguity, Spec §FR-018/§FR-042]

## Dependencias, supuestos y consistencia

- [ ] CHK038 ¿El supuesto de conectividad estable (sin uso offline) está documentado y validado para producción? [Assumption, Spec §Assumptions]
- [ ] CHK039 ¿El supuesto de moneda (BOB por defecto, multimoneda futura no disruptiva) está validado en los requisitos? [Assumption, Spec §FR-044]
- [ ] CHK040 ¿La regla de derivación del estado "vencido" es consistente entre la lista de préstamos y el dashboard? [Consistency, Spec §FR-025/§FR-027]
- [ ] CHK041 ¿Las reglas de mapeo de ingresos a naturaleza personal/laboral/negocio están definidas y son consistentes donde se usan? [Clarity, Spec §FR-017]

## Notes

- Marcar como completado: `[x]`
- Cada ítem evalúa **el requisito**, no el código. Un "fallo" significa que el requisito está
  ausente, ambiguo, inconsistente o no medible → debe corregirse en `spec.md`/`plan.md` antes del
  release.
- Ítems vinculados a hallazgos de `/speckit-analyze`: CHK007 (audit en US7/US8 = N1), CHK026
  (eliminación con dependencias = G1), CHK037 (gráficos = A1).
