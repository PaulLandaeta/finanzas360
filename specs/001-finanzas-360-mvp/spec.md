# Feature Specification: Finanzas 360 — Gestión Financiera Personal y de Emprendimientos

**Feature Branch**: `001-finanzas-360-mvp`

**Created**: 2026-06-03

**Status**: Draft

**Input**: User description: "PRD — Sistema de Gestión Financiera Personal y de Emprendimientos (Finanzas 360)"

## Clarifications

### Session 2026-06-03

- Q: Para interés porcentual en préstamos, ¿cómo se calcula el interés esperado? → A: Interés compuesto periódico (capitaliza por periodo mensual hasta la fecha límite).
- Q: ¿El MVP es de un solo usuario o multiusuario desde el inicio? → A: Multi-usuario con aislamiento de datos (multi-tenant), un solo rol (administrador), con registro abierto.
- Q: ¿Cómo funciona el estado "refinanciado" de un préstamo? → A: Se cierra el préstamo actual (estado "refinanciado") y su saldo de capital pendiente se traslada como un nuevo préstamo, eliminando el interés pendiente del original.
- Q: ¿El estado "parcial" de un ingreso requiere rastrear un monto recibido parcial? → A: No. Se elimina "parcial"; los ingresos son "recibido" o "pendiente". Los pagos fraccionados (p. ej. sueldo por quincenas) se registran como ingresos independientes, cada uno "recibido" por el monto íntegro de esa quincena.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar y consultar ingresos (Priority: P1)

El usuario registra el dinero que recibe desde sus distintas fuentes (docencia, freelance,
tiendas, préstamos, emprendimientos, otros) y consulta el total recibido en un periodo.

**Why this priority**: Sin el registro de ingresos no existe información base para conocer
cuánto dinero entra; es la mitad fundamental de la fotografía financiera y entrega valor por
sí sola (saber cuánto se ingresó por mes y fuente).

**Independent Test**: Crear varios ingresos de distintas fuentes en un mes, filtrarlos por
fuente y estado, y verificar que el sistema muestra el total correcto del periodo.

**Acceptance Scenarios**:

1. **Given** el usuario autenticado, **When** registra un ingreso con fecha, fuente,
   categoría, monto, método de pago y estado "recibido", **Then** el ingreso aparece en la
   lista y suma al total del periodo correspondiente.
2. **Given** un ingreso existente en estado "pendiente", **When** el usuario lo marca como
   "recibido", **Then** su estado se actualiza y se refleja en los totales de recibido.
3. **Given** varios ingresos en un mes, **When** el usuario filtra por fuente, categoría,
   mes y estado, **Then** la lista y el total mostrado corresponden solo a los registros que
   cumplen el filtro.
4. **Given** un ingreso existente, **When** el usuario lo edita o elimina, **Then** los
   cambios se reflejan inmediatamente en la lista y en los totales.

---

### User Story 2 - Registrar y clasificar gastos (Priority: P1)

El usuario registra sus gastos personales, familiares y de negocio, clasificándolos por
categoría/subcategoría y, cuando corresponde, asociándolos a un emprendimiento.

**Why this priority**: Es la otra mitad fundamental de la fotografía financiera; permite
saber en qué se usa el dinero y entrega valor inmediato sin depender de otros módulos.

**Independent Test**: Registrar gastos en varias categorías y tipos (personal, familiar,
negocio), filtrarlos por mes/categoría/tipo y verificar que el total por categoría es correcto.

**Acceptance Scenarios**:

1. **Given** el usuario autenticado, **When** registra un gasto con fecha, categoría,
   subcategoría, monto, método de pago y tipo de gasto, **Then** el gasto se guarda y suma al
   total de su categoría.
2. **Given** un gasto de tipo "negocio", **When** el usuario lo asocia a un emprendimiento,
   **Then** el gasto queda vinculado a ese emprendimiento y aparece en sus reportes.
3. **Given** gastos de un mes, **When** el usuario filtra por mes, categoría y tipo,
   **Then** la lista y los totales mostrados corresponden al filtro aplicado.
4. **Given** un gasto existente, **When** el usuario lo edita o elimina, **Then** los totales
   por categoría se recalculan correctamente.

---

### User Story 3 - Ver dashboard financiero mensual (Priority: P1)

El usuario consulta un resumen del mes seleccionado con ingresos, gastos, balance neto y los
principales indicadores, para saber si está ganando o perdiendo dinero.

