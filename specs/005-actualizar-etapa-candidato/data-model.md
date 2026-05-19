# Data Model: Endpoint PUT /candidates/:id/stage

**Feature**: 005-actualizar-etapa-candidato  
**Date**: 2026-05-19

## Entidades implicadas (sin cambios de esquema)

El esquema Prisma existente soporta completamente esta operación. **No se requieren migraciones**.

---

### Candidate

```
Candidate {
  id        Int      @id
  firstName String
  lastName  String
  email     String   @unique
  ...
  applications Application[]
}
```

Usada para verificar existencia del candidato (FR-004). Acceso mediante `Candidate.findOne(id)` ya implementado.

---

### Application

```
Application {
  id                   Int      @id
  positionId           Int      → Position
  candidateId          Int      → Candidate
  applicationDate      DateTime
  currentInterviewStep Int      → InterviewStep (FK — paso actual)
  notes                String?
}
```

Entidad central de la operación. Vincula un candidato con una posición y registra su progreso.

**Métodos nuevos** a añadir al modelo de dominio:

```typescript
// Busca una aplicación por id Y verifica que pertenece al candidato indicado (una sola query)
static async findByIdAndCandidateId(
  applicationId: number,
  candidateId: number
): Promise<Application | null>

// Actualiza únicamente el campo currentInterviewStep
static async updateInterviewStep(
  applicationId: number,
  newStep: number
): Promise<void>
```

---

### Position

```
Position {
  id              Int     @id
  interviewFlowId Int     → InterviewFlow  ← campo clave para validar el paso
  title           String
  ...
}
```

Usada para obtener el `interviewFlowId` asociado a la posición de la aplicación, necesario para validar que el nuevo paso pertenece al flujo correcto (FR-006). Acceso mediante `Position.findOne(id)` ya implementado.

---

### InterviewFlow

```
InterviewFlow {
  id             Int     @id
  description    String?
  interviewSteps InterviewStep[]
  positions      Position[]
}
```

No se accede directamente; su `id` se usa como filtro en la consulta de `InterviewStep`.

---

### InterviewStep

```
InterviewStep {
  id              Int    @id
  interviewFlowId Int    → InterviewFlow
  interviewTypeId Int    → InterviewType
  name            String
  orderIndex      Int    // define el orden dentro del flujo
}
```

Usada para verificar que el nuevo paso (`currentInterviewStep`) pertenece al flujo de la posición.

**Método nuevo** a añadir:

```typescript
// Busca un paso verificando simultáneamente su id y su flujo (FR-006)
static async findByIdAndFlowId(
  id: number,
  interviewFlowId: number
): Promise<InterviewStep | null>
```

---

### CandidateStageChangedEvent *(evento de dominio)*

No es una entidad Prisma; se define como interfaz TypeScript en `backend/src/domain/events/CandidateStageChanged.ts`.

```typescript
interface CandidateStageChangedEvent {
  candidateId:   number;
  applicationId: number;
  previousStep:  number;
  newStep:       number;
  occurredAt:    Date;
}
```

---

## Relaciones relevantes para la operación

```
Candidate (1) ──── (N) Application (N) ──── (1) Position (N) ──── (1) InterviewFlow
                            │                                               │
                    currentInterviewStep                           (N) InterviewStep
                     (FK → InterviewStep)                   ─────────────────────────
                                                              se valida que el step
                                                              pertenece a este flow
```

**Flujo de validación (orden de consultas)**:

```
1. Candidate.findOne(candidateId)             → null  → 404 "Candidate not found"
2. Application.findByIdAndCandidateId(…)      → null  → 404 "Application not found"
3. Position.findOne(application.positionId)   → interviewFlowId
4. InterviewStep.findByIdAndFlowId(…)         → null  → 400 "Invalid interview step…"
5. idempotency: currentStep === newStep       →        → 200 (sin escritura)
6. Application.updateInterviewStep(…)         → persist
7. emitCandidateStageChanged(…)              → fire-and-forget
8. return StageUpdatedDTO
```

---

## DTO de respuesta exitosa

```typescript
type StageUpdatedDTO = {
  applicationId:         number;
  candidateId:           number;
  positionId:            number;
  currentInterviewStep:  number;   // nuevo paso (= el recibido en el body)
  previousInterviewStep: number;   // paso anterior antes de la actualización
};
```

En el caso idempotente (mismo paso), `currentInterviewStep === previousInterviewStep`.
