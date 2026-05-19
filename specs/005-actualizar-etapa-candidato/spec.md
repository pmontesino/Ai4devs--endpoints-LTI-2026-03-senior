# Feature Specification: Actualizar Etapa de Candidato

**Feature Branch**: `005-actualizar-etapa-candidato`  
**Created**: 2026-05-19  
**Status**: Draft  
**Input**: User description: "Implementa el endpoint PUT /candidates/:id/stage que actualice la etapa actual del proceso de entrevista en la que se encuentra un candidato específico."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Actualizar etapa de una aplicación (Priority: P1)

Un reclutador desea avanzar a un candidato a la siguiente etapa del proceso de entrevistas para una posición concreta. Accede al endpoint indicando el identificador del candidato en la ruta y, en el cuerpo de la petición, el identificador de la aplicación y la nueva etapa a la que se desea mover al candidato.

**Why this priority**: Es la funcionalidad principal del endpoint. Sin ella el resto de historias no tiene sentido. Permite al reclutador gestionar el progreso de los candidatos en el proceso de selección.

**Independent Test**: Se puede verificar de forma aislada enviando `PUT /candidates/1/stage` con un cuerpo válido `{ "applicationId": 1, "currentInterviewStep": 2 }` y comprobando que la respuesta es HTTP 200 con los datos actualizados de la aplicación.

**Acceptance Scenarios**:

1. **Given** un candidato con id 1 existe y tiene una aplicación activa con id 1 en la posición 1, **When** se envía `PUT /candidates/1/stage` con `{ "applicationId": 1, "currentInterviewStep": 2 }` y el paso 2 pertenece al flujo de entrevistas de la posición 1, **Then** la respuesta es HTTP 200 con el DTO `{ applicationId, candidateId, positionId, currentInterviewStep, previousInterviewStep }` reflejando la nueva etapa.

2. **Given** el estado inicial de la aplicación, **When** la actualización tiene éxito, **Then** el campo `currentInterviewStep` queda persistido con el nuevo valor en la base de datos.

3. **Given** una actualización exitosa, **Then** se emite el evento de dominio `CandidateStageChanged` con `{ candidateId, applicationId, previousStep, newStep, occurredAt }`.

---

### User Story 2 - Rechazo de etapa inválida (Priority: P2)

Un reclutador intenta mover a un candidato a una etapa que no forma parte del flujo de entrevistas definido para la posición. El sistema debe rechazar la petición con un error descriptivo.

**Why this priority**: Garantiza la integridad del proceso de selección. Una transición a una etapa inexistente o de otro flujo corrompería los datos de seguimiento.

**Independent Test**: Se puede verificar enviando `PUT /candidates/1/stage` con un `currentInterviewStep` que no pertenezca al `InterviewFlow` de la posición asociada a la aplicación y comprobando que la respuesta es HTTP 400.

**Acceptance Scenarios**:

1. **Given** una aplicación vinculada a la posición 1 cuyo flujo tiene los pasos 1, 2 y 3, **When** se envía `currentInterviewStep: 99` (inexistente en el flujo), **Then** la respuesta es HTTP 400 con `{ "error": "Invalid interview step for this position's flow" }`.

2. **Given** que el paso indicado existe en otro flujo distinto al de la posición, **When** se envía la petición, **Then** la respuesta es HTTP 400 con un mensaje de error descriptivo.

---

### User Story 3 - Recurso no encontrado (Priority: P2)

El sistema devuelve HTTP 404 cuando el candidato o la aplicación indicados no existen, o cuando la aplicación no pertenece al candidato.

**Why this priority**: Evita actuar sobre recursos inexistentes y protege frente a accesos no autorizados entre candidatos.

**Independent Test**: Basta con enviar el endpoint con un `candidateId` o `applicationId` inexistente y verificar el HTTP 404.

**Acceptance Scenarios**:

1. **Given** que no existe ningún candidato con el id indicado en la ruta, **When** se envía la petición, **Then** la respuesta es HTTP 404 con `{ "error": "Candidate not found" }`.

2. **Given** que el candidato existe pero la aplicación indicada en el body no existe, **When** se envía la petición, **Then** la respuesta es HTTP 404 con `{ "error": "Application not found" }`.

