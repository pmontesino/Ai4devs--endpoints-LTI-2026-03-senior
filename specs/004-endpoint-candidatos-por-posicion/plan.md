# Implementation Plan: Endpoint GET /positions/:id/candidates

**Branch**: `004-endpoint-candidatos-por-posicion` | **Date**: 2026-05-18 | **Spec**: [spec.md](spec.md)

## Summary

Exponer el endpoint `GET /positions/:id/candidates` que devuelva un array de DTOs, uno por candidato en proceso para la posición indicada, con nombre completo (`fullName`), fase actual del flujo (`currentInterviewStep`) y puntuación media de sus entrevistas (`averageScore`). La implementación sigue el patrón arquitectónico existente en el proyecto brownfield: modelo de dominio → servicio de aplicación → controlador → ruta, sin acoplar la lógica de negocio al ORM.

## Technical Context

**Language/Version**: TypeScript 5.x / Node.js 18+
**Primary Dependencies**: Express 4, Prisma ORM 5, @prisma/client
**Storage**: PostgreSQL (Prisma schema ya definido: Application, Candidate, Interview, Position)
**Testing**: Jest (jest.config.js presente)
**Target Platform**: Servidor HTTP local / Docker (puerto 3010)
**Project Type**: Web service REST (backend Express)
**Performance Goals**: Respuesta < 1 segundo bajo carga normal
**Constraints**: Sin autenticación implementada; respuesta no expone campos internos del ORM
**Scale/Scope**: Endpoint de consulta agregada sobre datos existentes; sin escrituras

## Constitution Check

*Checklist basado en las reglas de desarrollo backend del proyecto:*

| Regla | Estado | Notas |
|---|---|---|
| Dominio sin imports de framework/ORM | ✅ OK | La lógica de media se calcula en el servicio, no en el modelo |
| Lógica de negocio fuera del controlador | ✅ OK | Controlador solo valida parámetro y delega |
| Repositorio / acceso a datos centralizado | ✅ OK | Nuevo método en `Application` siguiendo patrón `findOne` existente |
| DTO estable que no expone internos del ORM | ✅ OK | `CandidateStatusDTO` no incluye ids internos ni relaciones Prisma |
| SRP en controlador, servicio y modelo | ✅ OK | Cada capa tiene una única responsabilidad |
| DRY | ✅ OK | Reutiliza `Position.findOne` existente; no duplica lógica de validación |
| YAGNI | ✅ OK | No se crea fichero de tipos separado para un único DTO |

## Project Structure

### Documentation (this feature)

```text
specs/004-endpoint-candidatos-por-posicion/
├── plan.md          ← este fichero
├── research.md      ← decisiones técnicas (Phase 0)
├── data-model.md    ← entidades y relaciones (Phase 1)
├── contracts/
│   └── openapi.yaml ← contrato REST del nuevo endpoint (Phase 1)
└── tasks.md         ← tareas de implementación (generado por /speckit.tasks)
```

### Source Code

```text
backend/
├── src/
│   ├── domain/
│   │   └── models/
│   │       └── Application.ts          ← MODIFICAR: añadir findByPositionId()
│   ├── application/
│   │   └── services/
│   │       └── positionService.ts      ← CREAR: getCandidatesByPosition() + CandidateStatusDTO
│   ├── presentation/
│   │   └── controllers/
│   │       └── positionController.ts   ← CREAR: getCandidatesByPositionController()
│   ├── routes/
│   │   └── positionRoutes.ts           ← CREAR: GET /:id/candidates
│   └── index.ts                        ← MODIFICAR: registrar /positions
└── prisma/
    └── schema.prisma                   ← SIN CAMBIOS (esquema ya soporta la consulta)
```

**Structure Decision**: Patrón de capas existente (modelo → servicio → controlador → ruta). No se introduce arquitectura hexagonal ya que el proyecto es un CRUD brownfield sin complejidad de dominio que lo justifique.

## Implementation Phases

### Phase 0 — Research (ver research.md)

- Confirmar que Prisma soporta consulta con `include` encadenado (Application → Candidate + Interviews)
- Confirmar patrón de cálculo de media con valores nulos en TypeScript
- Confirmar convención de errores tipados en el proyecto

**Output**: [research.md](research.md) — todas las decisiones resueltas

### Phase 1 — Design & Contracts

#### Paso 1: Modelo de datos (ver data-model.md)

Entidades implicadas ya existen. Se añade un método de consulta al modelo `Application`:

```typescript
// Application.ts — nuevo método estático
static async findByPositionId(positionId: number): Promise<ApplicationWithRelations[]>
```

La consulta Prisma incluye `candidate` (firstName, lastName) e `interviews` (score), filtrada por `positionId`.

#### Paso 2: Servicio de aplicación

```typescript
// positionService.ts
export type CandidateStatusDTO = {
  fullName: string;
  currentInterviewStep: number;
  averageScore: number | null;
};

export const getCandidatesByPosition = async (
  positionId: number
): Promise<CandidateStatusDTO[]>
```

Lógica de `averageScore`:
- Filtra entrevistas con `score !== null`
- Si no hay ninguna → `null`
- Si hay alguna → `Math.round((sum / count) * 100) / 100` (2 decimales)

#### Paso 3: Controlador

```typescript
// positionController.ts
export const getCandidatesByPositionController = async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID format' });
  // delega en getCandidatesByPosition → 404 si posición no existe → 200 con array
}
```

#### Paso 4: Ruta y registro

```typescript
// positionRoutes.ts
router.get('/:id/candidates', getCandidatesByPositionController);

// index.ts
app.use('/positions', positionRoutes);
```

#### Paso 5: Contrato REST (ver contracts/openapi.yaml)

`GET /positions/{id}/candidates` con respuestas 200, 400, 404.

## Decisions

| Decisión | Elegida | Alternativa rechazada | Motivo |
|---|---|---|---|
| `averageScore` sin scores | `null` | `0` | Distingue "sin datos" de "puntuación cero real" |
| `score = 0` | Incluido en media | Excluido | Cero es una puntuación válida |
| `currentInterviewStep` | Id numérico del `InterviewStep` | Nombre del paso | Consistente con el campo `currentInterviewStep: number` del modelo `Application` |
| DTO | Definido inline en `positionService.ts` | Fichero `types/` separado | YAGNI — un único consumidor |
| Error tipado en servicio | `{ statusCode, message }` lanzado como `Error` con propiedad extra | Throw string | Permite al controlador discriminar 404 vs 500 sin lógica de negocio |
| Cálculo de media | En el servicio (JavaScript) | En la query SQL (Prisma `_avg`) | Consistente con el patrón del proyecto; evita acoplar lógica al ORM |
