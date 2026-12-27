# Feature Specification: Fundación técnica del proyecto (STADIO)

**Feature Branch**: `000-project-foundation`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Genera la spec 000-project-foundation para STADIO.

Crea el esqueleto técnico del proyecto según docs/arquitectura.md, docs/diseno.md,
docs/tecnologias.md, docs/api/openapi.yaml y la constitución.
Debe crear backend/ (Laravel + MySQL + Docker + Sanctum base), frontend/ (React +
TypeScript + Vite + Tailwind usando mockup/v4 como base visual), mobile/ (Expo +
TypeScript base), docker-compose.yml, scripts de calidad y CI inicial.
No implementes todavía módulos funcionales."

## Clarifications

### Session 2026-12-27

- Q: ¿Cómo debe ejecutarse el servicio de frontend web dentro de Docker Compose en el entorno local de desarrollo? (FR-018) → A: El servicio de frontend en Docker Compose ejecuta Vite en modo desarrollo con recarga en caliente; el mismo proyecto incluye un build de producción multi-etapa servido por Nginx, verificado en CI.
- Q: ¿Qué alcance debe tener la base visual y de componentes reutilizables del frontend en esta spec de fundación? (FR-015) → B: Tokens de diseño, pantalla inicial, shell responsive con selector de tema y primitivas base `Button`, `Card`, `Input`, `Badge` y estados de carga/vacío/error.
- Q: ¿Dónde debe exponerse la comprobación de salud del backend y debe formar parte del contrato OpenAPI? (FR-010) → A: La salud se expone en la ruta técnica `/up` de Laravel, fuera de `/api` y fuera de OpenAPI; el contrato no se modifica.
- Q: ¿Qué herramienta debe usarse para validar `docs/api/openapi.yaml` en local y en integración continua? (FR-021) → A: Redocly CLI con su conjunto de reglas recomendado para OpenAPI 3.1.
- Q: ¿Qué debe hacer el arranque de Docker Compose respecto a la preparación inicial de la base de datos y los datos de prueba? (FR-003) → A: El arranque ejecuta automáticamente migraciones de forma segura e idempotente; el seeder base no crea usuarios de acceso ni datos de dominio.
- Q: ¿Qué nivel de fidelidad debe tener el frontend final respecto a `mockup/v4`? → A: El frontend web final MUST reproducir fielmente `mockup/v4` (rutas, layouts, componentes, estilos, textos, estados e interacciones) conectado al backend real; no se usan datos mock, almacenes locales de dominio ni accesos demo del mockup en la implementación final.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Arranque reproducible del entorno completo (Priority: P1)

El autor del proyecto (o una persona evaluadora) parte de una copia limpia del repositorio, con Docker instalado y sin secretos externos configurados, sigue las instrucciones del README y obtiene en marcha la base completa de STADIO: API, base de datos, servidor web, procesador de colas, planificador y aplicación web. Puede comprobar la salud técnica y ver la pantalla inicial de STADIO en el navegador.

**Why this priority**: sin un entorno reproducible que arranque de cero no se puede construir, probar ni demostrar ninguna spec posterior. Es la base imprescindible de todo el proyecto (RNF-22 y RNF-32).

**Independent Test**: En una máquina limpia con Docker, seguir el README y ejecutar el comando de arranque documentado. Verificar que todos los servicios quedan disponibles y que la pantalla inicial de STADIO carga en el navegador en el puerto documentado.

**Acceptance Scenarios**:

1. **Given** una copia limpia del repositorio en una máquina con Docker instalado y sin variables de entorno ni secretos configurados, **When** se siguen las instrucciones del README y se ejecuta el comando de arranque documentado, **Then** todos los servicios necesarios arrancan sin configuración manual adicional y quedan en estado saludable.
2. **Given** el entorno arrancado, **When** se abre la dirección web documentada, **Then** se muestra la pantalla inicial de STADIO en español, sin errores críticos en consola y con el identificador visual de la marca.
3. **Given** el entorno arrancado, **When** se solicita la comprobación de salud de la API en `/up` y la cookie CSRF base definida en el contrato, **Then** se obtienen respuestas correctas conformes a la base técnica de Sanctum.
4. **Given** el entorno arrancado con datos guardados, **When** se detiene y se vuelve a arrancar con el mismo comando, **Then** los servicios vuelven a estar saludables y los datos persistidos en la base de datos se conservan.
5. **Given** un servicio del entorno que falla durante la ejecución, **When** se reinicia el entorno o el contenedor, **Then** el servicio se recupera automáticamente y vuelve a estar operativo sin pasos manuales.

