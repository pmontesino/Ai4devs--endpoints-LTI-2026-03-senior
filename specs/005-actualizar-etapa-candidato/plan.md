# Implementation Plan: Endpoint PUT /candidates/:id/stage

**Branch**: `backend-PJM` | **Date**: 2026-05-19 | **Spec**: [spec.md](spec.md)

## Summary

Exponer el endpoint `PUT /candidates/:id/stage` que actualice el campo `currentInterviewStep` de una aplicación activa para un candidato. La operación valida que el candidato existe, que la aplicación pertenece al candidato, que el nuevo paso pertenece al flujo de entrevistas de la posición, y emite el evento de dominio `CandidateStageChanged` de forma *fire-and-forget* tras una actualización exitosa. Implementa la misma arquitectura en capas que spec 004: modelo de dominio → servicio de aplicación → controlador → ruta.

## Technical Context

**Language/Version**: TypeScript 4.9.5 / Node.js 20.x  
**Target ES**: `es5` (crítico: subclases de `Error` requieren `Object.setPrototypeOf`)  
**Primary Dependencies**: Express 4, Prisma 5.14.0, @prisma/client  
**Storage**: PostgreSQL en `127.0.0.1:5433` vía `DATABASE_URL` en `.env`  
**Testing**: Jest + ts-jest  
**Target Platform**: Servidor HTTP local / Docker (puerto 3010)  
**Performance Goals**: p95 < 500 ms bajo 10–50 req/s (SC-001)  
**Constraints**: Sin autenticación; respuesta DTO no expone internos del ORM; sin migración de esquema  
**Concurrency**: Last-write-wins (sin optimistic locking en v1)

## Constitution Check

| Regla | Estado | Notas |
|---|---|---|
| Dominio sin imports de framework/ORM | ✅ OK | Los métodos nuevos del modelo usan PrismaClient interno; el servicio no importa Prisma directamente |
| Lógica de negocio fuera del controlador | ✅ OK | Controlador solo valida primitivos y delega (FR-010) |
| Repositorio / acceso a datos centralizado | ✅ OK | Nuevos métodos en `Application` e `InterviewStep` siguiendo patrón existente |
| DTO estable que no expone internos del ORM | ✅ OK | `StageUpdatedDTO` solo incluye IDs semánticos del negocio |
| SRP en controlador, servicio y modelo | ✅ OK | Cada fichero tiene una única razón de cambio |
| DRY | ✅ OK | `ServiceError` se extrae a `errors.ts` y se reutiliza desde ambos servicios |
| Event emission desacoplada | ✅ OK | Función `emitCandidateStageChanged` encapsula la emisión; fire-and-forget confirmado |
| ES5 instanceof fix | ✅ OK | `ServiceError` en `errors.ts` incluye `Object.setPrototypeOf` |
| YAGNI | ✅ OK | Sin optimistic locking, sin mensajería externa, sin auth |

## Project Structure

### Documentation (this feature)

```text
specs/005-actualizar-etapa-candidato/
├── spec.md              ← especificación funcional
├── plan.md              ← este fichero
├── research.md          ← decisiones técnicas (Phase 0)
├── data-model.md        ← entidades y relaciones (Phase 1)
├── contracts/
│   └── openapi.yaml     ← contrato REST del endpoint (Phase 1)
└── tasks.md             ← tareas de implementación (generado por /speckit.tasks)
```

### Source Code

```text
backend/
└── src/
    ├── application/
    │   ├── errors.ts                          ← CREAR: ServiceError compartido
    │   └── services/
    │       ├── positionService.ts             ← MODIFICAR: importar ServiceError desde errors.ts
    │       └── candidateStageService.ts       ← CREAR: updateCandidateStage() + StageUpdatedDTO
    ├── domain/
    │   ├── events/
    │   │   └── CandidateStageChanged.ts       ← CREAR: interfaz + función de emisión
    │   └── models/
    │       ├── Application.ts                 ← MODIFICAR: findByIdAndCandidateId(), updateInterviewStep()
    │       └── InterviewStep.ts               ← MODIFICAR: findByIdAndFlowId()
    └── presentation/
        └── controllers/
            └── candidateStageController.ts    ← CREAR: updateCandidateStageController()
routes/
└── candidateRoutes.ts                         ← MODIFICAR: añadir PUT /:id/stage
```

**Structure Decision**: Patrón de capas existente (modelo → servicio → controlador → ruta). Se añade la carpeta `domain/events/` para el evento de dominio, siguiendo la convención DDD de emitir eventos desde el servicio de aplicación.

## Implementation Phases

### Phase 0 — Research (ver research.md)

- Decisión de `findByIdAndCandidateId` en una sola query Prisma `findFirst`
- Decisión de `updateInterviewStep` como método estático dedicado
- Decisión de `findByIdAndFlowId` para validación de paso en flujo
- Decisión de extraer `ServiceError` a `errors.ts` (DRY)
- Decisión de `emitCandidateStageChanged` como función sin-async fire-and-forget