**Why this priority**: Es la propuesta de valor central del producto: convertir registros
dispersos en una decisión clara. Aporta valor en cuanto existan ingresos y gastos registrados.

**Independent Test**: Con ingresos y gastos cargados en un mes, abrir el dashboard, cambiar el
filtro de mes/año y verificar que totales, balance y desgloses corresponden al periodo elegido.

**Acceptance Scenarios**:

1. **Given** ingresos y gastos registrados en un mes, **When** el usuario abre el dashboard,
   **Then** ve el total de ingresos, total de gastos y balance neto del mes actual.
2. **Given** el dashboard, **When** el usuario cambia el filtro de mes y año, **Then** todos
   los indicadores se recalculan para ese periodo.
3. **Given** datos del periodo, **When** se renderiza el dashboard, **Then** muestra ingresos
   por fuente, gastos por categoría, emprendimientos más rentables, total prestado, total
   pendiente por cobrar, próximos pagos de servicios y próximas suscripciones a vencer.
4. **Given** los ingresos del periodo, **When** se presenta el resumen, **Then** se diferencian
   los ingresos personales, laborales y de negocios.

---

### User Story 4 - Gestionar préstamos de dinero y sus pagos (Priority: P2)

El usuario registra préstamos otorgados a terceros, anota pagos parciales y conoce el saldo
pendiente, el interés esperado y los préstamos vencidos.

**Why this priority**: Es un dolor explícito del usuario (saber cuánto le deben), pero depende
de tener primero la base financiera; entrega valor diferenciado una vez cubierto el núcleo.

**Independent Test**: Crear un préstamo, registrar uno o varios pagos parciales y verificar que
el saldo pendiente disminuye y que el préstamo se marca como pagado cuando llega a cero.

**Acceptance Scenarios**:

1. **Given** el usuario autenticado, **When** registra un préstamo con prestatario, monto,
   fecha, fecha límite, interés y tipo de interés, **Then** el préstamo queda activo con su
   saldo pendiente inicial.
2. **Given** un préstamo activo, **When** el usuario registra un pago parcial, **Then** el
   saldo pendiente se reduce por el monto pagado.
3. **Given** un préstamo cuyo saldo pendiente llega a cero, **When** se registra el último
   pago, **Then** el préstamo cambia automáticamente a estado "pagado".
4. **Given** un préstamo cuya fecha límite ya pasó y tiene saldo pendiente, **When** se
   consulta la lista, **Then** aparece marcado como "vencido".
5. **Given** préstamos activos, **When** el usuario consulta el total por cobrar, **Then** el
   sistema muestra la suma de saldos pendientes y el interés esperado.

---

### User Story 5 - Gestionar emprendimientos y su utilidad (Priority: P2)

El usuario administra varios emprendimientos por separado, asocia ingresos y gastos a cada uno
y conoce su utilidad para comparar rentabilidad.

**Why this priority**: Responde a la pregunta "¿qué negocio me conviene?", de alto valor, pero
requiere que ingresos y gastos ya puedan asociarse a un emprendimiento.

**Independent Test**: Crear dos emprendimientos, asociar ingresos y gastos a cada uno y verificar
que la utilidad calculada (ingresos − gastos) y la comparación entre ambos son correctas.

**Acceptance Scenarios**:

1. **Given** el usuario autenticado, **When** crea un emprendimiento con nombre, tipo,
   descripción y estado, **Then** queda disponible para asociar ingresos y gastos.
2. **Given** ingresos y gastos asociados a un emprendimiento, **When** el usuario consulta su
   detalle, **Then** ve sus ingresos, sus gastos y su utilidad del periodo.
3. **Given** varios emprendimientos con movimientos, **When** el usuario los compara, **Then**
   el sistema indica cuál genera mayor utilidad.

---

### User Story 6 - Gestionar tiendas, productos y ventas (Priority: P2)

El usuario administra 2 o más tiendas, registra productos con stock, registra ventas que
descuentan stock automáticamente y conoce la utilidad por tienda.

**Why this priority**: Aporta control operativo de un negocio concreto del usuario; es valioso
pero más complejo y puede entregarse después del núcleo financiero.

**Independent Test**: Crear una tienda y un producto con stock, registrar una venta y verificar
que el stock disminuye, que la utilidad de la venta se calcula y que se alerta el stock bajo.

**Acceptance Scenarios**:

