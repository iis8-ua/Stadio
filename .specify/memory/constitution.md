# Constitución de STADIO

## Principios fundamentales

### I. Simplicidad ante todo
Ante dos soluciones válidas, se elige siempre la más simple. No se añade complejidad anticipada (capas, abstracciones, configuración o dependencias «por si acaso»). Cualquier complejidad extra MUST justificarse contra un requisito real y vigente de la documentación o de la spec activa.

**Rationale**: el proyecto debe ser fácil de entender, mantener y defender. Añadir complejidad que aún no se necesita hace el producto más lento y frágil.

### II. Idioma y mercado: español de España y euro
Todo el producto visible para el usuario (textos, etiquetas, mensajes, avisos y documentos) MUST estar en español de España. La moneda es el euro (€). Los formatos de fecha, hora y número siguen la convención española.

**Rationale**: el público objetivo es un gimnasio español; cualquier otro idioma o moneda rompe la experiencia y la confianza.

### III. Cero alcance fantasma
Solo se implementa lo que está escrito y aprobado en la documentación v4, en `docs/api/openapi.yaml` y en la spec de SpecKit correspondiente. Toda idea nueva MUST proponerse y documentarse antes de construirse; nunca se añade funcionalidad «de paso».

**Rationale**: protege el alcance acordado, evita trabajo no pedido y mantiene la documentación como fuente de verdad.

### IV. Verificable por una persona no técnica
Cada criterio de éxito de una funcionalidad visible para el usuario MUST poder comprobarse usando la aplicación, sin leer código. Si una persona no técnica no puede verificarlo desde la interfaz web o móvil, el criterio no es válido.

En las specs de fundación técnica o infraestructura sin comportamiento funcional visible para el usuario, los criterios de éxito MUST poder comprobarse mediante la aplicación en ejecución (por ejemplo, la pantalla inicial disponible), los comandos documentados y la salida de la integración continua, sin leer código. Esta excepción no se aplica a las funcionalidades de producto de las specs 001 a 020.

**Rationale**: si no se puede demostrar en la aplicación, no se puede afirmar que funciona. En una base técnica sin funcionalidades de producto, los comandos reproducibles, las comprobaciones en ejecución y la CI son la forma equivalente de demostración sin leer código.

### V. Datos del usuario con respeto
Se piden solo los datos imprescindibles para cada funcionalidad. No se recogen ni guardan datos personales innecesarios. Está prohibido introducir claves, contraseñas, tokens, secretos de Stripe, SMTP, push o cualquier credencial en el código o en el repositorio. Los datos de salud y medidas corporales requieren protección especial conforme al RGPD.

**Rationale**: respeta a las personas usuarias, reduce riesgos de seguridad y cumple las obligaciones legales del proyecto.

