# Feature Specification: Gestión de Candidatos

**Feature Branch**: `001-gestion-candidatos`
**Created**: 2026-05-18
**Status**: Draft
**Origen**: Ingeniería inversa del código fuente existente

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar un nuevo candidato (Priority: P1)

Un reclutador introduce los datos personales de un candidato (nombre, apellidos, email, teléfono, dirección), su historial educativo, experiencia laboral y adjunta su CV para añadirlo al sistema.

**Why this priority**: Es la operación central del sistema; sin candidatos registrados no existe ningún otro flujo.

**Independent Test**: Se puede probar enviando los datos de un candidato completo y verificando que el sistema devuelve el candidato creado con su identificador único.

**Acceptance Scenarios**:

1. **Given** un reclutador con datos válidos de un candidato, **When** envía la solicitud de alta, **Then** el sistema crea el candidato y devuelve sus datos junto con un identificador único.
2. **Given** un candidato con email ya registrado, **When** se intenta registrar de nuevo, **Then** el sistema rechaza la operación con un mensaje de error indicando que el email ya existe.
3. **Given** datos de candidato con formato inválido (email malformado, nombre demasiado corto, teléfono incorrecto), **When** se envía la solicitud, **Then** el sistema devuelve un error de validación descriptivo.
4. **Given** un candidato con datos de educación, **When** se registra, **Then** el historial educativo queda vinculado al candidato.
5. **Given** un candidato con experiencia laboral, **When** se registra, **Then** las experiencias quedan vinculadas al candidato.
6. **Given** un candidato con un fichero de CV, **When** se registra, **Then** la referencia al CV queda vinculada al candidato.

---

### User Story 2 - Consultar candidato por identificador (Priority: P2)

Un reclutador o sistema externo necesita recuperar todos los datos de un candidato conociendo su identificador único.

**Why this priority**: Necesario para visualizar perfiles y continuar flujos de selección.

**Independent Test**: Se puede probar consultando un candidato existente y verificando que se devuelven todos sus datos (datos personales, educación, experiencia y CV).

**Acceptance Scenarios**:

1. **Given** un candidato existente con su identificador, **When** se solicita su perfil, **Then** el sistema devuelve todos sus datos personales, educación, experiencia laboral y CV.
2. **Given** un identificador que no corresponde a ningún candidato, **When** se consulta, **Then** el sistema responde con un error indicando que el candidato no fue encontrado.
3. **Given** un identificador con formato no numérico, **When** se consulta, **Then** el sistema devuelve un error de formato de identificador inválido.

---

### Edge Cases

- ¿Qué ocurre si el candidato se registra sin educación ni experiencia laboral?
- ¿Qué ocurre si se envía un CV vacío o con campos nulos?
- ¿Cómo se gestiona un nombre con caracteres especiales válidos (acentos, ñ)?
- ¿Qué ocurre si la fecha de fin de educación es anterior a la de inicio?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir registrar un candidato con nombre, apellidos, email, teléfono y dirección.
- **FR-002**: El sistema DEBE validar que el email tenga formato válido y sea único en el sistema.
- **FR-003**: El sistema DEBE validar que el nombre y apellidos contengan solo letras (incluidos caracteres especiales del español) y tengan entre 2 y 100 caracteres.
- **FR-004**: El sistema DEBE validar que el teléfono, si se proporciona, comience por 6, 7 o 9 y tenga 9 dígitos.
- **FR-005**: El sistema DEBE permitir asociar uno o varios registros de educación al candidato, con institución, título, fecha de inicio y fecha de fin opcional.
- **FR-006**: El sistema DEBE permitir asociar una o varias experiencias laborales al candidato, con empresa, puesto, descripción opcional, fecha de inicio y fecha de fin opcional.
- **FR-007**: El sistema DEBE permitir asociar un fichero de CV al candidato, almacenando la ruta del fichero y su tipo.
- **FR-008**: El sistema DEBE devolver el candidato creado con su identificador al completar el registro.
- **FR-009**: El sistema DEBE permitir recuperar un candidato completo (con educación, experiencia y CV) a partir de su identificador.
- **FR-010**: El sistema DEBE rechazar identificadores con formato no numérico devolviendo un error descriptivo.

### Key Entities

- **Candidato**: Persona que opta a un puesto. Atributos: id, nombre, apellidos, email (único), teléfono, dirección.
- **Educación**: Historial formativo del candidato. Atributos: institución, título, fecha inicio, fecha fin. Pertenece a un Candidato.
- **Experiencia Laboral**: Historial profesional del candidato. Atributos: empresa, puesto, descripción, fecha inicio, fecha fin. Pertenece a un Candidato.
- **CV (Resume)**: Documento adjunto del candidato. Atributos: ruta del fichero, tipo de fichero, fecha de subida. Pertenece a un Candidato.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El registro de un candidato completo (datos personales + educación + experiencia + CV) se completa en menos de 3 segundos bajo carga normal.
- **SC-002**: El 100% de los intentos de registro con email duplicado son rechazados correctamente.
- **SC-003**: El 100% de los datos inválidos (email, nombre, teléfono, fechas) son detectados y rechazados con mensajes descriptivos.
- **SC-004**: La consulta de un candidato por identificador devuelve todos sus datos asociados en menos de 1 segundo.

## Assumptions

- El sistema actual solo expone los endpoints POST /candidates y GET /candidates/:id. No existe aún listado, búsqueda, actualización ni eliminación de candidatos.
- La validación de teléfono asume numeración española (inicio 6, 7 o 9 con 9 dígitos).
- La subida física del fichero de CV se gestiona en un paso previo; este módulo solo almacena la referencia (ruta y tipo).
- No existe autenticación ni autorización implementada en el estado actual del código.

## Constraints

- El email del candidato debe ser único en todo el sistema.
- El nombre y apellidos tienen un máximo de 100 caracteres.
- La dirección tiene un máximo de 100 caracteres.
- La descripción de experiencia laboral tiene un máximo de 200 caracteres.