3. **Given** que la aplicación existe pero no pertenece al candidato indicado en la ruta, **When** se envía la petición, **Then** la respuesta es HTTP 404 con `{ "error": "Application not found" }`.

---

### User Story 4 - Payload inválido (Priority: P3)

El sistema rechaza peticiones con cuerpo malformado o con campos fuera de rango antes de consultar la base de datos.

**Why this priority**: Validación básica de entrada. Independiente de la lógica de negocio y realizable sin acceso a la BD.

**Independent Test**: Enviar `PUT /candidates/abc/stage` o un body sin `applicationId` y verificar HTTP 400.

**Acceptance Scenarios**:

1. **Given** que el parámetro `:id` de la ruta no es un entero positivo, **When** se envía la petición, **Then** la respuesta es HTTP 400 con `{ "error": "Invalid candidate ID" }`.

2. **Given** que el body no incluye `applicationId` o `currentInterviewStep`, **When** se envía la petición, **Then** la respuesta es HTTP 400 con `{ "error": "Missing required fields: applicationId, currentInterviewStep" }`.

3. **Given** que `applicationId` o `currentInterviewStep` no son enteros positivos, **When** se envía la petición, **Then** la respuesta es HTTP 400 con un mensaje de error descriptivo.

---

### Edge Cases

- ¿Qué ocurre si se solicita mover a la misma etapa en la que ya se encuentra el candidato? → Se acepta como operación idempotente y se devuelve HTTP 200 con el estado actual sin modificar (sin emitir evento).
- ¿Puede un candidato con múltiples aplicaciones activas actualizar solo una de ellas? → Sí; `applicationId` en el body identifica unívocamente cuál se actualiza.
- ¿Qué sucede si la base de datos no está disponible al momento de persistir? → Se devuelve HTTP 500 con mensaje genérico sin exponer detalles internos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE exponer el endpoint `PUT /candidates/:id/stage` que acepte un cuerpo JSON con `applicationId` (entero positivo) y `currentInterviewStep` (entero positivo).
- **FR-002**: El sistema DEBE validar que el parámetro `:id` de la ruta sea un entero positivo y devolver HTTP 400 si no lo es.
- **FR-003**: El sistema DEBE validar que el body contenga `applicationId` y `currentInterviewStep` como enteros positivos y devolver HTTP 400 si faltan o son inválidos.
- **FR-004**: El sistema DEBE verificar que el candidato con el id indicado existe; si no, devolver HTTP 404 con `{ "error": "Candidate not found" }`.
- **FR-005**: El sistema DEBE verificar que la aplicación con `applicationId` existe y pertenece al candidato indicado; si no, devolver HTTP 404 con `{ "error": "Application not found" }`.
- **FR-006**: El sistema DEBE verificar que el `currentInterviewStep` pertenece al `InterviewFlow` de la posición asociada a la aplicación; si no, devolver HTTP 400 con `{ "error": "Invalid interview step for this position's flow" }`.
- **FR-007**: El sistema DEBE actualizar el campo `currentInterviewStep` de la aplicación con el nuevo valor y devolver HTTP 200 con el DTO `{ applicationId, candidateId, positionId, currentInterviewStep, previousInterviewStep }`.
- **FR-008**: Si el nuevo paso es igual al actual, el sistema DEBE devolver HTTP 200 con el estado actual sin modificar la base de datos ni emitir eventos.
- **FR-009**: El sistema DEBE emitir el evento de dominio `CandidateStageChanged` tras una actualización exitosa que cambie el estado. La emisión es *fire-and-forget*: un fallo en la emisión se registra en el log del sistema pero no revierte la actualización ni altera el código HTTP de respuesta.
- **FR-010**: La lógica de validación de la transición de etapa DEBE residir en la capa de aplicación/servicio, no en el controlador HTTP.
- **FR-011**: El acceso a la persistencia DEBE realizarse a través del repositorio/modelo de dominio correspondiente, sin acoplar el servicio directamente al ORM.
- **FR-012**: La respuesta en caso de éxito DEBE ser un DTO estable que no exponga la estructura interna de las tablas de la base de datos.

### Key Entities