1. **Given** una tienda creada, **When** el usuario registra un producto con precio de compra,
   precio de venta, stock actual y stock mínimo, **Then** el producto queda disponible para
   vender.
2. **Given** un producto con stock suficiente, **When** el usuario registra una venta por una
   cantidad, **Then** el stock se descuenta automáticamente y se calcula la utilidad de la venta.
3. **Given** un producto con stock insuficiente, **When** el usuario intenta venderlo por una
   cantidad mayor al stock, **Then** el sistema rechaza la venta y muestra un mensaje claro.
4. **Given** un producto cuyo stock cae por debajo del mínimo, **When** se consulta el inventario,
   **Then** el producto aparece señalado con stock bajo.
5. **Given** varias tiendas con ventas y gastos, **When** el usuario las compara, **Then** ve la
   utilidad de cada tienda.

---

### User Story 7 - Gestionar suscripciones recurrentes (Priority: P3)

El usuario registra sus suscripciones digitales, conoce su gasto mensual total en suscripciones
y los próximos vencimientos para identificar gastos innecesarios.

**Why this priority**: Resuelve un objetivo concreto (reducir gastos), pero es complementario al
núcleo de ingresos/gastos/dashboard.

**Independent Test**: Registrar suscripciones con distintas frecuencias, verificar el gasto
mensual total calculado y la lista de próximos vencimientos; cancelar una y confirmar que deja de
contar en próximos pagos.

**Acceptance Scenarios**:

1. **Given** el usuario autenticado, **When** registra una suscripción con nombre, categoría,
   monto, frecuencia, fecha de próximo pago y método de pago, **Then** queda en estado "activa".
2. **Given** suscripciones activas, **When** el usuario consulta el resumen, **Then** ve el gasto
   mensual total en suscripciones y los próximos vencimientos.
3. **Given** una suscripción activa, **When** el usuario la cancela o pausa, **Then** deja de
   aparecer en próximos pagos y de sumar al gasto mensual.

---

### User Story 8 - Gestionar servicios del hogar (Priority: P3)

El usuario registra los pagos de servicios recurrentes del hogar (luz, agua, gas, internet, etc.),
ve los próximos pagos y el histórico por servicio.

**Why this priority**: Mejora la previsión de gastos del hogar; valioso pero no bloqueante para el
MVP central.

**Independent Test**: Registrar pagos de varios servicios, marcar uno como pagado y verificar que
los próximos pagos y el histórico por servicio se muestran correctamente.

**Acceptance Scenarios**:

1. **Given** el usuario autenticado, **When** registra un servicio del hogar con nombre, monto y
   fecha de vencimiento, **Then** aparece en la lista de próximos pagos.
2. **Given** un servicio con pago pendiente, **When** el usuario lo marca como pagado, **Then** su
   estado cambia y queda registrado con su fecha de pago.
3. **Given** un servicio con varios pagos, **When** el usuario consulta su histórico, **Then** ve
   todos los pagos realizados de ese servicio.

---

### User Story 9 - Diferenciar y analizar gastos de la hija (Priority: P3)

El usuario clasifica los gastos de su hija por categoría, los diferencia de los gastos generales
del hogar y analiza su evolución mensual.

**Why this priority**: Es un análisis específico del presupuesto familiar; depende del registro de
gastos (US2) y aporta detalle adicional.

**Independent Test**: Registrar gastos asignados a la hija en distintas categorías y meses, y
verificar que el total mensual y la evolución se muestran separados de los gastos generales.

**Acceptance Scenarios**:

1. **Given** el registro de gastos, **When** el usuario marca un gasto como correspondiente a la
   hija con su categoría, **Then** queda diferenciado de los gastos generales del hogar.
2. **Given** gastos de la hija en varios meses, **When** el usuario consulta el resumen, **Then**
   ve el total mensual y la evolución de esos gastos.

---

### User Story 10 - Generar reportes financieros mensuales (Priority: P3)

El usuario selecciona un mes/año y obtiene reportes (balance, ingresos por fuente, gastos por
categoría, utilidad por emprendimiento/tienda, préstamos, suscripciones) y los exporta.

**Why this priority**: Consolida y comunica la información; aporta más valor cuando los demás
módulos ya están registrando datos.

**Independent Test**: Con datos cargados en un mes, generar cada reporte, verificar que las cifras
coinciden con los módulos de origen y exportar a PDF y Excel.

**Acceptance Scenarios**:

1. **Given** datos del periodo, **When** el usuario selecciona mes y año, **Then** el sistema
   genera el balance mensual, ingresos por fuente, gastos por categoría, utilidad por
   emprendimiento y tienda, préstamos activos/vencidos y suscripciones activas.
2. **Given** un reporte generado, **When** el usuario lo exporta, **Then** obtiene el contenido en
   PDF y en Excel.
3. **Given** varios meses con datos, **When** el usuario consulta el comparativo, **Then** ve las
   tendencias de ingresos y gastos entre periodos.

---

### User Story 11 - Automatizar ingresos recurrentes (Priority: P3)

El usuario define una plantilla de ingreso recurrente (p. ej. sueldo mensual) y el sistema crea
automáticamente el ingreso de cada periodo, dejándolo pendiente de confirmación.

**Why this priority**: Ahorra trabajo manual repetitivo y reduce olvidos; aporta valor una vez que
el registro básico de ingresos ya funciona. Detalle de diseño en `extensions/recurring-income.md`.

**Independent Test**: Crear una plantilla con frecuencia mensual y fecha de inicio pasada, ejecutar
la generación y verificar que se crean los ingresos `PENDING` de los periodos transcurridos sin
duplicados; pausar y confirmar que deja de generar.

**Acceptance Scenarios**:

1. **Given** el usuario autenticado, **When** crea una plantilla con fuente, monto, método de pago,
   frecuencia (mensual/semanal/anual) y fecha de inicio, **Then** queda activa con su próxima fecha
   de generación.
2. **Given** una plantilla activa cuya fecha programada llegó, **When** corre la generación
   automática, **Then** se crea un ingreso en estado `PENDING` vinculado a la plantilla, sin duplicar
   periodos ya generados.
3. **Given** una plantilla con fecha de inicio en el pasado, **When** corre la generación, **Then**
   se recuperan (*catch-up*) todos los periodos faltantes hasta hoy.
4. **Given** una plantilla activa, **When** el usuario la pausa o cancela, **Then** deja de generar
   nuevos ingresos sin borrar los ya creados.

---

### User Story 12 - Automatizar pagos de servicios recurrentes (Priority: P3)

El usuario marca un servicio (luz, agua, internet) como recurrente y el sistema crea su pago
pendiente cada periodo; en servicios variables ajusta el monto al llegar la factura. Detalle en
`extensions/services-recurrence.md`.

**Acceptance Scenarios**:

1. **Given** un servicio fijo recurrente (internet), **When** corre la generación, **Then** se crea
   el pago `PENDING` con el monto estimado, con catch-up de periodos perdidos y sin duplicar.
2. **Given** un servicio variable (luz/agua), **When** llega la factura, **Then** el usuario ajusta
   el monto del pago pendiente antes de marcarlo pagado.

---

### User Story 13 - Gestionar deudas y financiamientos (Priority: P3)

El usuario registra sus deudas (hipoteca, crédito de auto), el sistema autogenera la cuota de cada
periodo, conoce el saldo pendiente y marca cuotas pagadas. Detalle en `extensions/debts.md`.

**Acceptance Scenarios**:

1. **Given** el usuario autenticado, **When** registra una deuda con acreedor, cuota y nº de cuotas,
   **Then** queda activa con saldo = cuota × nº de cuotas.
2. **Given** una deuda activa, **When** corre la generación, **Then** se crea la cuota `PENDING` de
   cada periodo vencido, sin exceder el nº de cuotas pactado.
3. **Given** una deuda con todas sus cuotas pagadas, **When** se paga la última, **Then** la deuda
   pasa a estado "pagada".
4. **Given** deudas activas, **When** el usuario consulta el resumen, **Then** ve el saldo total por
   pagar, la cuota mensual y las próximas cuotas a vencer.

---

### Edge Cases

- **Montos inválidos**: el sistema rechaza montos negativos o no numéricos en ingresos, gastos,
  pagos y precios.
- **Pago mayor al saldo del préstamo**: el sistema impide registrar un pago que exceda el saldo
  pendiente, o lo limita al saldo y cierra el préstamo.
- **Venta sin stock suficiente**: la venta se rechaza con un mensaje claro y el stock no cambia.
- **Periodo sin datos**: el dashboard y los reportes muestran ceros / estado vacío de forma legible,
  sin errores.
- **Edición/eliminación que afecta totales**: al editar o eliminar un registro, todos los totales,
  saldos y utilidades dependientes se recalculan.