---

### User Story 2 - Base web coherente con el diseño de referencia (Priority: P2)

El autor del proyecto dispone de un proyecto web inicializado con la base visual de `mockup/v4` (identidad, colores, tipografía, modo claro/oscuro, foco visible y comportamiento responsive) y con la infraestructura mínima para consumir la API mediante un cliente centralizado y tipos derivados del contrato OpenAPI. No existe todavía ninguna pantalla ni lógica de negocio.

**Why this priority**: permite que las specs funcionales de frontend se construyan sobre una base visual y técnica común, evitando retrabajo y duplicidad (RNF-13, RNF-14, RNF-15, RNF-27 a RNF-31).

**Independent Test**: Levantar el frontend con el comando documentado, alternar el modo claro/oscuro, redimensionar la ventana entre 390×844 y 1440 px comprobando que la pantalla inicial es usable y legible, y ejecutar los comandos de lint, tipos, pruebas y build. Regenerar los tipos desde el contrato y comprobar que el proyecto los usa.

**Acceptance Scenarios**:

1. **Given** el frontend arrancado, **When** se recorre la pantalla inicial en modo claro y oscuro y en anchos de 390 px y 1440 px, **Then** se percibe la identidad visual de STADIO tomada de `mockup/v4`, el texto está en español, no hay desbordamiento horizontal y el foco de teclado es visible.
2. **Given** el contrato `docs/api/openapi.yaml`, **When** se ejecuta el script de generación de tipos, **Then** se regeneran los tipos TypeScript del frontend sin edición manual y el proyecto compila con ellos.
3. **Given** una respuesta de error de la API (401, 419, 422 o 403), **When** el cliente API centralizado la recibe, **Then** aplica el comportamiento base acordado: reintento único tras refrescar la cookie CSRF ante 419, notificación de sesión no autenticada ante 401 y errores normalizados para 403 y 422, sin guardar datos de negocio ni tokens en el almacenamiento del navegador.
4. **Given** el frontend en ejecución, **When** se revisan sus rutas y pantallas, **Then** solo existe la base técnica y la pantalla inicial de la fundación, sin módulos funcionales ni enlaces a funcionalidades no implementadas.

---

### User Story 3 - Esqueleto móvil listo para crecer (Priority: P3)

El autor del proyecto dispone de un esqueleto de aplicación móvil nativa en Expo con TypeScript estricto, que arranca en un dispositivo o simulador y muestra una pantalla inicial en español con la identidad de STADIO, sin flujos ni módulos funcionales.

**Why this priority**: deja preparado el punto de partida de la app móvil que se completará en la spec 020, sin adelantar alcance (RNF-34).

**Independent Test**: Instalar dependencias con el comando documentado, ejecutar las comprobaciones estáticas y arrancar Expo; comprobar que la pantalla inicial se muestra en el dispositivo/simulador o mediante el código QR de Expo sin errores.

**Acceptance Scenarios**:

1. **Given** el proyecto móvil instalado, **When** se arranca con Expo, **Then** se muestra la pantalla inicial de STADIO en español con la identidad visual de la marca y sin pantallas de negocio.
2. **Given** el código móvil, **When** se ejecutan las comprobaciones de tipos y lint, **Then** finalizan correctamente con TypeScript estricto.
3. **Given** la configuración móvil, **When** se revisa el proyecto, **Then** la dirección base de la API es configurable por entorno y no contiene secretos ni lógica de autenticación, tokens o negocio.

---

### User Story 4 - Calidad y contrato automatizados (Priority: P4)

El autor del proyecto puede ejecutar localmente, con comandos documentados, las comprobaciones de lint, tipos, pruebas, build, validación del contrato OpenAPI y sincronización de tipos; y cada integración en el repositorio ejecuta automáticamente esas comprobaciones en integración continua.