**Output**: [research.md](research.md) — todas las decisiones resueltas

### Phase 1 — Design & Contracts

#### Paso 1: Modelo de datos (ver data-model.md)

Entidades implicadas ya existen. Se añaden métodos de consulta y actualización a `Application` e `InterviewStep`:

```typescript
// Application.ts — métodos nuevos
static async findByIdAndCandidateId(applicationId: number, candidateId: number): Promise<Application | null>
static async updateInterviewStep(applicationId: number, newStep: number): Promise<void>

// InterviewStep.ts — método nuevo
static async findByIdAndFlowId(id: number, interviewFlowId: number): Promise<InterviewStep | null>
```

#### Paso 2: Errores compartidos y evento de dominio

```typescript
// application/errors.ts
export class ServiceError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'ServiceError';
    Object.setPrototypeOf(this, ServiceError.prototype); // ES5 fix
  }
}

// domain/events/CandidateStageChanged.ts
export interface CandidateStageChangedEvent { candidateId, applicationId, previousStep, newStep, occurredAt }
export function emitCandidateStageChanged(event: CandidateStageChangedEvent): void { /* fire-and-forget */ }
```

#### Paso 3: Servicio de aplicación

```typescript
// candidateStageService.ts
export type StageUpdatedDTO = {
  applicationId: number;
  candidateId: number;
  positionId: number;
  currentInterviewStep: number;
  previousInterviewStep: number;
};

export const updateCandidateStage = async (
  candidateId: number,
  applicationId: number,
  newStep: number
): Promise<StageUpdatedDTO>
```

**Flujo de validación** (orden estricto):
1. `Candidate.findOne(candidateId)` → `null` → `ServiceError(404, 'Candidate not found')`
2. `Application.findByIdAndCandidateId(applicationId, candidateId)` → `null` → `ServiceError(404, 'Application not found')`
3. `Position.findOne(application.positionId)` → obtiene `interviewFlowId`
4. `InterviewStep.findByIdAndFlowId(newStep, position.interviewFlowId)` → `null` → `ServiceError(400, 'Invalid interview step for this position\'s flow')`
5. Idempotencia: `application.currentInterviewStep === newStep` → devuelve DTO sin escritura
6. `previousStep = application.currentInterviewStep`
7. `Application.updateInterviewStep(applicationId, newStep)`
8. `emitCandidateStageChanged({ candidateId, applicationId, previousStep, newStep, occurredAt: new Date() })`
9. `return StageUpdatedDTO`

#### Paso 4: Controlador

```typescript
// candidateStageController.ts
export const updateCandidateStageController = async (req: Request, res: Response) => {
  const candidateId = parseInt(req.params.id);
  if (isNaN(candidateId) || candidateId <= 0)
    return res.status(400).json({ error: 'Invalid candidate ID' });

  const { applicationId, currentInterviewStep } = req.body;
  if (!Number.isInteger(applicationId) || applicationId <= 0 ||
      !Number.isInteger(currentInterviewStep) || currentInterviewStep <= 0)
    return res.status(400).json({ error: 'Missing required fields: applicationId, currentInterviewStep' });

  try {
    const dto = await updateCandidateStage(candidateId, applicationId, currentInterviewStep);
    return res.status(200).json(dto);
  } catch (error) {
    if (error instanceof ServiceError)
      return res.status(error.statusCode).json({ error: error.message });
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};
```

#### Paso 5: Ruta y registro

```typescript
// candidateRoutes.ts — añadir:
import { updateCandidateStageController } from '../presentation/controllers/candidateStageController';
router.put('/:id/stage', updateCandidateStageController);
```

#### Paso 6: Contrato REST (ver contracts/openapi.yaml)

`PUT /candidates/{id}/stage` con respuestas 200, 400, 404, 500.

## Decisions

| Decisión | Elegida | Alternativa rechazada | Motivo |
|---|---|---|---|
| Extracción `ServiceError` | `application/errors.ts` compartido | Redefinir en cada servicio | DRY — una representación autoritativa |
| Validación ownership | `findByIdAndCandidateId` (una sola query) | `findOne` + check JS | Eficiencia + no revela existencia del recurso |
| Validación paso en flujo | `findByIdAndFlowId` (una sola query) | `findOne` + comparación JS | Eficiencia + claridad semántica |
| Actualización parcial | `updateInterviewStep` estático | `save()` completo | Sin cargar todo el objeto; un propósito claro |
| Idempotencia | Comprobación previa en servicio | Sin comprobación | FR-008 explícito; evita writes innecesarios |
| Emisión evento | `emitCandidateStageChanged` síncronofire-and-forget | EventEmitter / async | v1 sin infraestructura de mensajería; FR-009 |
| Concurrencia | Last-write-wins | Optimistic locking (409) | Decisión clarificada — v1 sin control de versión |
| Directorio eventos | `domain/events/` | `application/events/` | El evento es un concepto de dominio (DDD) |