- **Suscripción anual o semanal**: el gasto mensual se prorratea de forma consistente para el
  resumen mensual.
- **Recurrencia con día 31 o 29-feb**: la fecha de generación se ajusta al último día válido del mes
  (31 → 30/28; 29-feb → 28-feb en años no bisiestos).
- **Generación tardía o servidor caído**: al reanudar, el *catch-up* genera todos los ingresos
  recurrentes pendientes; ejecutar la generación dos veces el mismo día no duplica ingresos.
- **Pertenencia temporal**: la pertenencia de un registro a un mes se determina por su fecha
  registrada, no por la hora de consulta.
- **Aislamiento de datos**: un usuario nunca puede ver ni modificar registros de otro usuario.
- **Eliminación de entidad con dependencias**: eliminar un emprendimiento, tienda o préstamo con
  movimientos asociados está controlado (se impide o se gestiona la reasignación) para no dejar
  datos huérfanos.

## Requirements *(mandatory)*

### Functional Requirements

**Autenticación y privacidad**

- **FR-001**: El sistema MUST requerir autenticación para acceder a cualquier información financiera.
- **FR-002**: El sistema MUST aislar los datos por usuario: cada usuario solo puede ver y modificar
  su propia información.
- **FR-003**: El sistema MUST almacenar las contraseñas de forma segura (con hashing, nunca en
  texto plano).

**Ingresos**

- **FR-004**: Los usuarios MUST poder crear, editar y eliminar ingresos con fecha, fuente, categoría,
  monto, descripción, método de pago y estado (recibido, pendiente). Los pagos fraccionados (p. ej.
  sueldo por quincenas) se registran como ingresos independientes, cada uno por su monto íntegro.
- **FR-005**: Todo ingreso MUST tener una fuente asociada.
- **FR-006**: Los usuarios MUST poder marcar un ingreso como recibido.
- **FR-007**: Los usuarios MUST poder filtrar ingresos por fuente, categoría, mes y estado.
- **FR-008**: El sistema MUST calcular el total de ingresos por periodo.

**Ingresos recurrentes** (ver `extensions/recurring-income.md`)

- **FR-049**: Los usuarios MUST poder crear plantillas de ingreso recurrente con fuente, categoría,
  monto, método de pago, frecuencia (mensual/semanal/anual), fecha de inicio, fecha de fin opcional,
  descripción y emprendimiento opcional.
- **FR-050**: El sistema MUST generar automáticamente, en cada fecha programada, un ingreso en estado
  `PENDING` vinculado a la plantilla, sin duplicar el mismo periodo (idempotente).
- **FR-051**: El sistema MUST recuperar periodos perdidos (*catch-up*), generando todos los ingresos
  faltantes entre la última generación y la fecha actual (acotado por la fecha de fin).
- **FR-052**: Los usuarios MUST poder pausar, reanudar y cancelar una recurrencia; pausada o
  cancelada no genera nuevos ingresos.
- **FR-053**: Editar una plantilla MUST afectar solo a generaciones futuras; los ingresos ya creados
  no se modifican.
- **FR-054**: Cancelar o eliminar una plantilla MUST NOT borrar los ingresos ya generados.
- **FR-055**: Cada ingreso generado automáticamente MUST registrar una entrada de auditoría `CREATE`.
- **FR-056**: Los ingresos generados MUST ser editables/eliminables como cualquier ingreso manual.

**Gastos**

- **FR-009**: Los usuarios MUST poder crear, editar y eliminar gastos con fecha, categoría,
  subcategoría, monto, descripción, método de pago y tipo de gasto (personal, familiar, negocio).
- **FR-010**: Todo gasto MUST tener una categoría asociada.
- **FR-011**: Los usuarios MUST poder asociar opcionalmente un gasto a un emprendimiento.
- **FR-012**: El sistema MUST calcular el total gastado por categoría y permitir filtrar gastos por
  mes, categoría y tipo.

**Categorías**

- **FR-013**: El sistema MUST soportar categorías y subcategorías para clasificar ingresos y gastos,
  y MUST permitir agregar nuevas categorías.

**Dashboard**

- **FR-014**: El sistema MUST mostrar, para el mes seleccionado, total de ingresos, total de gastos
  y balance neto.
- **FR-015**: El sistema MUST permitir filtrar el dashboard por mes y año, recalculando todos los
  indicadores.