- **Candidate**: Persona que participa en el proceso de selección. Identificada por `id`. Puede tener múltiples aplicaciones activas simultáneas.
- **Application**: Relación entre un candidato y una posición. Contiene el campo `currentInterviewStep` que indica en qué etapa del proceso se encuentra el candidato para esa posición. Una aplicación pertenece a un único candidato y a una única posición.
- **InterviewStep**: Etapa concreta dentro de un flujo de entrevistas. Tiene un `orderIndex` que define su posición en el flujo y pertenece a un `InterviewFlow`.
- **InterviewFlow**: Conjunto ordenado de `InterviewStep` asociado a una posición. Define las etapas válidas para el proceso de selección de una posición concreta.
- **CandidateStageChanged** *(evento de dominio)*: Evento emitido cuando se actualiza con éxito la etapa de una aplicación. Contiene `candidateId`, `applicationId`, `previousStep`, `newStep` y `occurredAt`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El endpoint responde en menos de 500 ms para el 95 % de las peticiones bajo carga normal (definida como 10–50 req/s, representativa de un ATS interno con varios reclutadores simultáneos).
- **SC-002**: Las peticiones con payload inválido o recursos inexistentes reciben el código HTTP correcto (400 o 404) sin necesidad de consultar más de los recursos estrictamente necesarios para la validación.
- **SC-003**: El 100 % de las transiciones exitosas quedan persistidas de forma correcta y el campo `currentInterviewStep` refleja el nuevo valor en lecturas posteriores.
- **SC-004**: El evento `CandidateStageChanged` se emite en el 100 % de las actualizaciones que modifican el estado, permitiendo que consumidores externos actúen sin modificar el endpoint.

## Assumptions

- El parámetro `:id` de la ruta identifica al **candidato** (no a la aplicación), en consonancia con el nombre del recurso `/candidates`.
- Dado que un candidato puede tener múltiples aplicaciones activas, el `applicationId` en el cuerpo es obligatorio para identificar unívocamente qué aplicación actualizar.
- **No se impone restricción de orden en la transición de etapas (decisión confirmada)**: cualquier `InterviewStep` válido del `InterviewFlow` de la posición es un destino aceptable, independientemente del `orderIndex` actual de la aplicación. No hay retrocesos prohibidos ni avances forzosamente secuenciales.
- El evento de dominio `CandidateStageChanged` se implementa como un mecanismo de publicación interno (patrón observer o bus de eventos en memoria) sin requerir infraestructura externa de mensajería para la v1.
- **La emisión del evento `CandidateStageChanged` es *fire-and-forget***: si falla, el error se registra en el log pero la operación de actualización ya completada devuelve HTTP 200 sin revertir la persistencia.
- **Actualizaciones concurrentes sobre la misma aplicación (decisión confirmada)**: el sistema adopta una estrategia *last-write-wins* — ambas peticiones devuelven HTTP 200 y prevalece la última escritura; no se implementa control de versión optimista (`ETag`/`version`) en la v1.
- La autenticación y autorización del endpoint están fuera del alcance de esta especificación; se asume que las capas de seguridad del proyecto ya las gestionan.
- El modelo de datos existente no se modifica; la especificación se adapta al esquema actual donde `Application.currentInterviewStep` es una FK a `InterviewStep.id`.

## Clarifications

### Session 2026-05-19

- Q: Si la actualización en la DB tiene éxito pero la emisión del evento `CandidateStageChanged` falla, ¿qué debe ocurrir? → A: Fire-and-forget — la DB se actualiza con éxito (200), el fallo de emisión se registra en log pero no afecta la respuesta.
- Q: ¿Debe el sistema imponer alguna restricción de dirección al cambiar de etapa dentro del flujo? → A: Libre — cualquier paso válido del flujo de la posición es destino aceptable, independientemente del orden actual.
- Q: Ante actualizaciones concurrentes sobre la misma aplicación, ¿qué comportamiento se espera? → A: Last-write-wins — ambas peticiones tienen éxito; la que persiste última gana, sin notificar conflicto.
- Q: ¿Cuántas peticiones por segundo se consideran "carga normal" para SC-001? → A: Media — 10–50 req/s, representativo de un ATS interno con varios reclutadores simultáneos.
