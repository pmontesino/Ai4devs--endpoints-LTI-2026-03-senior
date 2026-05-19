# Data Model: Endpoint GET /positions/:id/candidates

**Feature**: 004-endpoint-candidatos-por-posicion
**Date**: 2026-05-18

## Entidades implicadas (sin cambios de schema)

El esquema Prisma existente ya soporta completamente esta consulta. No se requieren migraciones.

### Position

```
Position {
  id              Int      @id
  title           String
  status          String   // "Draft" | "Open" | "Closed"
  ...
  applications    Application[]
}
```

Usada para verificar existencia antes de consultar candidatos. Acceso mediante `Position.findOne(id)` ya implementado.

### Application

```
Application {
  id                   Int
  positionId           Int      → Position
  candidateId          Int      → Candidate
  applicationDate      DateTime
  currentInterviewStep Int      → InterviewStep (id del paso actual)
  notes                String?
  interviews           Interview[]
}
```

Entidad central de la consulta. Vincula un candidato con una posición y registra su progreso. **Se añade el método `findByPositionId`** para recuperar todas las aplicaciones de una posición junto con sus relaciones.

### Candidate

```
Candidate {
  id        Int
  firstName String   // usado para componer fullName
  lastName  String   // usado para componer fullName
  email     String
  ...
}
```

Solo se leen `firstName` y `lastName` para construir el DTO. Acceso mediante `include.candidate` en la query de Application.

### Interview

```
Interview {
  id              Int
  applicationId   Int      → Application
  interviewStepId Int
  employeeId      Int
  interviewDate   DateTime
  result          String?
  score           Int?     // nullable — puede ser null si aún no puntuada
  notes           String?
}
```

Solo se lee el campo `score`. Se filtra `score !== null` para el cálculo de la media. Acceso mediante `include.interviews` en la query de Application.

## Relaciones relevantes

```
Position (1) ──── (N) Application (N) ──── (1) Candidate
                       │
                       └── (N) Interview
```

Una posición tiene N aplicaciones. Cada aplicación pertenece a un candidato (1:1 en el contexto de una posición) y puede tener N entrevistas.

## Nuevo método de dominio: `Application.findByPositionId`

```typescript
// Tipo de retorno (inferido de Prisma, no requiere nuevo modelo)
type ApplicationWithRelations = {
  id: number;
  currentInterviewStep: number;
  candidate: {
    firstName: string;
    lastName: string;
  };
  interviews: {
    score: number | null;
  }[];
};

// Método a añadir en Application.ts
static async findByPositionId(positionId: number): Promise<ApplicationWithRelations[]> {
  return prisma.application.findMany({
    where: { positionId },
    include: {
      candidate: {
        select: { firstName: true, lastName: true },
      },
      interviews: {
        select: { score: true },
      },
    },
  });
}
```

## DTO de respuesta: `CandidateStatusDTO`

```typescript
// Definido en positionService.ts (inline, no fichero separado)
export type CandidateStatusDTO = {
  fullName: string;           // `${candidate.firstName} ${candidate.lastName}`
  currentInterviewStep: number; // id numérico del InterviewStep actual
  averageScore: number | null;  // promedio de scores no nulos; null si ninguno
};
```

### Ejemplo de respuesta

```json
[
  {
    "fullName": "Ana García",
    "currentInterviewStep": 2,
    "averageScore": 7.5
  },
  {
    "fullName": "Carlos López",
    "currentInterviewStep": 1,
    "averageScore": null
  },
  {
    "fullName": "María Fernández",
    "currentInterviewStep": 3,
    "averageScore": 4.0
  }
]
```

## Sin cambios de schema ni migraciones

Todas las relaciones necesarias (`Application → Candidate`, `Application → Interview`) ya están definidas en `backend/prisma/schema.prisma`. No se requiere ninguna migración de base de datos.