**Why this priority**: la constitución exige pruebas y validación del contrato en CI desde el inicio; detectar fallos pronto evita arrastrar deuda técnica y contrato desactualizado (RNF-11 y RNF-23).

**Independent Test**: Ejecutar el comando local de calidad sobre una copia limpia y comprobar que termina con éxito. Introducir una violación deliberada (por ejemplo, un error de lint o un YAML inválido) y comprobar que el comando y la CI fallan con un mensaje claro. Restaurar el estado correcto.

**Acceptance Scenarios**:

1. **Given** una copia limpia del repositorio, **When** se ejecuta el comando documentado de calidad, **Then** se ejecutan lint, tipos, pruebas, build y validación OpenAPI, y el resultado global es correcto.
2. **Given** un cambio publicado en el repositorio o una propuesta de cambio, **When** se activa la integración continua, **Then** se ejecutan las comprobaciones de backend, frontend, móvil y contrato, y cualquier fallo marca la ejecución como fallida.
3. **Given** el contrato `docs/api/openapi.yaml` inválido o unos tipos generados desactualizados, **When** se ejecuta la validación, **Then** el proceso falla con un mensaje que identifica el problema.
4. **Given** cada componente (backend, frontend, móvil), **When** se revisan sus scripts, **Then** existen comandos ejecutables para instalar, desarrollar, lint, comprobación de tipos y build cuando aplique, y pruebas base en backend y frontend.

---

### Edge Cases

- **Sin configuración previa**: una copia limpia sin archivo de entorno debe poder arrancar en desarrollo con valores por defecto no sensibles; si falta una variable obligatoria, el arranque falla con un mensaje claro y no con una configuración insegura silenciosa.
- **Base de datos aún no disponible**: al arrancar en frío, los servicios que dependen de la base de datos esperan o reintentan hasta que está lista, sin exigir pasos manuales ni quedar en estado degradado permanente.
- **Reinicio con datos**: detener y volver a arrancar el entorno no debe borrar los datos de la base de datos.
- **Conflicto de puertos o Docker no disponible**: el README indica cómo detectarlo y resolverlo; el comando de arranque muestra un error comprensible.
- **Contrato inválido o generación fallida**: los scripts devuelven código de error distinto de cero y no dejan el frontend con tipos parciales o corruptos.
- **Dependencias no instaladas**: los comandos documentados indican o realizan la instalación previa necesaria; no se depende de archivos locales de una máquina concreta.
- **Entorno sin secretos externos**: el arranque local no requiere credenciales reales de correo, push ni Stripe; las variables correspondientes existen en el ejemplo de entorno con valores vacíos o de prueba no sensibles.
- **Intento de incluir alcance funcional**: cualquier ruta, tabla, pantalla o servicio de negocio añadido queda fuera de esta spec y debe rechazarse o posponerse.
- **Preferencias visuales**: el almacenamiento local del navegador solo puede contener preferencias visuales permitidas; ningún dato de dominio ni token.

## Requirements *(mandatory)*

### Restricciones técnicas obligatorias

Estas tecnologías y convenciones están fijadas por la constitución y la documentación v4; no son decisiones libres de esta spec y no pueden sustituirse por alternativas:

- **Backend**: Laravel 13 con PHP 8.3, MySQL 8.0, API REST, OpenAPI 3.1 y Laravel Sanctum híbrido (cookie de sesión + CSRF para la SPA y Bearer tokens para móvil).
- **Frontend web**: React 19 + TypeScript + Vite + Tailwind CSS + React Router + Recharts + Lucide Icons + tipografía Inter.
- **App móvil**: React Native + Expo + TypeScript.
- **Contrato**: `docs/api/openapi.yaml` como fuente de verdad, validación con Redocly CLI y generación de tipos con `openapi-typescript`.
- **Infraestructura**: Docker + Docker Compose y GitHub Actions.
- **Calidad**: PHPUnit/Pest en backend, Vitest en frontend y validación de contrato en CI.
- **Diseño**: `mockup/v4` como referencia visual y funcional obligatoria del frontend web; español de España y euro como idioma y moneda del producto.
- **Alcance**: solo esqueleto técnico; no se implementan módulos funcionales de las specs 001 a 020.

