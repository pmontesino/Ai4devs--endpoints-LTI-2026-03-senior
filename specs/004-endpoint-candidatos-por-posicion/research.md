# Research: Endpoint GET /positions/:id/candidates

**Feature**: 004-endpoint-candidatos-por-posicion
**Date**: 2026-05-18

## Stack confirmado

| Aspecto | Decisión | Fuente |
|---|---|---|
| Lenguaje | TypeScript 5.x | `backend/tsconfig.json` |
| Runtime | Node.js 18+ | `backend/package.json` |
| Framework HTTP | Express 4 | `backend/src/index.ts` |
| ORM | Prisma 5 (@prisma/client) | `backend/prisma/schema.prisma` |
| Base de datos | PostgreSQL | `datasource db` en schema.prisma |
| Testing | Jest + ts-jest | `backend/jest.config.js` |

## Consulta Prisma con includes encadenados

**Decisión**: Usar `prisma.application.findMany` con `include` anidado para obtener en una sola query el candidato y sus entrevistas.

```typescript
prisma.application.findMany({
  where: { positionId },
  include: {
    candidate: { select: { firstName: true, lastName: true } },
    interviews: { select: { score: true } },
  },
})
```

**Rationale**: Prisma soporta `include` anidado y `select` para limitar campos. Una sola query es más eficiente que N+1 queries. El esquema ya define las relaciones `Application → Candidate` y `Application → Interview[]`.

**Alternativa rechazada**: Tres queries separadas (position, applications, interviews) — produce N+1 y mayor complejidad.

## Cálculo de media con valores nulos en TypeScript

**Decisión**: Filtrar con `score !== null` antes de calcular, y devolver `null` si el array resultante está vacío.

```typescript
const scores = interviews
  .map(i => i.score)
  .filter((s): s is number => s !== null);

const averageScore = scores.length > 0
  ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100
  : null;
```

**Rationale**: `score = 0` es un valor válido (p.ej. candidato muy malo). Distinguir `null` (sin datos) de `0` (datos reales de puntuación cero) es semánticamente correcto y explícito en la spec.

**Redondeo**: `Math.round(x * 100) / 100` da exactamente 2 decimales sin dependencias externas.

## Convención de errores tipados en el proyecto

**Decisión**: Crear un error tipado con `statusCode` para que el controlador pueda discriminar 404 vs 500.

```typescript
// En positionService.ts
class ServiceError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
  }
}
// Uso:
throw new ServiceError(404, 'Position not found');
```

**Rationale**: El proyecto no tiene una clase de error base establecida. Este patrón mínimo (sin over-engineering) permite al controlador hacer `if (err instanceof ServiceError)` sin lógica de negocio. Consistente con cómo `candidateService.ts` lanza errores con mensajes descriptivos.

**Alternativa rechazada**: Retornar `null` desde el servicio y dejar al controlador decidir si es 404 o 500 — mezcla responsabilidades.

## Validación del parámetro `:id`

**Decisión**: `parseInt(req.params.id)` + comprobación `isNaN(id) || id <= 0`.

**Rationale**: Consistente con el patrón de `getCandidateById` en `candidateController.ts` que ya usa `parseInt` + `isNaN`. Se añade `id <= 0` para rechazar ceros y negativos como IDs inválidos.

## Estructura de ficheros nuevos

**Decisión**: Seguir exactamente la estructura existente:
- `domain/models/` → solo acceso a datos
- `application/services/` → lógica de negocio + DTO
- `presentation/controllers/` → validación HTTP + delegación
- `routes/` → definición de rutas Express

**Rationale**: La consistencia con el código existente facilita la orientación de cualquier colaborador o agente de IA que lea el proyecto.