- **FR-016**: El dashboard MUST mostrar ingresos por fuente, gastos por categoría, emprendimientos
  más rentables, total de dinero prestado, total pendiente por cobrar, próximos pagos de servicios y
  próximas suscripciones a vencer.
- **FR-017**: El dashboard MUST diferenciar ingresos personales, laborales y de negocios.
- **FR-018**: El sistema MUST presentar la información del dashboard mediante gráficos simples,
  entendibles sin conocimientos contables.

**Emprendimientos**

- **FR-019**: Los usuarios MUST poder crear emprendimientos con nombre, tipo, descripción y estado
  (activo/inactivo).
- **FR-020**: El sistema MUST permitir asociar ingresos y gastos a un emprendimiento y calcular su
  utilidad (ingresos − gastos) por periodo.
- **FR-021**: El sistema MUST permitir comparar el rendimiento entre emprendimientos e indicar el de
  mayor utilidad.

**Préstamos**

- **FR-022**: Los usuarios MUST poder registrar préstamos con prestatario, monto prestado, fecha,
  fecha límite, interés, tipo de interés (fijo o porcentual), estado y observaciones.
- **FR-023**: Un préstamo MUST poder recibir múltiples pagos parciales, cada uno con fecha, monto,
  método de pago y observación.
- **FR-024**: El sistema MUST calcular el saldo pendiente de cada préstamo y marcarlo como "pagado"
  cuando el saldo llega a cero.
- **FR-025**: El sistema MUST marcar como "vencido" todo préstamo con saldo pendiente cuya fecha
  límite ya pasó.
- **FR-026**: El sistema MUST calcular el interés esperado de cada préstamo. Para interés
  porcentual, el cálculo MUST usar interés compuesto periódico con capitalización mensual,
  acumulando desde la fecha del préstamo hasta la fecha límite. Para interés fijo, se suma el
  monto fijo indicado al capital.
- **FR-027**: El sistema MUST mostrar los préstamos vencidos y el total de dinero pendiente por cobrar.
- **FR-048**: El sistema MUST permitir refinanciar un préstamo: al hacerlo, el préstamo actual se
  cierra con estado "refinanciado" y se crea un nuevo préstamo cuyo capital es el saldo de capital
  pendiente del original, descartando el interés pendiente del préstamo original. El nuevo préstamo
  MUST referenciar al préstamo refinanciado para conservar la trazabilidad.

**Tiendas, productos y ventas**

- **FR-028**: Los usuarios MUST poder crear tiendas (2 o más) con nombre, descripción y estado.
- **FR-029**: Los usuarios MUST poder registrar productos por tienda con nombre, categoría, precio de
  compra, precio de venta, stock actual y stock mínimo.
- **FR-030**: Los usuarios MUST poder registrar ventas; cada venta MUST descontar automáticamente el
  stock del producto vendido.
- **FR-031**: El sistema MUST impedir vender un producto sin stock suficiente.
- **FR-032**: El sistema MUST calcular la utilidad por venta (precio de venta − precio de compra) y la
  utilidad por tienda, y permitir comparar ganancias entre tiendas.
- **FR-033**: El sistema MUST registrar gastos de tienda y alertar los productos con stock por debajo
  del mínimo.

**Suscripciones**

- **FR-034**: Los usuarios MUST poder registrar suscripciones con nombre, categoría, monto, frecuencia
  (mensual, anual, semanal), fecha de próximo pago, método de pago y estado (activa/cancelada).
- **FR-035**: El sistema MUST calcular el gasto mensual total en suscripciones y mostrar los próximos
  vencimientos.
- **FR-036**: Los usuarios MUST poder cancelar o pausar una suscripción, dejando de contarla en
  próximos pagos.

**Servicios del hogar**

- **FR-037**: Los usuarios MUST poder registrar pagos de servicios del hogar (luz, agua, gas,
  internet, telefonía, alquiler, expensas, otros) con monto y fecha de vencimiento.
- **FR-038**: El sistema MUST mostrar próximos pagos, permitir marcar un servicio como pagado y
  mostrar el histórico de pagos por servicio.

**Servicios recurrentes** (US12, ver `extensions/services-recurrence.md`)

- **FR-062**: Los usuarios MUST poder marcar un servicio como recurrente (frecuencia, fecha de inicio,
  monto estimado) y el sistema MUST autogenerar su pago `PENDING` cada periodo.