### Functional Requirements

**Estructura y contenedores**

- **FR-001**: El repositorio MUST contener en su raíz las carpetas `backend/`, `frontend/` y `mobile/`, el archivo `docker-compose.yml`, una carpeta de scripts de calidad, la configuración inicial de integración continua, un README de arranque y archivos de ejemplo de variables de entorno.
- **FR-002**: Docker Compose MUST levantar de forma reproducible los servicios de backend PHP-FPM, Nginx, MySQL 8, worker de colas, scheduler y frontend web, con imágenes y versiones fijadas y volúmenes persistentes para la base de datos.
- **FR-003**: Un único comando documentado MUST arrancar el entorno completo desde una copia limpia en cualquier sistema operativo con Docker instalado, sin pasos manuales de base de datos ni secretos externos, ejecutando automáticamente las migraciones de forma segura e idempotente.
- **FR-004**: Los servicios de Docker Compose MUST disponer de comprobaciones de salud y dependencias de arranque adecuadas, y los contenedores MUST reiniciarse automáticamente ante fallos.
- **FR-005**: El backend MUST incluir configuración base de Nginx para `/api`, `/sanctum` y `/up` con cabeceras de seguridad (CSP compatible con desarrollo y HMR, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` y HSTS en producción); el build de producción del frontend MUST servirse con Nginx con soporte de SPA, proxy hacia el backend y las mismas cabeceras de seguridad.
- **FR-006**: Las versiones de lenguaje, dependencias e imágenes Docker MUST estar fijadas en los archivos de dependencias y de configuración del repositorio.

**Backend**

- **FR-007**: El backend MUST ser una aplicación Laravel 13 / PHP 8.3 configurada como API REST, con migraciones versionadas, seeders base y configuración de colas y scheduler operativa, sin tablas ni lógica de dominio funcional.
- **FR-008**: El backend MUST tener configurada la base híbrida de Sanctum: cookie de sesión `HttpOnly` con `SameSite=Lax` y `Secure` en producción, dominios estatales configurables por entorno, CORS con credenciales y endpoint de cookie CSRF conforme al contrato.
- **FR-009**: La configuración de la aplicación MUST residir en variables de entorno documentadas en un archivo de ejemplo, con valores de desarrollo seguros y sin credenciales reales; los secretos de correo, push y Stripe solo podrán existir en el backend y nunca en el repositorio.
- **FR-010**: El backend MUST exponer únicamente las rutas técnicas de la fundación (salud en `/up`, fuera de `/api` y fuera del contrato OpenAPI, y cookie CSRF de Sanctum conforme al contrato) y las rutas internas del framework; no debe existir ningún endpoint de negocio ni modificarse `docs/api/openapi.yaml` en esta spec.
- **FR-011**: Los errores de la API MUST devolverse en JSON con una estructura base coherente con el contrato OpenAPI y con los códigos de estado previstos (401, 403, 404, 409, 422 y 500).
- **FR-012**: Los logs del backend y de los contenedores MUST ser consultables mediante los comandos documentados y no deben exponer secretos.

**Frontend web**

- **FR-013**: El frontend MUST ser una SPA en React 19 con TypeScript estricto, Vite, Tailwind CSS, React Router, Recharts, Lucide Icons y tipografía Inter, con scripts de desarrollo, lint, tipos, pruebas y build.
- **FR-014**: El frontend MUST incorporar los tokens visuales y criterios base de `mockup/v4` (paleta de marca, tipografía, modos claro y oscuro coherentes, foco visible, respeto a movimiento reducido y diseño responsive de 390 a 1440 px) y una pantalla inicial en español con la identidad de STADIO.
- **FR-015**: El frontend MUST incluir un shell responsive con selector de tema y las primitivas base `Button`, `Card`, `Input`, `Badge` y estados de carga, vacío y error derivados de `mockup/v4`, con una estructura de aplicación preparada para crecer, sin implementar pantallas ni flujos de módulos funcionales.
- **FR-016**: El frontend MUST disponer de una capa cliente API centralizada con dirección base configurable por entorno, envío de credenciales, obtención de cookie CSRF y envío de la cabecera CSRF en escrituras, tratamiento normalizado de errores 401, 403, 419 y 422, y reintento único tras refrescar CSRF ante un 419.
- **FR-017**: El frontend MUST consumir tipos TypeScript generados desde `docs/api/openapi.yaml` mediante un script reproducible; no se almacenarán tokens ni datos de dominio en `localStorage` (solo preferencias visuales permitidas).
- **FR-018**: El servicio de frontend en Docker Compose MUST ejecutar Vite en modo desarrollo con recarga en caliente y estar accesible desde el puerto documentado; el mismo proyecto MUST incluir un build de producción multi-etapa servido por Nginx, verificado en la integración continua.

**App móvil**

- **FR-019**: El proyecto `mobile/` MUST ser un esqueleto React Native + Expo + TypeScript estricto con scripts de arranque, lint y comprobación de tipos, y una pantalla inicial en español con la identidad de STADIO.
- **FR-020**: El esqueleto móvil MUST tener la dirección base de la API configurable por entorno y MUST NOT incluir todavía autenticación, almacenamiento de tokens, notificaciones push, pagos ni módulos funcionales.

**Contrato y calidad**

- **FR-021**: MUST existir un script que valide `docs/api/openapi.yaml` con Redocly CLI y su conjunto de reglas recomendado para OpenAPI 3.1, y falle con código distinto de cero ante errores de contrato.
- **FR-022**: MUST existir un script reproducible que genere los tipos TypeScript del frontend desde `docs/api/openapi.yaml` y una comprobación que detecte si los tipos versionados están desactualizados.
- **FR-023**: MUST existir un comando raíz documentado que ejecute en local lint, comprobación de tipos, pruebas, build y validación del contrato de todos los componentes, devolviendo error si falla cualquier comprobación.
- **FR-024**: Backend y frontend MUST incluir al menos una prueba base ejecutable con PHPUnit/Pest y Vitest respectivamente; el backend usará una base de datos de pruebas y las pruebas deben poder ejecutarse en local y en CI.
- **FR-025**: La integración continua con GitHub Actions MUST ejecutarse en cada push y propuesta de cambio y validar backend (lint y pruebas), frontend (lint, tipos, pruebas y build), móvil (tipos y lint), contrato OpenAPI (validación y sincronización de tipos) y validez de la configuración de Docker Compose y construcción de imágenes.
- **FR-026**: El README MUST documentar en español los requisitos previos, el comando de arranque único, direcciones y puertos, variables de entorno, comandos de calidad, estructura del proyecto, solución de problemas básicos y el alcance de la fundación.
- **FR-027**: El repositorio MUST excluir de control de versiones secretos, archivos de entorno reales, dependencias instaladas, artefactos de build, logs y datos locales.
- **FR-028**: La base de datos MUST iniciarse solo con las tablas técnicas mínimas del framework (usuarios base, sesiones, colas, caché y tokens de acceso), sin entidades de negocio, y sus migraciones y seeders base MUST poder ejecutarse de forma repetible; el seeder base MUST NOT crear usuarios de acceso ni datos de dominio.
- **FR-029**: La interfaz visible de la fundación MUST estar en español de España y respetar los criterios base de accesibilidad (contraste, foco visible, navegación por teclado y objetivos táctiles adecuados).
- **FR-030**: Las pruebas automatizadas y los scripts de calidad MUST cubrir la base técnica creada y servir de plantilla para las specs posteriores, sin incluir pruebas de módulos funcionales inexistentes.
- **FR-031**: La paridad con `mockup/v4` MUST ser un requisito transversal del frontend web: las specs posteriores portarán las rutas, layouts, componentes, estilos, textos, estados e interacciones del mockup y sustituirán los datos mock y almacenes locales de dominio por la API real; los accesos demo se eliminarán manteniendo el diseño. Si el mockup necesita un dato sin endpoint, se actualizará primero `docs/api/openapi.yaml`.

### Key Entities *(include if feature involves data)*

Esta spec no introduce entidades de dominio. El esquema inicial solo incluye las tablas técnicas mínimas necesarias para el funcionamiento base del framework (usuarios base y tokens de acceso, sesiones, colas y caché), sin relaciones ni datos de negocio de clientes, empleados, clases, reservas, pagos u otros módulos.

## Success Criteria *(mandatory)*

### Measurable Outcomes

Los criterios de infraestructura (SC-002, SC-003, SC-007, SC-008 y SC-009) se verifican mediante comandos documentados, la salida de la integración continua e inspección del repositorio conforme al principio IV de la constitución vigente.

- **SC-001**: Una persona con acceso a una máquina con Docker y el README puede obtener todos los servicios en estado saludable y ver la pantalla inicial de STADIO en su navegador en 10 minutos o menos, sin editar archivos ni introducir secretos.
- **SC-002**: El comando local de calidad termina con éxito sobre una copia limpia en 10 minutos o menos y muestra explícitamente el resultado de lint, tipos, pruebas, build y validación del contrato.
- **SC-003**: El 100 % de los pushes y propuestas de cambio ejecutan la integración continua con todos los bloques de comprobación y cualquier fallo en uno de ellos marca la ejecución como fallida.
- **SC-004**: La pantalla inicial web se muestra en español, sin desbordamiento horizontal entre 390×844 y 1440 px, con modo claro y oscuro legibles y foco de teclado visible, comprobable por una persona no técnica sin leer código.
- **SC-005**: La aplicación móvil de fundación arranca con el comando documentado y muestra su pantalla inicial sin errores en un dispositivo o simulador compatible con Expo; las comprobaciones de tipos y lint pasan.
- **SC-006**: Tras detener y volver a arrancar el entorno, todos los servicios vuelven a estar saludables en 2 minutos o menos y los datos previamente guardados en la base de datos permanecen.
- **SC-007**: El repositorio contiene 0 credenciales o secretos reales y 0 módulos funcionales de negocio (sin endpoints, tablas ni pantallas de dominio fuera de la base técnica); comprobable mediante revisión del repositorio y de la aplicación en ejecución.
- **SC-008**: Ante un contrato OpenAPI inválido o unos tipos generados desactualizados, la validación falla en el 100 % de los casos con un mensaje comprensible que identifica el archivo o la comprobación afectada.
- **SC-009**: Tras añadir o modificar una definición en el contrato y ejecutar el script de generación, los tipos del frontend se actualizan sin edición manual y el proyecto compila o informa de los errores derivados del nuevo contrato.

## Assumptions

- La fundación se limita al esqueleto técnico descrito en `docs/specs-plan.md` para la spec 000; los módulos funcionales, la autenticación completa y los flujos de negocio pertenecen a las specs 001 a 020.
- El stack, versiones y herramientas fijados por la constitución y `docs/tecnologias.md` son obligatorios y no se sustituyen por alternativas.
- `mockup/v4` es la referencia visual y funcional obligatoria del frontend web: se reutilizan su estructura, rutas, layouts, componentes, estilos, textos e interacciones y se conectan al backend real. La fundación aporta únicamente la base técnica y los tokens/primitivas iniciales; las specs posteriores incorporan el resto de componentes y pantallas del mockup sustituyendo los datos mock, almacenes locales de dominio y accesos demo por la API.
- El entorno local de desarrollo se ejecuta con Docker Compose y no requiere credenciales reales de correo, push ni Stripe; las integraciones externas se configurarán en specs posteriores.
- La app móvil se verifica en desarrollo con Expo; la generación de builds nativos con EAS, notificaciones push y la experiencia completa por rol quedan para la spec 020.
- La integración continua se implementa con GitHub Actions; la publicación en entornos de producción y el despliegue real quedan fuera del alcance de esta spec.
- La persistencia local en navegador solo se permite para preferencias visuales (por ejemplo, tema claro/oscuro); cualquier dato de dominio o token se obtendrá siempre mediante la API.
- El proyecto se desarrolla de forma individual y sigue el flujo de ramas y Conventional Commits descritos en la constitución.
- `docs/api/openapi.yaml` no se modifica en esta spec; si la validación detectara un problema de formato que impidiera validarlo, se reportará antes de tocarlo para no alterar el contrato funcional acordado.
