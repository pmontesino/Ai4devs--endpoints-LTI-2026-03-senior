---
description: "Tasks for 004-endpoint-candidatos-por-posicion"
---

# Tasks: Endpoint GET /positions/:id/candidates

**Input**: Design documents from `specs/004-endpoint-candidatos-por-posicion/`
**Prerequisites**: plan.md ✅ | spec.md ✅ | research.md ✅ | data-model.md ✅ | contracts/openapi.yaml ✅

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (ficheros distintos, sin dependencias incompletas)
- **[Story]**: Historia de usuario a la que pertenece la tarea
- Todos los ficheros son relativos a la raíz del repositorio

---

## Phase 1: Setup

**Purpose**: No se requiere setup adicional — el proyecto ya existe y sus dependencias están instaladas. Esta fase confirma el estado de la base antes de modificar código.

- [X] T001 Verificar que el proyecto compila sin errores ejecutando `cd backend && npx tsc --noEmit` y que el servidor arranca correctamente

---

## Phase 2: Foundational — Capa de dominio

**Purpose**: Añadir el método de acceso a datos que necesita el servicio. Debe completarse antes de implementar el servicio.

**Independent test**: `Application.findByPositionId(1)` devuelve un array con objetos que incluyen `candidate.firstName`, `candidate.lastName` e `interviews[].score`.

- [X] T002 Añadir el método estático `findByPositionId(positionId: number)` al modelo `backend/src/domain/models/Application.ts` usando `prisma.application.findMany` con `include: { candidate: { select: { firstName, lastName } }, interviews: { select: { score } } }` filtrado por `positionId`

---

## Phase 3: User Story 1 — Consultar candidatos en proceso

**Story goal**: GET /positions/:id/candidates devuelve la lista correcta de candidatos con `fullName`, `currentInterviewStep` y `averageScore`.

**Independent test criteria**: Enviando `GET /positions/1/candidates` con el servidor arrancado se obtiene HTTP 200 con un array de objetos con los tres campos; `GET /positions/999/candidates` devuelve HTTP 404; `GET /positions/abc/candidates` devuelve HTTP 400.

- [X] T003 [US1] Crear `backend/src/application/services/positionService.ts` con el tipo `CandidateStatusDTO` (`fullName: string`, `currentInterviewStep: number`, `averageScore: number | null`) y la clase `ServiceError extends Error` con propiedad `statusCode: number`

- [X] T004 [US1] Implementar la función `getCandidatesByPosition(positionId: number): Promise<CandidateStatusDTO[]>` en `backend/src/application/services/positionService.ts`: verificar existencia de posición con `Position.findOne` (lanzar `ServiceError(404, 'Position not found')` si no existe), llamar a `Application.findByPositionId`, mapear cada aplicación a `CandidateStatusDTO` componiendo `fullName` como `"${firstName} ${lastName}"` y calculando `averageScore` filtrando scores no nulos (`score !== null`), promediando y redondeando a 2 decimales con `Math.round(avg * 100) / 100`, o devolviendo `null` si no hay ninguno

- [X] T005 [P] [US1] Crear `backend/src/presentation/controllers/positionController.ts` con la función `getCandidatesByPositionController(req, res)`: parsear `req.params.id` con `parseInt`, devolver HTTP 400 `{ error: 'Invalid ID format' }` si `isNaN(id) || id <= 0`, delegar en `getCandidatesByPosition`, capturar `ServiceError` y devolver su `statusCode` con `{ error: err.message }`, y responder HTTP 200 con el array de DTOs en caso de éxito

- [X] T006 [P] [US1] Crear `backend/src/routes/positionRoutes.ts` con `Router` de Express y la ruta `router.get('/:id/candidates', getCandidatesByPositionController)`

- [X] T007 [US1] Registrar las rutas de posición en `backend/src/index.ts` añadiendo `import positionRoutes from './routes/positionRoutes'` y `app.use('/positions', positionRoutes)` junto al resto de rutas existentes

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Verificación de tipos, prueba manual con datos reales y confirmación del contrato REST.

- [X] T008 [P] Ejecutar `cd backend && npx tsc --noEmit` y corregir cualquier error de tipos en los ficheros nuevos o modificados

- [X] T009 [P] Verificar manualmente con el servidor arrancado:
  - `GET /positions/1/candidates` → HTTP 200, array con `fullName`, `currentInterviewStep`, `averageScore`
  - `GET /positions/999/candidates` → HTTP 404 `{ "error": "Position not found" }`
  - `GET /positions/abc/candidates` → HTTP 400 `{ "error": "Invalid ID format" }`
  - Candidato sin entrevistas puntuadas → `averageScore: null`
  - Posición sin candidatos → HTTP 200 `[]`

---

## Dependencies

```
T001 (compilación base)
  └── T002 (findByPositionId en Application)
        └── T003 (ServiceError + CandidateStatusDTO)
              └── T004 (getCandidatesByPosition)
                    ├── T005 (positionController)  [paralelo con T006]
                    └── T006 (positionRoutes)      [paralelo con T005]
                          └── T007 (registro en index.ts)
                                ├── T008 (tsc --noEmit)  [paralelo con T009]
                                └── T009 (verificación manual)
```

## Parallel Execution

**Story US1 — oportunidades de paralelismo**:

- T005 y T006 pueden desarrollarse en paralelo (ficheros independientes) una vez T004 esté completa.
- T008 y T009 pueden ejecutarse en paralelo una vez T007 esté completa.

## Implementation Strategy

**MVP**: Completar T001 → T007 en orden. Eso produce el endpoint funcional y verificable.

**Polish**: T008 y T009 garantizan calidad antes de hacer commit.

---

**Total tasks**: 9
**Tasks for US1**: 5 (T003–T007)
**Parallel opportunities**: 2 (T005‖T006, T008‖T009)
**Migrations required**: ninguna (schema existente soporta la consulta)
