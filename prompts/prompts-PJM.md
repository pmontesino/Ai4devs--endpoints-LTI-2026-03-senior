# Registro de Prompts - PJM

## 2026-05-19

1. Por favor registra los prompts faltantes.
2. Implementa las tareas restantes.
3. Esta es otra especificación a desarrollar: implementa el endpoint PUT /candidates/:id/stage que actualice la etapa actual del proceso de entrevista en la que se encuentra un candidato específico.
4. Clarify specification requirements.
5. (Respuesta Q1 — clarificación spec 005) B: Fire-and-forget — la base de datos se actualiza con éxito (200), el fallo de emisión se registra en el log pero no afecta la respuesta.
6. (Respuesta Q2 — clarificación spec 005) A: Libre — cualquier paso válido del flujo de la posición es destino aceptable, independientemente del orden actual.
7. (Respuesta Q3 — clarificación spec 005) A: Last-write-wins — ambas peticiones tienen éxito; la que persiste última gana, sin notificar conflicto.
8. (Respuesta Q4 — clarificación spec 005) B: Media — 10–50 req/s (ATS interno con varios reclutadores simultáneos).
9. Registra los prompts.
10. Desarrolla el plan para la especificación 005.
11. Genera las tareas de implementación para la especificación 005.
12. Implementa las tareas de la especificación 005.
13. Revisa la implementación.

## 2026-05-18

1. Incluye en el .gitignore todos los ficheros de Spec Kit.
2. Añade las siguientes instrucciones al copilot-instructions.md: secciones de Registro de Prompts, Formato del Archivo, Codificación y Lenguaje, y Gestión de Commits.
3. Crea una rama que se llame `backend-PJM`.
4. Agrega las reglas e instrucciones de registro de prompts, formato del archivo, codificación y lenguaje, y gestión de commits al `copilot-instructions.md`.
5. Crea una carpeta `prompts` y dentro el fichero `prompts-PJM.md`, y registra todos los prompts según las reglas del fichero `copilot-instructions.md`.
6. Agrega las reglas de desarrollo backend del fichero `backend-rules.md` en el `constitution.md`.
7. Agrega una regla en el `copilot-instructions.md` que indique que siempre que haya que hacer un desarrollo backend se lean y cumplan esas reglas. Texto añadido:

   ```markdown
   ## Desarrollo Backend

   Antes de escribir cualquier código backend, lee y cumple todas las reglas siguientes:

   ### Principio rector
   - Cada vez que escribas código, pregúntate si la estructura que estás creando hace que la próxima iteración del agente sea más fácil o más difícil. Si la respuesta es "más difícil", ese es tu siguiente refactor.
   - La disciplina arquitectónica es también disciplina de contexto: un copiloto es tan bueno como el contexto que puede cargar y la estructura que puede seguir.

   ### Domain-Driven Design (DDD)
   - Usa lenguaje ubicuo: los términos del negocio deben ser idénticos en código, specs y conversaciones con la IA.
   - Organiza por bounded contexts, no por capas técnicas.
   - Modela entidades ricas, nunca anémicas: la lógica de negocio vive dentro de la entidad.
   - Crea Value Objects inmutables y auto-validados para invariantes del dominio.
   - Define Aggregates con un único Aggregate Root como punto de entrada.
   - Los repositorios devuelven y persisten aggregates completos.
   - Emite Domain Events para desacoplar efectos secundarios.
   - Crea servicios de dominio solo cuando la lógica genuinamente no pertenezca a ninguna entidad.

   ### Arquitectura Hexagonal (Ports & Adapters)
   - El core del dominio nunca importa frameworks ni librerías externas.
   - Define ports como interfaces propiedad del core.
   - Los adapters implementan los ports y son intercambiables.
   - Estructura las carpetas como hexágonos independientes: src/modules/<dominio>/.
   - Inyecta dependencias explícitamente desde un composition root.
   - No uses hexagonal en prototipos, MVPs o CRUDs simples.

   ### SOLID
   - SRP: una clase tiene una única razón para cambiar (un único stakeholder/actor del negocio).
   - OCP: aplícalo principalmente en código tipo librería.
   - LSP: cualquier subtipo debe poder sustituir al supertipo sin romper el comportamiento.
   - ISP: prefiere muchas interfaces pequeñas y específicas. Un puerto = una capacidad.
   - DIP: los módulos de alto nivel no dependen de los de bajo nivel; ambos dependen de abstracciones.

   ### DRY (con criterio)
   - Una pieza de conocimiento, una representación autoritativa en el sistema.
   - No unifiques duplicación accidental.
   - Antes de extraer un helper, pregúntate si esos dos sitios cambiarán siempre juntos.

   ### CUPID (Dan North)
   - Composable, Unix philosophy, Predictable, Idiomatic, Domain-based.

   ### Patrones de diseño
   - Factory, Strategy, Observer, Repository, Decorator según necesidad.
   - Evita Singleton: oculta dependencias y rompe tests.

   ### Patrones avanzados (cuando aplique)
   - Result/Either type, Unit of Work, CQRS, Saga/Process Manager.

   ### Reglas operativas para trabajar con IA
   - Audita modelos anémicos, acoplamientos al framework y últimos commits.
   - No uses patrones, SOLID ni hexagonal como ceremonia.
   ```