- **FR-063**: En servicios de monto variable (luz, agua), los usuarios MUST poder ajustar el monto del
  pago pendiente antes de marcarlo pagado.
- **FR-064**: La generación de pagos de servicios MUST ser idempotente y recuperar periodos perdidos
  (catch-up).

**Deudas / pasivos** (US13, ver `extensions/debts.md`)

- **FR-057**: Los usuarios MUST poder registrar deudas propias (hipoteca, crédito de auto) con
  acreedor, monto financiado, tasa opcional, cuota, nº de cuotas, frecuencia y fecha de inicio. Las
  deudas (por pagar) son independientes de los Préstamos (por cobrar) y no se mezclan.
- **FR-058**: El sistema MUST autogenerar la cuota `PENDING` de cada periodo (idempotente, catch-up);
  pausar o cancelar la deuda detiene la generación.
- **FR-059**: La generación MUST NOT crear más cuotas que el número pactado.
- **FR-060**: Al pagarse todas las cuotas, la deuda MUST pasar a estado `pagada`.
- **FR-061**: El sistema MUST calcular el saldo pendiente total y la cuota mensual equivalente, y
  listar las próximas cuotas a vencer.

**Gastos de la hija**

- **FR-039**: Los usuarios MUST poder clasificar gastos correspondientes a la hija por categoría
  (educación, alimentación, salud, ropa, recreación, transporte, otros), diferenciándolos de los
  gastos generales del hogar.
- **FR-040**: El sistema MUST mostrar el total mensual de gastos de la hija y permitir analizar su
  evolución.

**Reportes**

- **FR-041**: El sistema MUST generar, para un mes/año seleccionado, reportes de balance mensual,
  ingresos por fuente, gastos por categoría, utilidad por emprendimiento, utilidad por tienda,
  préstamos activos, préstamos vencidos y suscripciones activas.
- **FR-042**: El sistema MUST mostrar los reportes en tablas y gráficos y permitir un comparativo
  mensual con tendencias de ingresos y gastos.
- **FR-043**: El sistema MUST permitir exportar reportes a PDF y Excel.

**Moneda**

- **FR-044**: El sistema MUST manejar los montos en bolivianos (BOB) por defecto y MUST estar
  diseñado para permitir configurar otras monedas en una versión futura.

**Reglas transversales de cálculo**

- **FR-045**: Todos los cálculos de balance, totales, saldos y utilidades MUST recalcularse al crear,
  editar o eliminar los registros que los componen.
- **FR-046**: La pertenencia de un registro a un periodo MUST determinarse por su fecha registrada.

**Alcance de usuarios (MVP)**

- **FR-047**: El sistema MUST soportar múltiples usuarios independientes (multi-tenant) con
  registro abierto, operando todos bajo un único rol (administrador) que gestiona únicamente su
  propia información. Los permisos avanzados / multiusuario por instalación quedan fuera del MVP.

### Key Entities *(include if feature involves data)*

- **User**: Persona que administra sus finanzas. Atributos: nombre, email, contraseña (almacenada de
  forma segura), fecha de creación. Es propietaria de todos los demás registros.
- **Income (Ingreso)**: Dinero recibido. Atributos: fuente, categoría, monto, fecha, descripción,
  método de pago, estado (recibido/pendiente). Pertenece a un usuario; puede asociarse a un
  emprendimiento; opcionalmente originado por una plantilla recurrente.
- **RecurringIncome (Ingreso recurrente)**: Plantilla que autogenera ingresos periódicos. Atributos:
  fuente, categoría, monto, método de pago, frecuencia (mensual/semanal/anual), fecha de inicio,
  fecha de fin opcional, próxima fecha de generación, estado (activa/pausada/cancelada). Pertenece a
  un usuario; siembra ingresos en estado pendiente.
- **Expense (Gasto)**: Dinero gastado. Atributos: categoría, subcategoría, monto, fecha, descripción,
  método de pago, tipo (personal/familiar/negocio). Pertenece a un usuario; opcionalmente asociado a
  un emprendimiento; puede marcarse como gasto de la hija.
- **Category / Subcategory**: Clasificación de ingresos y gastos; ampliable.
- **Business (Emprendimiento)**: Negocio gestionado por separado. Atributos: nombre, tipo,
  descripción, estado. Agrupa ingresos y gastos para calcular utilidad.
