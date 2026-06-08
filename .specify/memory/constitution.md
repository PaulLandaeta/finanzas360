<!--
SYNC IMPACT REPORT
==================
Version change: TEMPLATE (unversioned) → 1.0.0
Rationale: Initial ratification of the project constitution (MAJOR baseline).

Modified principles: N/A (first definition)
Added sections:
  - Core Principles (I–VI)
  - Restricciones Técnicas y de Cumplimiento
  - Flujo de Trabajo y Puertas de Calidad
  - Governance
Removed sections: None

Principles defined:
  - I. Clean Architecture (NON-NEGOTIABLE)
  - II. React + TypeScript con Tipado Estricto
  - III. Testing Obligatorio (NON-NEGOTIABLE)
  - IV. PostgreSQL como Fuente de Verdad
  - V. Seguridad Financiera (NON-NEGOTIABLE)
  - VI. Mobile First

Templates requiring updates:
  - .specify/templates/plan-template.md ✅ reviewed — generic "Constitution Check" gate compatible, no edits required
  - .specify/templates/spec-template.md ✅ reviewed — mandatory sections compatible, no edits required
  - .specify/templates/tasks-template.md ✅ reviewed — supports testing/security task types, no edits required

Follow-up TODOs: None
-->

# Finanzas360 Constitution

## Core Principles

### I. Clean Architecture (NON-NEGOTIABLE)

El código MUST organizarse en capas con dependencias dirigidas hacia el dominio:
`dominio` → `aplicación (casos de uso)` → `adaptadores/infraestructura` → `presentación`.

- Las reglas de negocio (dominio y casos de uso) MUST NOT depender de frameworks,
  de la base de datos, ni de la UI. La dependencia siempre apunta hacia adentro.
- El acceso a datos y servicios externos MUST exponerse mediante interfaces (puertos)
  definidas en el dominio e implementadas en infraestructura (adaptadores).
- React, PostgreSQL y cualquier librería de terceros son detalles de implementación
  reemplazables; ningún caso de uso puede importarlos directamente.

**Rationale**: Aísla la lógica financiera del cambio tecnológico, permite pruebas sin
infraestructura y mantiene el núcleo del negocio estable y auditable.

### II. React + TypeScript con Tipado Estricto

El frontend MUST desarrollarse en React con TypeScript en modo `strict`.

- `tsconfig` MUST tener `strict: true`; el uso de `any` está prohibido salvo
  justificación explícita en revisión de código.
- Los componentes MUST ser funcionales y tipados; props, estado y contratos de API
  MUST declararse con tipos o esquemas verificables.
- La lógica de negocio NO vive en componentes: los componentes consumen casos de uso
  a través de hooks/servicios, respetando la Clean Architecture (Principio I).

**Rationale**: El tipado estático previene errores de cálculo y de datos antes de
ejecución, crítico en un dominio financiero.

### III. Testing Obligatorio (NON-NEGOTIABLE)

Ninguna funcionalidad se considera completa sin pruebas automatizadas.

- Toda regla de negocio (dominio y casos de uso) MUST tener pruebas unitarias.
- Todo flujo que cruce capas o integre PostgreSQL/API MUST tener pruebas de integración.
- Los cálculos financieros (montos, intereses, conversiones, saldos) MUST cubrir casos
  límite: cero, negativos, redondeo y precisión decimal.
- Los Pull Requests MUST mantener la suite en verde; no se fusiona código con pruebas
  rojas u omitidas.

**Rationale**: La corrección verificable es innegociable cuando se manejan datos y
operaciones de dinero.

### IV. PostgreSQL como Fuente de Verdad

PostgreSQL MUST ser el sistema de persistencia autoritativo del proyecto.

- Todo cambio de esquema MUST realizarse mediante migraciones versionadas y reversibles,
  almacenadas en el repositorio.
- Los montos monetarios MUST almacenarse con tipos de precisión exacta (`NUMERIC`/`DECIMAL`),
  nunca en punto flotante.
- La integridad MUST garantizarse con restricciones del motor (claves foráneas, `NOT NULL`,
  `CHECK`, unicidad); la aplicación no es la única línea de defensa.
