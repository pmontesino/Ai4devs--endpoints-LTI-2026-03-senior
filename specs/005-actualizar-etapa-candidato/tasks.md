---
description: "Tasks for 005-actualizar-etapa-candidato"
---

# Tasks: Endpoint PUT /candidates/:id/stage

**Input**: Design documents from `specs/005-actualizar-etapa-candidato/`  
**Prerequisites**: plan.md ✅ | spec.md ✅ | research.md ✅ | data-model.md ✅ | contracts/openapi.yaml ✅

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Puede ejecutarse en paralelo (ficheros distintos, sin dependencias incompletas)
- **[Story]**: Historia de usuario a la que pertenece la tarea
- Todos los ficheros son relativos a la raíz del repositorio

---

## Phase 1: Setup

**Purpose**: Confirmar el estado de compilación y crear la estructura de directorios necesaria antes de modificar código.

- [X] T001 Verificar que el proyecto compila sin errores ejecutando `cd backend && npx tsc --noEmit`
- [X] T002 Crear el directorio `backend/src/domain/events/` (necesario para el evento de dominio)

---

## Phase 2: Foundational — Infraestructura compartida

**Purpose**: Establecer los bloques constructivos que necesitan todos los user stories: errores tipados compartidos, métodos de persistencia y el evento de dominio. **Debe completarse antes de Phase 3.**

**Independent test**: Los métodos nuevos de `Application` e `InterviewStep` se pueden probar con el servidor arrancado y datos de seed; `errors.ts` se puede verificar con `tsc --noEmit`.

- [X] T003 Crear `backend/src/application/errors.ts` con la clase `ServiceError`
- [X] T004 Actualizar `backend/src/application/services/positionService.ts` para importar `ServiceError` desde `../errors` y eliminar la definición local
- [X] T005 [P] Añadir el método estático `findByIdAndCandidateId`
- [X] T006 [P] Añadir el método estático `updateInterviewStep`
- [X] T007 [P] Añadir el método estático `findByIdAndFlowId`
- [X] T008 [P] Crear `backend/src/domain/events/CandidateStageChanged.ts`

---

## Phase 3: User Story 1 — Actualizar etapa de una aplicación (P1)

**Story goal**: El reclutador envía `PUT /candidates/1/stage` con `{ applicationId: 1, currentInterviewStep: 3 }` y recibe HTTP 200 con `{ applicationId, candidateId, positionId, currentInterviewStep, previousInterviewStep }`.

**Independent test**: Con el servidor arrancado y datos de seed, enviar `PUT /candidates/1/stage` con payload válido y verificar HTTP 200 con el DTO completo y el campo `currentInterviewStep` actualizado en la BD.

- [X] T009 [US1] Crear `backend/src/application/services/candidateStageService.ts`
- [X] T010 [P] [US1] Crear `backend/src/presentation/controllers/candidateStageController.ts`
- [X] T011 [US1] Actualizar `backend/src/routes/candidateRoutes.ts` para añadir `PUT /:id/stage`

---

## Phase 4: User Story 2 — Rechazo de etapa inválida (P2)

**Story goal**: Enviar un `currentInterviewStep` que no pertenece al flujo de la posición devuelve HTTP 400 con `{ "error": "Invalid interview step for this position's flow" }`.

**Independent test**: Con el servidor arrancado, enviar `PUT /candidates/1/stage` con `{ applicationId: 1, currentInterviewStep: 9999 }` (paso inexistente en el flujo) y verificar HTTP 400 con el mensaje de error correcto.

- [X] T012 [US2] Verificar en `backend/src/application/services/candidateStageService.ts` que el paso 4 del flujo (`InterviewStep.findByIdAndFlowId`) lanza `ServiceError(400, "Invalid interview step for this position's flow")` cuando el paso no existe o no pertenece al flujo; confirmar que el controlador lo mapea correctamente a HTTP 400

---

## Phase 5: User Story 3 — Recurso no encontrado (P2)

**Story goal**: Candidato inexistente devuelve 404 `"Candidate not found"`; aplicación inexistente o que no pertenece al candidato devuelve 404 `"Application not found"`.

**Independent test**: (a) Enviar `PUT /candidates/99999/stage` con payload válido → HTTP 404 `"Candidate not found"`. (b) Enviar `PUT /candidates/1/stage` con `applicationId: 99999` → HTTP 404 `"Application not found"`.

- [X] T013 [US3] Verificar en `backend/src/application/services/candidateStageService.ts` que los pasos 1 y 2 del flujo lanzan `ServiceError(404, "Candidate not found")` y `ServiceError(404, "Application not found")` respectivamente; confirmar que el controlador los mapea a HTTP 404

---

## Phase 6: User Story 4 — Payload inválido (P3)

**Story goal**: Parámetro `:id` no numérico o body con campos ausentes/no enteros devuelve HTTP 400 antes de consultar la BD.

**Independent test**: (a) `PUT /candidates/abc/stage` → HTTP 400 `"Invalid candidate ID"`. (b) `PUT /candidates/1/stage` con body `{}` → HTTP 400 `"Missing required fields: applicationId, currentInterviewStep"`.

- [X] T014 [US4] Verificar en `backend/src/presentation/controllers/candidateStageController.ts` que la validación de entrada rechaza: (a) `candidateId` no numérico o ≤ 0 → 400 `"Invalid candidate ID"`, (b) `applicationId` o `currentInterviewStep` ausentes o no enteros positivos → 400 `"Missing required fields: applicationId, currentInterviewStep"`

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificación final de compilación TypeScript y prueba end-to-end completa del endpoint.

- [X] T015 [P] Ejecutar `cd backend && npx tsc --noEmit` y confirmar que no hay errores de compilación tras todos los cambios
- [X] T016 Iniciar el servidor (`cd backend && npm run dev` o equivalente), ejecutar los 5 casos de verificación manual del endpoint y confirmar que todos devuelven el código HTTP y cuerpo esperados según el contrato `contracts/openapi.yaml`

---

## Dependencies

```
T001 → T003 → T004 (positionService refactor)
T001 → T005 → T009
T001 → T006 → T009
T001 → T007 → T009
T001 → T008 → T009
T003 → T009
T009 → T010
T009, T010 → T011
T011 → T012, T013, T014
T011 → T015, T016
```

**User story completion order**: US1 (T009–T011) → US2 (T012) → US3 (T013) → US4 (T014) → Polish (T015–T016)

## Parallel Execution

| Parallelizable | Tareas |
|---|---|
| Phase 2 (modelos + evento) | T005, T006, T007, T008 |
| Phase 3 (servicio + controlador) | T010 puede empezar cuando T009 esté completo; ambos son independientes entre sí en Phase 3 |
| Phase 7 | T015 en paralelo con T016 (tras T011) |

## Implementation Strategy

**MVP (US1 + US4)**: Implementar T001–T011 + T014. Permite verificar el happy path completo con un payload válido y los rechazos de entrada sin consultar BD.

**Entrega incremental**:
1. Foundation (T001–T008): infraestructura compartida sin cambios visibles en el API
2. Core (T009–T011): endpoint funcional con happy path
3. Validaciones (T012–T014): cobertura completa de casos de error
4. Polish (T015–T016): verificación final

**Total tasks**: 16 | **Parallelizable**: T005, T006, T007, T008 (Phase 2), T010 (Phase 3), T015 (Phase 7)
