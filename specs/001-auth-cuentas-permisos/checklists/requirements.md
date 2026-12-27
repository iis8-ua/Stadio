# Specification Quality Checklist: Autenticación, cuentas y permisos (STADIO)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-27
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- Items marked incomplete require spec updates before `/speckit.clarify` or `/speckit.plan`
- Excepción justificada de contenido técnico: la constitución fija el stack y la autenticación híbrida Sanctum (cookie de sesión + CSRF para la web y Bearer tokens para móvil/API), y el contrato `docs/api/openapi.yaml` es la fuente de verdad. Estas referencias se recogen como restricciones obligatorias del alcance, no como decisiones libres de implementación; las historias, requisitos y criterios de éxito describen comportamientos y resultados verificables.
- Los criterios de éxito se pueden comprobar sin leer código mediante la aplicación web, las acciones de cada rol y los resultados observables de seguridad y permisos.
- No quedan marcadores [NEEDS CLARIFICATION]: las decisiones no especificadas se resolvieron con valores por defecto razonables documentados en Assumptions, incluido el tiempo de inactividad de 30 minutos, la política de contraseñas y el encaje del desafío 2FA con el contrato.
- El alcance de la app móvil completa queda excluido y asignado a la spec 020; el backend mantiene el acceso Bearer necesario para esa spec.
- Restricción transversal de paridad registrada: el frontend web debe reproducir fielmente `mockup/v4` (rutas, layouts, componentes, estilos, textos, estados e interacciones) conectado al backend real, sin datos mock, almacenes locales de dominio ni accesos demo.
- Alcance de alta de cuentas concretado: la spec 001 implementa el servicio de cuentas de acceso, correo, activación y reenvío; los endpoints y pantallas de ficha completa de cliente/empleado quedan en las specs 003 y 004, que consumen ese servicio.
- Flujo 2FA concretado: se ampliará primero `docs/api/openapi.yaml` con un login en dos pasos (desafío temporal + operación de verificación del código) y se validará con Redocly antes de implementar.
- Criterios de éxito SC-012 a SC-014 reformulados para ser observables desde la interfaz web; las verificaciones técnicas de backend/API/pruebas quedan como puertas de calidad en `plan.md`, `contracts/` y `quickstart.md`.
- Campos exactos de perfil ampliados en `spec.md`, `data-model.md`, `contracts/` y tareas T002/T005/T048; auditoría y rate limiting reforzados en las tareas correspondientes.