- El acceso a la base de datos MUST pasar por la capa de adaptadores definida en el
  Principio I.

**Rationale**: Una única fuente de verdad transaccional y con integridad fuerte protege
la consistencia de los datos financieros.

### V. Seguridad Financiera (NON-NEGOTIABLE)

La seguridad es un requisito de primer orden, no una mejora posterior.

- Toda entrada externa MUST validarse y sanitizarse en el límite de la aplicación.
- Las operaciones MUST exigir autenticación y autorización explícita por rol/recurso;
  denegar por defecto.
- Los secretos (credenciales, tokens, claves) MUST gestionarse mediante variables de
  entorno o un gestor de secretos; NUNCA en el código ni en el control de versiones.
- Los datos sensibles MUST cifrarse en tránsito (TLS) y en reposo cuando apliquen
  requisitos regulatorios.
- Las acciones que modifican dinero o datos críticos MUST registrarse en un log de
  auditoría inmutable (quién, qué, cuándo).

**Rationale**: La confianza y el cumplimiento regulatorio dependen de proteger fondos y
datos de los usuarios frente a fraude, fuga y error.

### VI. Mobile First

El diseño y la implementación de la interfaz MUST priorizar dispositivos móviles.

- Los layouts MUST diseñarse primero para pantallas pequeñas y escalar hacia arriba
  (enfoque responsive progresivo).
- Las interacciones MUST ser usables en pantallas táctiles (objetivos táctiles adecuados,
  sin dependencia de hover).
- El rendimiento percibido en móvil (tamaño de bundle, carga inicial) MUST tratarse como
  criterio de aceptación, no como optimización opcional.

**Rationale**: La mayoría de usuarios de finanzas personales acceden desde el móvil; la
experiencia móvil define el éxito del producto.

## Restricciones Técnicas y de Cumplimiento

- **Stack obligatorio**: Frontend en React + TypeScript (strict); persistencia en
  PostgreSQL; arquitectura por capas según el Principio I.
- **Precisión monetaria**: prohibido el uso de tipos de punto flotante para dinero en
  cualquier capa (UI, dominio, base de datos).
- **Gestión de configuración**: la configuración por entorno MUST externalizarse; el
  código MUST ser idéntico entre entornos salvo configuración.
- **Cumplimiento**: las decisiones que afecten datos personales o financieros MUST
  documentarse en el `spec.md`/`plan.md` de la funcionalidad correspondiente.

## Flujo de Trabajo y Puertas de Calidad

- **Puerta de constitución**: cada `plan.md` MUST superar el "Constitution Check"
  verificando los seis principios antes de la fase de diseño.
- **Revisión de código**: todo PR MUST ser revisado y MUST verificar cumplimiento de
  Clean Architecture, tipado estricto, cobertura de pruebas y controles de seguridad.
- **Puertas automatizadas**: CI MUST ejecutar lint, verificación de tipos, pruebas y
  migraciones; un fallo bloquea la fusión.
- **Justificación de complejidad**: cualquier desviación de estos principios MUST
  registrarse en la sección "Complexity Tracking" del plan con su alternativa más simple
  descartada y el motivo.

## Governance

Esta constitución supersede cualquier otra práctica o convención del proyecto. En caso de
conflicto entre una decisión técnica y estos principios, prevalece la constitución.

- **Enmiendas**: toda modificación MUST documentarse en un PR que describa el cambio, su
  motivo y el impacto en plantillas y artefactos dependientes.
- **Versionado** (semántico): MAJOR para remociones o redefiniciones incompatibles de
  principios/gobernanza; MINOR para nuevos principios o secciones materialmente ampliadas;
  PATCH para aclaraciones y correcciones no semánticas.
- **Revisión de cumplimiento**: las revisiones de PR y los planes de funcionalidad MUST
  verificar la conformidad con esta constitución; las violaciones se corrigen o se
  justifican explícitamente antes de fusionar.

**Version**: 1.0.0 | **Ratified**: 2026-06-03 | **Last Amended**: 2026-06-03
