# Research: Endpoint PUT /candidates/:id/stage

**Feature**: 005-actualizar-etapa-candidato  
**Date**: 2026-05-19

## Stack confirmado

| Aspecto | Decisión | Fuente |
|---|---|---|
| Lenguaje | TypeScript 4.9.5 | `backend/tsconfig.json` — target `"es5"` |
| Runtime | Node.js 20.x | `backend/package.json` |
| Framework HTTP | Express 4 | `backend/src/index.ts` |
| ORM | Prisma 5 (@prisma/client) | `backend/prisma/schema.prisma` |
| Base de datos | PostgreSQL (puerto 5433) | `.env` → `DATABASE_URL` |
| Testing | Jest + ts-jest | `backend/jest.config.js` |

**Nota crítica sobre target ES5**: TypeScript compilado a ES5 rompe `instanceof` en subclases de `Error`. Todas las clases que extiendan `Error` deben incluir `Object.setPrototypeOf(this, ClassName.prototype)` en su constructor — patrón ya establecido en `positionService.ts` (`ServiceError`).

---

## Validación del paso de entrevista en el flujo de la posición

**Decisión**: Consulta `InterviewStep` filtrada por `id` y `interviewFlowId` de la posición, en un único `findFirst`.

```typescript
// InterviewStep.ts — nuevo método estático
static async findByIdAndFlowId(id: number, interviewFlowId: number): Promise<InterviewStep | null> {
  const data = await prisma.interviewStep.findFirst({
    where: { id, interviewFlowId },
  });
  if (!data) return null;
  return new InterviewStep(data);
}
```

**Rationale**: Una sola query comprueba simultáneamente existencia del paso Y pertenencia al flujo correcto. Es más eficiente que dos queries separadas (`findUnique` + comparación de `interviewFlowId` en JavaScript) y sigue el patrón `findFirst` de Prisma para filtros compuestos.

**Alternativa rechazada**: `InterviewStep.findOne(id)` + `if (step.interviewFlowId !== position.interviewFlowId)` — correcto pero requiere dos objetos y lógica extra en el servicio.

---

## Ownership check candidato–aplicación en una sola query

**Decisión**: Añadir `Application.findByIdAndCandidateId(applicationId, candidateId)` usando `prisma.application.findFirst` con filtro compuesto.

```typescript
static async findByIdAndCandidateId(
  applicationId: number,
  candidateId: number
): Promise<Application | null> {
  const data = await prisma.application.findFirst({
    where: { id: applicationId, candidateId },
  });
  if (!data) return null;
  return new Application(data);
}
```

**Rationale**: Combina la búsqueda con la verificación de propiedad en una sola query. Devuelve `null` tanto si la aplicación no existe como si existe pero pertenece a otro candidato — el controlador responde con el mismo HTTP 404 en ambos casos, evitando revelar qué recurso es inaccesible (seguridad).

**Alternativa rechazada**: `Application.findOne(applicationId)` + check `application.candidateId === candidateId` en el servicio — expone dos comportamientos con el mismo código de respuesta, pero requiere dos roundtrips de lógica condicional y es menos claro.

---

## Actualización de `currentInterviewStep` en la Application

**Decisión**: Añadir `Application.updateInterviewStep(applicationId, newStep)` como método estático que ejecuta `prisma.application.update`.

```typescript
static async updateInterviewStep(applicationId: number, newStep: number): Promise<void> {
  await prisma.application.update({
    where: { id: applicationId },
    data: { currentInterviewStep: newStep },
  });
}
```

**Rationale**: El método `save()` existente reconstruye todo el objeto antes de persistir. Para una actualización parcial de un único campo es más eficiente y explícito un método dedicado. Sigue el patrón de responsabilidad única (SRP): el método tiene un único propósito claro.

**Alternativa rechazada**: Reutilizar `save()` cargando la aplicación completa, modificando el campo y guardando — genera queries innecesarias y acopla la actualización a la carga completa del modelo.

