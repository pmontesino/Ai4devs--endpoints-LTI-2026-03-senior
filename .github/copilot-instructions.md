<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
specs/005-actualizar-etapa-candidato/plan.md
<!-- SPECKIT END -->

# Instrucciones del proyecto

## Registro de Prompts

- Registra todos los prompts escritos por el usuario en `prompts/prompts-PJM.md`.
- Verifica la ortografía y gramática de los prompts antes de agregarlos al archivo.

## Formato del Archivo

- Agrupa los prompts por fecha en formato `## YYYY-MM-DD` en orden cronológico inverso (fechas más recientes primero).
- Dentro de cada fecha, añade los prompts del día en una lista numerada.

## Codificación y Lenguaje

- Los ficheros Markdown deben estar en español y en codificación UTF-8 para evitar perder caracteres especiales.

## Gestión de Commits

- Mantén fuera del commit los ficheros relacionados a speckit.
- Deberán estar en el .gitignore, pero ese .gitignore no se ha subido al repositorio.
- Es importante que cada colaborador se asegure de no incluirlos en los commits.

## Desarrollo Backend

- Antes de escribir cualquier código backend, lee y cumple todas las reglas definidas en `.specify/memory/constitution.md`.
- Estas reglas cubren DDD, Arquitectura Hexagonal, SOLID, DRY, CUPID, patrones de diseño y buenas prácticas para trabajar con IA.
