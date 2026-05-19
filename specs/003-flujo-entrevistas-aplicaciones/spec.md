# Feature Specification: Flujo de Entrevistas y Aplicaciones

**Feature Branch**: `003-flujo-entrevistas-aplicaciones`
**Created**: 2026-05-18
**Status**: Draft
**Origen**: Ingeniería inversa del código fuente existente

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar la candidatura de un candidato a una posición (Priority: P1)

Un reclutador registra que un candidato ha aplicado a una posición determinada, iniciando así su proceso de selección en el primer paso del flujo de entrevistas.

**Why this priority**: Es el punto de entrada de todo el proceso de selección; sin candidaturas no hay entrevistas.

**Independent Test**: Se puede probar creando una aplicación para un candidato y una posición existentes, verificando que el sistema la registra en el primer paso del flujo de entrevistas.

**Acceptance Scenarios**:

1. **Given** un candidato y una posición existentes, **When** se registra la candidatura, **Then** el sistema crea la aplicación en el primer paso del flujo de entrevistas de esa posición.
2. **Given** un candidato o posición inexistentes, **When** se intenta registrar la candidatura, **Then** el sistema devuelve un error de referencia inválida.
3. **Given** una candidatura ya existente del mismo candidato a la misma posición, **When** se intenta registrar de nuevo, **Then** el sistema gestiona el conflicto adecuadamente.

---

### User Story 2 - Registrar el resultado de una entrevista (Priority: P2)

Un entrevistador registra el resultado de una entrevista celebrada con un candidato: fecha, resultado, puntuación y notas.

**Why this priority**: Es la operación principal del día a día del proceso de selección.

**Independent Test**: Se puede probar registrando una entrevista para una aplicación existente y verificando que se persiste con todos sus datos.

**Acceptance Scenarios**:

1. **Given** una aplicación activa en un paso de entrevista, **When** el entrevistador registra el resultado, **Then** la entrevista queda guardada con fecha, resultado, puntuación y notas.
2. **Given** una entrevista con resultado positivo, **When** se registra, **Then** la aplicación puede avanzar al siguiente paso del flujo.
3. **Given** un empleado o paso de entrevista inexistentes, **When** se intenta registrar la entrevista, **Then** el sistema devuelve un error de referencia inválida.

---

### User Story 3 - Avanzar una aplicación al siguiente paso del flujo (Priority: P3)

Un reclutador mueve la candidatura de un candidato al siguiente paso del flujo de entrevistas tras superar una fase.

**Why this priority**: Permite gestionar el progreso de los candidatos a lo largo del proceso de selección.

**Independent Test**: Se puede probar actualizando el paso actual de una aplicación y verificando que refleja el nuevo paso del flujo.

**Acceptance Scenarios**:

1. **Given** una aplicación en un paso intermedio del flujo, **When** se avanza al siguiente paso, **Then** el campo de paso actual se actualiza correctamente.
2. **Given** una aplicación en el último paso del flujo, **When** se intenta avanzar, **Then** el sistema indica que no hay más pasos disponibles.

---

### User Story 4 - Consultar el estado de una aplicación (Priority: P2)

Un reclutador consulta el estado actual de la candidatura de un candidato: en qué paso del flujo se encuentra y qué entrevistas ha tenido.

**Why this priority**: Necesario para hacer seguimiento del progreso de cada candidato.

**Independent Test**: Se puede probar consultando una aplicación existente y verificando que devuelve el paso actual y el historial de entrevistas.

**Acceptance Scenarios**:

1. **Given** una aplicación existente, **When** se consulta por su identificador, **Then** el sistema devuelve el paso actual, las notas y el historial de entrevistas.
2. **Given** un identificador inexistente, **When** se consulta, **Then** el sistema devuelve un error de aplicación no encontrada.

---

### Edge Cases

- ¿Qué ocurre si se intenta avanzar una aplicación cuyo paso actual ya no existe en el flujo?
- ¿Puede haber múltiples entrevistas por paso para la misma aplicación?
- ¿Qué ocurre si una posición se cierra mientras hay aplicaciones activas?
- ¿Puede un mismo empleado entrevistar al mismo candidato en el mismo paso más de una vez?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir crear una candidatura vinculando un candidato a una posición con una fecha de aplicación.
- **FR-002**: El sistema DEBE inicializar la candidatura en el primer paso del flujo de entrevistas de la posición.
- **FR-003**: El sistema DEBE permitir registrar una entrevista asociada a una candidatura, un paso de entrevista y un empleado entrevistador.
- **FR-004**: Una entrevista DEBE registrar: fecha de celebración, resultado (opcional), puntuación (opcional) y notas (opcionales).
- **FR-005**: El sistema DEBE permitir actualizar el paso actual de una candidatura para avanzarla en el flujo.
- **FR-006**: El sistema DEBE permitir consultar una candidatura por su identificador, incluyendo su paso actual y sus entrevistas.
- **FR-007**: El sistema DEBE permitir definir flujos de entrevistas con sus pasos ordenados, cada paso vinculado a un tipo de entrevista.
- **FR-008**: El sistema DEBE permitir consultar los pasos de un flujo de entrevistas y su orden.

### Key Entities

- **Aplicación (Application)**: Candidatura de un candidato a una posición. Atributos: id, candidato, posición, fecha de aplicación, paso actual del flujo, notas.
- **Entrevista (Interview)**: Instancia de una entrevista celebrada. Atributos: id, aplicación, paso de entrevista, empleado entrevistador, fecha, resultado, puntuación, notas.
- **Flujo de Entrevistas (InterviewFlow)**: Secuencia de pasos que define el proceso de selección de una posición. Atributos: id, descripción.
- **Paso de Entrevista (InterviewStep)**: Fase individual del flujo. Atributos: id, nombre, índice de orden, tipo de entrevista, flujo al que pertenece.
- **Tipo de Entrevista (InterviewType)**: Categoría de entrevista. Atributos: id, nombre, descripción.
- **Empleado (Employee)**: Persona de la empresa que realiza la entrevista. Atributos: id, nombre, email, rol, empresa, activo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El registro de una candidatura se completa en menos de 2 segundos.
- **SC-002**: El registro del resultado de una entrevista se completa en menos de 2 segundos.
- **SC-003**: La consulta del estado de una candidatura con su historial de entrevistas se completa en menos de 1 segundo.
- **SC-004**: El 100% de los avances de paso inválidos (paso inexistente o fuera del flujo) son rechazados con un error descriptivo.

## Assumptions

- Los modelos de Application, Interview, InterviewFlow, InterviewStep, InterviewType y Employee existen en base de datos pero no hay endpoints REST implementados para este contexto.
- El paso actual de una candidatura se referencia por el identificador del InterviewStep, no por un índice numérico propio.
- Un empleado debe pertenecer a la misma empresa que la posición para poder realizar entrevistas (asunción de negocio, no verificada en código).
- No existe autenticación ni autorización implementada en el estado actual del código.

## Constraints

- Una candidatura debe estar obligatoriamente vinculada a un candidato y a una posición existentes.
- Una entrevista debe estar obligatoriamente vinculada a una aplicación, un paso de entrevista y un empleado.
- El orden de los pasos dentro de un flujo está determinado por el campo `orderIndex`.