### VI. Conventional Commits obligatorios
Todo commit MUST seguir la especificación Conventional Commits sin alcance entre paréntesis (`tipo: descripción`), con tipos como `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `style` o `perf`. La descripción se escribe en español de España, en imperativo y en minúscula. Los cambios incompatibles MUST marcarse con `!` o con el pie `BREAKING CHANGE:`. Los commits que no cumplan este formato MUST corregirse antes de fusionar.

**Rationale**: un historial uniforme y legible facilita la revisión, el seguimiento de cambios y la generación automática de versiones.

### VII. API-first y backend como autoridad
La API REST MUST definirse en `docs/api/openapi.yaml` con enfoque **spec-first**. Las aplicaciones web y móvil consumen el mismo contrato. Las reglas de negocio, permisos, validaciones y cálculos críticos se ejecutan en Laravel; el frontend no es la autoridad. Los datos de dominio no se almacenan en `localStorage`.

**Rationale**: garantiza un contrato único, evita lógica duplicada y permite que web y app móvil mantengan el mismo comportamiento.

### VIII. Código sin comentarios generados por el agente
Los comentarios explicativos escritos por el usuario son válidos y MUST conservarse intactos; el agente no debe eliminarlos ni reescribirlos al modificar el código. La prohibición de añadir comentarios aplica únicamente a los comentarios generados por el agente: este MUST NOT añadir comentarios en el código, la configuración, los scripts, las migraciones ni los estilos. El código MUST ser legible por sí mismo mediante nombres claros y una estructura sencilla. Solo se conservan las líneas funcionales obligatorias del lenguaje o la herramienta (por ejemplo, el shebang de un script ejecutable o anotaciones del compilador), nunca comentarios explicativos generados por el agente. La documentación vive en `docs/`, los README y las specs.

**Rationale**: mantiene el código limpio, evita comentarios obsoletos generados por el agente y obliga a que la intención se exprese con nombres y estructura claros, sin borrar las anotaciones que el usuario haya decidido mantener; la documentación se mantiene en su lugar correspondiente.

### IX. Paridad con mockup/v4 y frontend conectado al backend
El frontend web final MUST reproducir fielmente `mockup/v4`: mismas rutas, layouts, componentes, estilos, textos, estados e interacciones, no solo una inspiración visual. Cada pantalla MUST alimentarse con datos y acciones reales del backend mediante el contrato OpenAPI; los datos mock de `mockup/v4/src/data`, los almacenes locales de dominio y los accesos rápidos de demostración MUST NOT utilizarse en la implementación final. El almacenamiento local del navegador queda reservado a preferencias visuales permitidas. Si una pantalla del mockup necesita un dato o endpoint que no existe, MUST actualizarse primero `docs/api/openapi.yaml` y validarse antes de implementar.

**Rationale**: garantiza que el producto entregado sea exactamente la aplicación acordada en el mockup, sin rediseños ni funcionalidad simulada, manteniendo el backend como única autoridad de datos y reglas.

## Tecnología obligatoria

La versión actual se construye sobre este stack, sin sustituirlo por alternativas ni añadir frameworks adicionales sin una enmienda previa:

- **Backend**: Laravel + PHP + MySQL 8, con API REST y OpenAPI 3.1.
- **Autenticación**: Laravel Sanctum híbrido: cookie de sesión HttpOnly + CSRF para la SPA web y Bearer tokens para la app móvil nativa; 2FA para administración.
- **Frontend web**: React 19 + TypeScript + Vite + Tailwind CSS + React Router + Recharts + Lucide Icons.
- **App móvil nativa**: React Native + Expo + TypeScript para iOS y Android, con experiencia completa por rol.
- **Pagos**: Stripe en modo de pruebas para bonos, sesiones individuales, reservas de pista e instalaciones con precio, y check-up. No se almacenan datos de tarjeta.
- **Notificaciones**: in-app, correo electrónico y push; en desarrollo se permite Mailpit/SMTP local y push simulado, y en producción proveedores reales.
- **Biblioteca de ejercicios**: catálogo local incluido en la aplicación, sin dependencia de una API externa en ejecución.
- **Calidad**: PHPUnit/Pest en backend, Vitest en frontend web y pruebas de contrato/validación OpenAPI.

**Rationale**: fija una base técnica común, coherente con la documentación v4 y con el alcance real de STADIO.

## Contenedores (Docker)

La aplicación web y el backend MUST estar preparados para ejecutarse con contenedores Docker. Debe incluir los `Dockerfile` y la configuración de orquestación (`docker-compose`) necesarios para levantar de forma reproducible:

- Backend PHP-FPM.
- Nginx.
- MySQL 8.
- Worker de colas.
- Scheduler.
- Frontend web.

La app móvil se desarrolla y compila con Expo/EAS y no requiere contenedor Docker para su ejecución en dispositivo. El comando de arranque documentado MUST funcionar igual en cualquier máquina.

**Rationale**: un entorno reproducible reduce diferencias entre máquinas, agiliza el arranque y acerca desarrollo y despliegue.

## Calidad y pruebas

Toda funcionalidad MUST incluir sus propias pruebas automatizadas antes de considerarse terminada: sin pruebas, la funcionalidad no está completa. Las pruebas se escriben junto al desarrollo de la funcionalidad, no después.

- Backend: tests unitarios de reglas de negocio y tests de endpoints/API.
- Frontend web: tests de componentes, filtros y lógica con Vitest.
- App móvil: tests de lógica y componentes cuando aplique.
- Contrato: validación de `docs/api/openapi.yaml` en CI y pruebas de contrato.
- Flujos críticos: autenticación, permisos, reservas, cancelación/reubicación, pagos Stripe, torneos y registro de entrenamientos.

**Rationale**: las pruebas reducen regresiones y permiten verificar los criterios de aceptación de cada spec.

## Documentación y SpecKit

- `docs/` es la documentación funcional y técnica consolidada de la versión 4.
- `docs/api/openapi.yaml` es la fuente de verdad del contrato de API.
- Las specs de SpecKit viven en `specs/` y deben respetar `docs/`, la constitución y el contrato OpenAPI.
- Todo cambio de alcance o de contrato MUST reflejarse primero en `docs/` o en `docs/api/openapi.yaml` y después en la spec/código.
- Debe existir documentación de puesta en marcha, entorno reproducible y comandos de arranque.
- No se permite configuración exclusiva de una máquina ni secretos en el repositorio.

**Rationale**: mantiene trazabilidad entre producto, contrato, especificación e implementación, y permite reproducir el proyecto desde cero.

## Flujo de trabajo (Git Flow adaptado a desarrollo individual)

El proyecto es de desarrollo individual. Se mantiene un Git Flow simplificado:

- Ramas: `main` (producción), `develop` (integración), `feature/*`, `release/*` y `hotfix/*`.
- Cada feature parte de `develop` y vuelve a `develop`.
- No se trabaja directamente sobre `main`; los cambios llegan desde `release/*` o `hotfix/*`.
- Los Pull Requests son opcionales si no hay revisión externa; cuando se usen, el autor revisará la checklist de la spec antes de fusionar.
- Todos los commits MUST ser Conventional Commits antes de integrar.
- Los cambios de una feature se agrupan en commits atómicos y trazables.

### Implementación de specs: parada por historia de usuario

Al implementar una spec con `/speckit.implement`, el agente MUST completar todas las tareas de una misma historia de usuario —o de un checkpoint de base o cierre (Setup + Foundational, Polish)— y detenerse al terminar ese bloque: no encadena historias ni checkpoints sin intervención ni crea commits por su cuenta. En cada parada MUST ejecutar las pruebas y validaciones del bloque, resumir lo hecho y esperar a que el usuario lo revise y realice el commit correspondiente antes de continuar con la siguiente historia o checkpoint. Ninguna historia o checkpoint se da por completada hasta que el usuario lo ha revisado y commiteado.

**Rationale**: agrupa en cada revisión un incremento funcional coherente y suficientemente significativo, mantiene commits atómicos y trazables por historia o checkpoint y da control real sobre el avance sin revisiones excesivamente pequeñas.

## Gobernanza

Esta constitución prevalece sobre cualquier otra práctica del proyecto. Quien revise un cambio MUST comprobar el cumplimiento de estos principios.

Las enmiendas se proponen mediante un cambio documentado, quedan registradas en este documento con actualización de versión y fecha, y deben ser aprobadas por el responsable del proyecto antes de aplicarse.

Versionado: MAYOR si se elimina o redefine un principio; MENOR si se añade un principio o se amplía de forma material; PARCHE para aclaraciones o correcciones de redacción.

**Version**: 1.6.1 | **Ratified**: 2026-12-27 | **Last Amended**: 2026-12-28
