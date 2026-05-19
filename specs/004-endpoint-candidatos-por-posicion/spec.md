# Feature Specification: Endpoint GET /positions/:id/candidates

**Feature Branch**: `004-endpoint-candidatos-por-posicion`
**Created**: 2026-05-18
**Status**: Draft
**Origen**: Requerimiento funcional nuevo sobre base brownfield existente

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consultar candidatos en proceso para una posición (Priority: P1)

Un reclutador selecciona una posición en el sistema y necesita ver de un vistazo todos los candidatos que están actualmente en proceso de selección para esa posición: cómo se llaman, en qué fase se encuentran y cuál es su puntuación media acumulada hasta el momento.

**Why this priority**: Es la funcionalidad principal de seguimiento del proceso de selección; sin ella el reclutador no puede gestionar los candidatos de una oferta.

**Independent Test**: Se puede probar enviando una petición GET /positions/1/candidates y verificando que la respuesta contiene la lista de candidatos con nombre completo, fase actual y puntuación media correctamente calculada.

**Acceptance Scenarios**:

1. **Given** una posición existente con varios candidatos en proceso, **When** se consulta GET /positions/:id/candidates, **Then** el sistema devuelve un array con un elemento por candidato, cada uno con nombre completo, fase actual y puntuación media.
2. **Given** una posición existente con candidatos sin ninguna entrevista registrada con puntuación, **When** se consulta, **Then** los candidatos aparecen en la lista con la puntuación media representada como `null`.
3. **Given** una posición existente con candidatos que tienen entrevistas pero ninguna con `score` registrado, **When** se consulta, **Then** la puntuación media de esos candidatos se devuelve como `null`.
4. **Given** una posición existente con candidatos que tienen algunas entrevistas con `score` y otras sin él, **When** se calcula la media, **Then** solo se promedian las entrevistas que tienen `score` no nulo.
5. **Given** una posición existente sin candidatos en proceso, **When** se consulta, **Then** el sistema devuelve un array vacío con código HTTP 200.
6. **Given** un identificador de posición que no existe en el sistema, **When** se consulta, **Then** el sistema devuelve un error HTTP 404 con un mensaje descriptivo.
7. **Given** un identificador de posición con formato no numérico (letras, caracteres especiales), **When** se consulta, **Then** el sistema devuelve un error HTTP 400 con un mensaje de validación descriptivo.

---

### Edge Cases

- ¿Qué ocurre si un candidato tiene varias aplicaciones a la misma posición? Se considera una sola aplicación por par candidato-posición (restricción de negocio).
- ¿Cómo se redondea la puntuación media? Se devuelve con dos decimales como máximo.
- ¿Qué ocurre si la posición está cerrada (status "Closed")? El endpoint devuelve igualmente los candidatos asociados sin filtrar por estado de la posición.
- ¿Puede el `score` de una entrevista ser cero? Sí, cero es un valor válido distinto de `null`. Solo se excluyen los `score` con valor `null`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE exponer el endpoint GET /positions/:id/candidates que devuelva todos los candidatos en proceso para la posición indicada.
- **FR-002**: El sistema DEBE validar que el parámetro `:id` es un número entero positivo; si no lo es, DEBE devolver HTTP 400.
- **FR-003**: El sistema DEBE devolver HTTP 404 con mensaje descriptivo si la posición indicada no existe.
- **FR-004**: El sistema DEBE devolver HTTP 200 con un array vacío si la posición existe pero no tiene candidatos en proceso.
- **FR-005**: Cada elemento del array de respuesta DEBE contener:
  - `fullName`: nombre completo del candidato (firstName + lastName).
  - `currentInterviewStep`: identificador o nombre de la fase actual del proceso (obtenido de la tabla application).
  - `averageScore`: promedio de los `score` de todas las entrevistas (interview) asociadas a esa aplicación que tengan `score` no nulo. Si no hay entrevistas con `score`, el valor DEBE ser `null`.
- **FR-006**: La media de puntuación DEBE calcularse únicamente sobre las entrevistas con `score` no nulo de la misma aplicación.
- **FR-007**: La puntuación media DEBE redondearse a un máximo de dos decimales.
- **FR-008**: La lógica de consulta y cálculo de la media DEBE residir en la capa de aplicación/servicio, no en el controlador.
- **FR-009**: El acceso a la base de datos DEBE realizarse a través de la capa de repositorio o modelo de dominio, sin acoplar la lógica de negocio directamente al ORM.
- **FR-010**: La respuesta DEBE ser un DTO estable que no exponga la estructura interna de las tablas ni campos internos del ORM.

### Key Entities

- **Posición (Position)**: Oferta de empleo identificada por su id. Se verifica su existencia antes de buscar candidatos.
- **Aplicación (Application)**: Vínculo entre candidato y posición. Contiene el campo `currentInterviewStep` que indica la fase actual.
- **Candidato (Candidate)**: Persona en proceso. Se obtiene su `firstName` y `lastName` para componer el `fullName`.
- **Entrevista (Interview)**: Instancia de evaluación asociada a una aplicación. Contiene el campo `score` (nullable) cuyo promedio se calcula.
- **DTO de respuesta (CandidateStatusDTO)**:
  ```
  {
    fullName: string,           // "firstName lastName"
    currentInterviewStep: number | string, // id o nombre del paso actual
    averageScore: number | null // promedio de scores no nulos, null si no hay ninguno
  }
  ```

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El endpoint devuelve la lista completa de candidatos de una posición en menos de 1 segundo bajo carga normal.
- **SC-002**: El 100% de las peticiones con `positionId` no numérico reciben respuesta HTTP 400.
- **SC-003**: El 100% de las peticiones a posiciones inexistentes reciben respuesta HTTP 404.
- **SC-004**: La puntuación media calculada es matemáticamente correcta para el 100% de los casos con entrevistas puntuadas.
- **SC-005**: Los candidatos sin ninguna entrevista puntuada aparecen en la respuesta con `averageScore: null` en el 100% de los casos.

## Assumptions

- Un candidato solo puede tener una aplicación activa por posición; no se agrega entre múltiples aplicaciones del mismo candidato a la misma posición.
- El valor `score` igual a `0` es válido y se incluye en el cálculo de la media. Solo se excluyen los `score` con valor `null`.
- La puntuación media se redondea a dos decimales como máximo.
- El endpoint no filtra candidatos por estado de la posición ni por fase del flujo; devuelve todos los que tienen una aplicación registrada.
- No existe autenticación ni autorización implementada en el estado actual; el endpoint es público.
- El campo `currentInterviewStep` de la respuesta expone el identificador numérico del `InterviewStep`, no su nombre, a menos que el equipo decida enriquecerlo en la implementación.

## Constraints

- La lógica de negocio (cálculo de media, composición del nombre) no puede estar en el controlador.
- El controlador solo valida el formato del parámetro y delega en el servicio de aplicación.
- La respuesta no puede exponer campos internos del ORM (como `candidateId`, `positionId`, `applicationId`).
- El DTO de respuesta debe ser estable: cambios en el modelo de datos no deben romper el contrato de la API.