---

## Idempotencia: misma etapa sin escritura

**Decisión**: Comparar `application.currentInterviewStep === newStep` en el servicio antes de la actualización. Si coinciden, devolver el DTO inmediatamente sin escribir en BD ni emitir evento.

**Rationale**: FR-008 lo exige explícitamente. Evita writes innecesarios y mantiene la idempotencia HTTP semántica (repeated PUT con mismo body = mismo resultado). El evento `CandidateStageChanged` solo debe emitirse cuando hay un cambio real de estado.

---

## Evento de dominio `CandidateStageChanged`

**Decisión**: Implementar como una función `emitCandidateStageChanged` en `backend/src/domain/events/CandidateStageChanged.ts` que registra el evento en el log (console.log) de forma *fire-and-forget*. El servicio la llama con `try/catch` interno para garantizar que los errores no se propaguen.

```typescript
// CandidateStageChanged.ts
export interface CandidateStageChangedEvent {
  candidateId: number;
  applicationId: number;
  previousStep: number;
  newStep: number;
  occurredAt: Date;
}

export function emitCandidateStageChanged(event: CandidateStageChangedEvent): void {
  try {
    // v1: log en consola; en v2 se puede sustituir por un bus de eventos real
    console.log('[CandidateStageChanged]', JSON.stringify(event));
  } catch (err) {
    console.error('[CandidateStageChanged] Error al emitir evento:', err);
  }
}
```

**Rationale**: FR-009 especifica *fire-and-forget*. La función no es async, encapsula sus propios errores y no propaga excepciones al servicio. En una v2 se puede reemplazar el body de `emitCandidateStageChanged` sin cambiar la interfaz ni el servicio.

**Alternativa rechazada**: EventEmitter de Node — añade complejidad de registro de listeners para un único consumidor que no existe en v1.

---

## Extracción de `ServiceError` a módulo compartido

**Decisión**: Crear `backend/src/application/errors.ts` con la clase `ServiceError` (extrayéndola de `positionService.ts`) y actualizar `positionService.ts` para importarla desde ahí.

**Rationale**: La constitución exige DRY — "una pieza de conocimiento, una representación autoritativa en el sistema". `ServiceError` ya existe en `positionService.ts`; el nuevo servicio `candidateStageService.ts` necesita lanzar los mismos errores tipados. Definirla dos veces viola DRY explícitamente. La extracción a `errors.ts` es el refactor mínimo necesario.

**Alternativa rechazada**: Redefinir `ServiceError` en `candidateStageService.ts` — viola DRY y genera inconsistencia si el patrón de error evoluciona.

---

## Convención de validación de entrada en el controlador

**Decisión**: El controlador valida solo que los parámetros sean enteros positivos (`parseInt` + `isNaN` + `<= 0`), sin lógica de negocio. La validación de existencia y pertenencia la realiza el servicio.

**Rationale**: Consistente con el patrón existente en `positionController.ts` y `candidateController.ts`. Mantiene el controlador como adaptador HTTP puro (FR-010).

---

## Estructura de ficheros nuevos y modificados

```
backend/src/
├── application/
│   ├── errors.ts                         ← CREAR: ServiceError compartido
│   └── services/
│       ├── positionService.ts            ← MODIFICAR: importar ServiceError desde errors.ts
│       └── candidateStageService.ts      ← CREAR: updateCandidateStage() + StageUpdatedDTO
├── domain/
│   ├── events/
│   │   └── CandidateStageChanged.ts      ← CREAR: evento + función de emisión
│   └── models/
│       ├── Application.ts                ← MODIFICAR: findByIdAndCandidateId(), updateInterviewStep()
│       └── InterviewStep.ts              ← MODIFICAR: findByIdAndFlowId()
└── presentation/
    └── controllers/
        └── candidateStageController.ts   ← CREAR: updateCandidateStageController()
routes/
└── candidateRoutes.ts                    ← MODIFICAR: añadir PUT /:id/stage
```