- **Loan (Préstamo)**: Dinero prestado a un tercero. Atributos: prestatario, monto principal, interés,
  tipo de interés, fecha, fecha límite, estado (activo/pagado/vencido/refinanciado), observaciones y
  referencia opcional al préstamo del que proviene (origen de refinanciamiento). Tiene múltiples pagos.
- **LoanPayment (Pago de préstamo)**: Pago parcial de un préstamo. Atributos: monto, fecha, método de
  pago, observación. Pertenece a un préstamo.
- **Debt (Deuda)**: Pasivo del usuario (lo que debe): hipoteca, crédito de auto. Atributos: acreedor,
  monto financiado, tasa opcional, cuota, nº de cuotas, frecuencia, fecha de inicio, estado. Opuesto a
  Loan (por cobrar). Tiene múltiples cuotas y un saldo pendiente calculado.
- **DebtPayment (Cuota de deuda)**: Cuota autogenerada de una deuda. Atributos: monto, fecha de
  vencimiento, fecha de pago, estado. Pertenece a una deuda.
- **Store (Tienda)**: Punto de venta. Atributos: nombre, descripción, estado. Agrupa productos y ventas.
- **Product (Producto)**: Ítem de una tienda. Atributos: nombre, categoría, precio de compra, precio de
  venta, stock actual, stock mínimo.
- **Sale (Venta)**: Transacción de venta. Atributos: producto, cantidad, precio unitario, total, fecha.
  Descuenta stock del producto.
- **Subscription (Suscripción)**: Pago recurrente. Atributos: nombre, categoría, monto, frecuencia,
  fecha de próximo pago, método de pago, estado.
- **ServicePayment (Pago de servicio)**: Pago de servicio del hogar. Atributos: nombre del servicio,
  monto, fecha de vencimiento, fecha de pago, estado.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El usuario puede registrar un ingreso o un gasto completo en menos de 30 segundos.
- **SC-002**: El dashboard del mes seleccionado se muestra completo en menos de 3 segundos.
- **SC-003**: Los reportes mensuales se generan en menos de 5 segundos.
- **SC-004**: El usuario puede determinar su balance neto del mes (ganancia o pérdida) en una sola
  vista, sin cálculos manuales.
- **SC-005**: El usuario puede conocer, en cualquier momento, el total de dinero pendiente por cobrar
  de sus préstamos.
- **SC-006**: El usuario puede identificar cuál de sus emprendimientos y cuál de sus tiendas genera
  mayor utilidad en un periodo dado.
- **SC-007**: El usuario puede ver su gasto mensual total en suscripciones y la lista de las que puede
  cancelar para reducir gastos.
- **SC-008**: El 100% de las ventas registradas reflejan correctamente el descuento de stock, y ninguna
  venta supera el stock disponible.
- **SC-009**: Tras un mes de uso, el usuario puede comparar la evolución de ingresos y gastos entre al
  menos dos periodos.
- **SC-010**: Ningún usuario puede acceder a información financiera de otro usuario.

## Assumptions

- **Moneda**: Todos los montos del MVP se manejan en bolivianos (BOB); el soporte multimoneda queda
  fuera del MVP pero el modelo de datos no debe impedirlo.
- **Roles**: El MVP es multi-tenant con registro abierto y un único rol (administrador); cada
  usuario gestiona solo su información. El "usuario futuro" con permisos limitados (registrar
  ventas/gastos sin ver todo) queda fuera del alcance.
- **Ingresos personales/laborales/de negocio**: La diferenciación en el dashboard se deriva de la
  fuente/categoría del ingreso (p. ej., docencia/freelance = laboral; tiendas/emprendimientos = negocio;
  resto = personal).
- **Frecuencia de suscripciones**: El gasto mensual se calcula prorrateando frecuencias anual y semanal a
  una base mensual para el resumen.
- **Interés de préstamos**: El interés porcentual se calcula como interés compuesto con
  capitalización mensual entre la fecha del préstamo y la fecha límite (ver FR-026).
- **Cobertura de pruebas**: Conforme a la constitución del proyecto, los cálculos financieros (saldos,
  utilidades, totales, interés) se consideran críticos y requieren pruebas automatizadas.
- **Conectividad**: Se asume aplicación web con conexión estable; el uso offline queda fuera del MVP.
- **Fuera del MVP**: Facturación electrónica, integración bancaria, app móvil nativa, IA de predicción,
  multiusuario avanzado, contabilidad tributaria e inventario avanzado (según sección 13 del PRD).