8. Recuerda seguir la regla de documentar los prompts que voy escribiendo.
9. Agrega el prompt con el texto de las reglas agregado al `copilot-instructions.md`.
10. Añade las reglas explícitamente en el fichero de prompts en el prompt que corresponde.
11. Basándote en el código fuente del proyecto en estado brownfield, haz ingeniería inversa y crea las especificaciones que afecten al back. Los nombres de las especificaciones añádelos en el registro de prompts. Especificaciones creadas: `specs/001-gestion-candidatos/spec.md`, `specs/002-gestion-posiciones/spec.md`, `specs/003-flujo-entrevistas-aplicaciones/spec.md`.
12. Implementa el endpoint GET /positions/:id/candidates que devuelva todos los candidatos en proceso para una determinada posición, es decir, todas las aplicaciones asociadas al positionID recibido como parámetro de ruta. La respuesta debe ser un array en el que cada elemento represente a un candidato y contenga: el nombre completo del candidato (obtenido de la tabla candidate), el campo current_interview_step que indica en qué fase del proceso se encuentra (obtenido de la tabla application), y la puntuación media del candidato calculada como el promedio de los score de todas las entrevistas (interview) que ha realizado dentro de esa aplicación. Ten en cuenta que un candidato puede tener varias entrevistas con score asociadas a su aplicación, por lo que la media debe agregarse correctamente a nivel de aplicación; si un candidato aún no tiene entrevistas con score registrado, se representa como null en la respuesta. Sigue las buenas prácticas del proyecto: valida el positionID recibido, gestiona el caso en que la posición no exista devolviendo el código HTTP adecuado, mantén la lógica de negocio fuera del controlador delegándola en la capa de aplicación/servicio, accede a la persistencia a través del repositorio correspondiente sin acoplar el dominio al ORM, y devuelve un DTO limpio y estable que no exponga la estructura interna de las tablas. Especificación creada: `specs/004-endpoint-candidatos-por-posicion/spec.md`.
13. Desarrolla el plan para la especificación 004. Artefactos generados: `specs/004-endpoint-candidatos-por-posicion/plan.md`, `research.md`, `data-model.md`, `contracts/openapi.yaml`.
14. Crea las tasks para el plan de la especificación 004. Artefacto generado: `specs/004-endpoint-candidatos-por-posicion/tasks.md`.
15. Ahora implementa las tasks de la spec 004. Ficheros creados o modificados: `backend/src/domain/models/Application.ts` (método `findByPositionId`), `backend/src/application/services/positionService.ts`, `backend/src/presentation/controllers/positionController.ts`, `backend/src/routes/positionRoutes.ts`, `backend/src/index.ts` (registro de `/positions`). Compilación TypeScript verificada sin errores (`tsc --noEmit`).
16. Analiza la consistencia y calidad de los artefactos de la spec 004 (speckit.analyze). Resultado: 0 problemas críticos, 2 HIGH (inconsistencia de tipo en `currentInterviewStep` y ambigüedad de "identificador o nombre"), 3 MEDIUM (SC-001 sin cobertura de tarea, trade-off constitucional de entidades anémicas, "carga normal" no definida).
17. Incluye los prompts no registrados. En el futuro, registra todos los prompts.
18. Implementa las tareas restantes.
