# Feature Specification: Gestión de Posiciones

**Feature Branch**: `002-gestion-posiciones`
**Created**: 2026-05-18
**Status**: Draft
**Origen**: Ingeniería inversa del código fuente existente

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Crear una nueva posición (Priority: P1)

Un responsable de selección crea una nueva oferta de empleo vinculada a una empresa y a un flujo de entrevistas definido, especificando título, descripción, ubicación, tipo de empleo y rango salarial.

**Why this priority**: Sin posiciones no puede existir ningún proceso de selección ni recepción de candidaturas.

**Independent Test**: Se puede probar creando una posición con datos válidos y verificando que el sistema la persiste y devuelve con su identificador.

**Acceptance Scenarios**:

1. **Given** datos válidos de posición con empresa y flujo de entrevistas existentes, **When** se crea la posición, **Then** el sistema la persiste en estado "Draft" no visible y devuelve los datos creados.
2. **Given** una posición sin campos obligatorios (título, descripción, ubicación), **When** se intenta crear, **Then** el sistema rechaza la operación con un error descriptivo.
3. **Given** una empresa o flujo de entrevistas inexistente, **When** se intenta crear la posición, **Then** el sistema devuelve un error de referencia inválida.

---

### User Story 2 - Consultar una posición (Priority: P2)

Un reclutador necesita revisar los detalles completos de una posición existente para gestionar las candidaturas recibidas.

**Why this priority**: Necesario para visualizar y gestionar el proceso de selección de cada posición.

**Independent Test**: Se puede probar consultando una posición existente y verificando que se devuelven todos sus atributos incluyendo empresa y flujo de entrevistas.

**Acceptance Scenarios**:

1. **Given** una posición existente, **When** se consulta por su identificador, **Then** el sistema devuelve todos sus datos incluyendo empresa asociada y flujo de entrevistas.
2. **Given** un identificador inexistente, **When** se consulta, **Then** el sistema responde con un error de posición no encontrada.

---

### User Story 3 - Actualizar el estado y visibilidad de una posición (Priority: P3)

Un responsable de selección cambia el estado de una posición (Draft, Open, Closed) y controla su visibilidad pública.

**Why this priority**: Permite controlar el ciclo de vida de las ofertas de empleo.

**Independent Test**: Se puede probar cambiando el estado de una posición a "Open" y su visibilidad a true, verificando que los cambios se persisten.

**Acceptance Scenarios**:

1. **Given** una posición en estado "Draft", **When** se actualiza a "Open" con visibilidad activada, **Then** la posición queda publicada y visible.
2. **Given** una posición "Open", **When** se cierra cambiando el estado a "Closed", **Then** la posición deja de estar activa.

---

### Edge Cases

- ¿Qué ocurre si el salario mínimo es mayor que el salario máximo?
- ¿Qué ocurre si la fecha límite de solicitud ya ha pasado en el momento de la creación?
- ¿Puede existir una posición sin flujo de entrevistas asignado?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir crear una posición vinculada obligatoriamente a una empresa y a un flujo de entrevistas.
- **FR-002**: Una posición DEBE tener como campos obligatorios: título, descripción, ubicación y descripción del puesto.
- **FR-003**: Una posición DEBE crearse con estado "Draft" y no visible por defecto.
- **FR-004**: El sistema DEBE permitir definir campos opcionales: requisitos, responsabilidades, salario mínimo, salario máximo, tipo de empleo, beneficios, descripción de empresa, fecha límite de solicitud e información de contacto.
- **FR-005**: El sistema DEBE permitir actualizar cualquier campo de una posición existente.
- **FR-006**: El sistema DEBE permitir cambiar el estado de una posición entre: Draft, Open, Closed.
- **FR-007**: El sistema DEBE permitir activar o desactivar la visibilidad pública de una posición.
- **FR-008**: El sistema DEBE permitir consultar los datos completos de una posición por su identificador.

### Key Entities

- **Posición**: Oferta de empleo. Atributos: id, título, descripción, estado (Draft/Open/Closed), visibilidad, ubicación, descripción del puesto, requisitos, responsabilidades, salario mínimo, salario máximo, tipo de empleo, beneficios, descripción de empresa, fecha límite, contacto.
- **Empresa (Company)**: Organización que publica la oferta. Atributos: id, nombre. Una empresa puede tener múltiples posiciones.
- **Flujo de Entrevistas (InterviewFlow)**: Proceso de entrevistas asignado a la posición. Atributos: id, descripción. Define los pasos que seguirán los candidatos.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: La creación de una posición se completa en menos de 2 segundos bajo carga normal.
- **SC-002**: El 100% de las posiciones creadas se inician en estado "Draft" no visible.
- **SC-003**: La consulta de una posición devuelve todos sus datos en menos de 1 segundo.
- **SC-004**: El cambio de estado de una posición se refleja de forma inmediata en el sistema.

## Assumptions

- El modelo de datos de Posición ya existe en base de datos pero no hay endpoints REST implementados para este contexto.
- Los estados válidos son: "Draft", "Open", "Closed" (inferido del valor por defecto en el esquema).
- La empresa y el flujo de entrevistas deben existir previamente antes de crear una posición.
- No existe autenticación ni autorización implementada en el estado actual del código.

## Constraints

- Una posición debe estar obligatoriamente asociada a una empresa y a un flujo de entrevistas.
- El estado por defecto es "Draft" y la visibilidad por defecto es false.
