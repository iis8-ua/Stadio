---
description: "Task list for STADIO project foundation"
---

# Tasks: Fundación técnica del proyecto (STADIO)

**Input**: Design documents from `/specs/000-project-foundation/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: La spec exige pruebas base en backend y frontend (FR-024) y validación del contrato OpenAPI (FR-021/FR-022); las tareas de prueba se incluyen por requisito explícito.

**Organization**: Tareas agrupadas por historia de usuario para que cada una sea implementable y verificable de forma independiente. El proyecto es individual: cada tarea se completa, se resume y se espera a que el usuario la revise y cree el commit con Conventional Commits sin alcance antes de continuar, según la constitución.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo porque toca archivos distintos y no depende de tareas incompletas.
- **[Story]**: Historia de usuario a la que pertenece la tarea (`US1` a `US4`).
- Todas las descripciones incluyen rutas exactas de archivo.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Crear la estructura raíz y los proyectos iniciales de backend, frontend y móvil con dependencias fijadas.

- [X] T001 Crear la estructura raíz del monorepo (`backend/`, `frontend/`, `mobile/`, `docker/nginx/`, `docker/mysql/init/`, `scripts/`, `.github/workflows/`) y el `.gitignore` raíz que excluya `.env`, `vendor/`, `node_modules/`, `dist/`, logs, cachés y artefactos de build.
- [X] T002 [P] Inicializar el proyecto Laravel 13 / PHP 8.3 en `backend/` con versiones fijadas en `backend/composer.json` y `backend/composer.lock`, sin módulos de negocio.
- [X] T003 [P] Inicializar el proyecto React 19 + TypeScript + Vite 8 en `frontend/` con Tailwind CSS 4, React Router 7, Recharts, Lucide Icons, oxlint, Vitest 5, Testing Library, `openapi-typescript` y `@redocly/cli` fijados en `frontend/package.json` y `frontend/package-lock.json`.
- [X] T004 [P] Inicializar el proyecto Expo + TypeScript en `mobile/` con versiones fijadas en `mobile/package.json` y `mobile/package-lock.json`, usando npm y TypeScript estricto.
- [X] T005 [P] Crear los archivos de ejemplo de entorno `/.env.example`, `backend/.env.example`, `frontend/.env.example` y `mobile/.env.example` según `contracts/environment.md`, con secretos vacíos o marcadores no sensibles.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Base técnica común que debe existir antes de implementar las historias.

**⚠️ CRITICAL**: Ninguna historia de usuario puede completarse hasta terminar esta fase.

- [X] T006 Configurar la base API de Laravel en `backend/bootstrap/app.php`, `backend/config/` y `backend/routes/`: locale español, zona horaria `Europe/Madrid`, respuestas JSON de error conformes al esquema `Error` de `docs/api/openapi.yaml`, logging, Pint (`backend/pint.json`), PHPUnit (`backend/phpunit.xml` con base de pruebas MySQL `stadio_test`) y eliminación de rutas/pantallas web de ejemplo o pruebas que esperen una ruta web de negocio.
- [X] T007 Crear el esquema técnico y modelos base según `data-model.md`: migraciones de `users`, `sessions`, `cache`, `cache_locks`, `jobs` y `failed_jobs` en `backend/database/migrations/`, `backend/app/Models/User.php`, `backend/database/factories/UserFactory.php` y `backend/database/seeders/DatabaseSeeder.php` sin usuarios ni datos de dominio.
- [X] T008 Instalar y configurar Laravel Sanctum como base híbrida en `backend/`: paquete en `backend/composer.json`, migración `personal_access_tokens`, `backend/config/sanctum.php`, `backend/config/cors.php`, cookies `HttpOnly`/`SameSite=Lax`/`Secure` en producción, `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS` y CORS con credenciales, sin endpoints funcionales de autenticación.
- [X] T009 [P] Configurar el tooling base del frontend en `frontend/`: `frontend/tsconfig.json`, `frontend/tsconfig.app.json`, `frontend/tsconfig.node.json`, `frontend/vite.config.ts` (proxy configurable para `/api`, `/sanctum` y `/up`), `frontend/vitest.config.ts`, `frontend/.oxlintrc.json`, `frontend/index.html` en español, `frontend/src/test/setup.ts` y scripts `dev`, `build`, `lint`, `typecheck`, `test`, `api:lint` y `api:types` en `frontend/package.json`.
- [X] T010 [P] Configurar el tooling base del móvil en `mobile/`: `mobile/tsconfig.json` estricto, `mobile/.oxlintrc.json`, `mobile/app.json` con identidad STADIO, `mobile/src/config.ts` leyendo `EXPO_PUBLIC_API_BASE_URL` y scripts `start`, `lint` y `typecheck` en `mobile/package.json`.
- [X] T011 Configurar la generación reproducible de tipos OpenAPI en `frontend/package.json` y generar el archivo inicial versionado `frontend/src/api/schema.d.ts` desde `docs/api/openapi.yaml` con `openapi-typescript`, sin modificar el contrato.

**Checkpoint**: Base de backend, tooling de frontend/móvil, entorno de ejemplo y tipos OpenAPI listos; puede empezar US1.

---

## Phase 3: User Story 1 - Arranque reproducible del entorno completo (Priority: P1) 🎯 MVP

**Goal**: Levantar con un único comando el entorno completo de STADIO (API, MySQL, Nginx, worker, scheduler y frontend) desde una copia limpia, con salud técnica, CSRF base, migraciones automáticas, persistencia y recuperación.

**Independent Test**: En una copia limpia con Docker, ejecutar `./scripts/dev.sh`, comprobar `docker compose ps` saludable, `/up`, `/sanctum/csrf-cookie`, migraciones aplicadas, persistencia tras reinicio y recuperación de un servicio.

### Tests for User Story 1

- [X] T012 [P] [US1] Escribir las pruebas de backend para la salud en `/up` y la cookie CSRF en `/sanctum/csrf-cookie` en `backend/tests/Feature/HealthTest.php` y `backend/tests/Feature/CsrfCookieTest.php`, usando la base de pruebas MySQL configurada en `backend/phpunit.xml` y verificándolas con la infraestructura de contenedores.

### Implementation for User Story 1

- [X] T013 [P] [US1] Crear la imagen PHP-FPM de backend en `backend/Dockerfile` (PHP 8.3-FPM con tag exacto y digest, extensiones necesarias y Composer), `backend/docker/php.ini`, `backend/docker/entrypoint.sh` con migraciones idempotentes solo si `RUN_MIGRATIONS=true` y `backend/.dockerignore`.
- [X] T014 [P] [US1] Crear la imagen y configuración de Nginx en `docker/nginx/Dockerfile` (imagen con tag exacto y digest) y `docker/nginx/default.conf`: proxy de `/api`, `/sanctum` y `/up` hacia PHP-FPM, cabeceras `Content-Security-Policy` compatible con Vite HMR en desarrollo, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` y `Strict-Transport-Security` en producción.
- [X] T015 [P] [US1] Crear el Dockerfile multi-etapa del frontend en `frontend/Dockerfile` con target `dev` (Node 24 + Vite con tags exactos y digests) y target `production` (build + Nginx con tag exacto y digest), `frontend/nginx.conf` con fallback SPA, proxy de `/api`, `/sanctum` y `/up` hacia `BACKEND_UPSTREAM` (por defecto `http://nginx:80`) y cabeceras de seguridad, y `frontend/.dockerignore`.
- [X] T016 [P] [US1] Crear el script de inicialización de MySQL en `docker/mysql/init/01-create-test-database.sql` que cree la base de pruebas `stadio_test` además de la base principal configurada por entorno.
- [X] T017 [US1] Crear `docker-compose.yml` con los servicios `mysql` (MySQL 8.0 con tag exacto y digest), `backend`, `nginx`, `worker`, `scheduler` y `frontend`, healthchecks, dependencias de arranque saludables, volúmenes persistentes `mysql-data`, políticas `restart: unless-stopped`, `RUN_MIGRATIONS=true` solo en `backend` y `false` en `worker`/`scheduler`, y mapeo de variables desde `.env` según `contracts/runtime.md`.
- [X] T018 [US1] Crear `scripts/dev.sh` ejecutable: copiar `.env.example` a `.env` si no existe, generar `APP_KEY` y contraseñas locales aleatorias en `.env`, ejecutar `docker compose up --build -d`, esperar a servicios saludables y mostrar URLs de acceso; idempotente en ejecuciones posteriores.
- [X] T019 [US1] Crear `README.md` inicial en español con requisitos previos, comando único de arranque, URLs y puertos, variables de entorno, solución de problemas básicos y alcance de la fundación.
- [X] T020 [US1] Validar la Historia 1 con `specs/000-project-foundation/quickstart.md` (secciones 2 y 7): ejecutar `./scripts/dev.sh`, comprobar `/up`, `/sanctum/csrf-cookie`, `docker compose ps`, migraciones, reinicio con persistencia y recuperación de servicio; corregir los defectos en `docker-compose.yml`, `scripts/dev.sh`, `backend/Dockerfile` o `docker/nginx/default.conf` si aparecen.

**Checkpoint**: La Historia 1 queda operativa y verificable de forma independiente.

---

## Phase 4: User Story 2 - Base web coherente con el diseño de referencia (Priority: P2)

**Goal**: Tener una SPA React 19 con la base visual de `mockup/v4`, primitivas mínimas, shell responsive con tema claro/oscuro, cliente API centralizado con CSRF/errores y tipos OpenAPI, sin pantallas ni rutas de negocio.

**Independent Test**: Ejecutar `npm --prefix frontend run lint`, `typecheck`, `test` y `build`; levantar `http://localhost:5173` y comprobar pantalla inicial en español, modo claro/oscuro, responsive 390–1440 px, foco de teclado y cliente API con comportamiento CSRF/errores.

### Tests for User Story 2

- [X] T021 [P] [US2] Escribir las pruebas del cliente API en `frontend/src/api/client.test.ts` cubriendo `credentials: "include"`, cabecera `X-XSRF-TOKEN` en escrituras, reintento único tras refrescar CSRF ante 419, evento/aviso en 401 y normalización de 403/422 (deben fallar antes de implementar `client.ts`).
- [X] T022 [P] [US2] Escribir las pruebas de la pantalla inicial y tema en `frontend/src/pages/FoundationHomePage.test.tsx` cubriendo textos en español, alternancia claro/oscuro y persistencia exclusiva de la preferencia visual `stadio.theme` (deben fallar antes de implementar la pantalla y el hook de tema).

### Implementation for User Story 2

- [X] T023 [P] [US2] Implementar el cliente API centralizado en `frontend/src/api/client.ts` usando tipos de `frontend/src/api/schema.d.ts`, base configurable por entorno, `fetch` con credenciales, obtención de `/sanctum/csrf-cookie`, envío de `X-XSRF-TOKEN`, reintento único en 419, manejo de 401/403/422 y forma de error `Error` del contrato.
- [X] T024 [P] [US2] Crear los tokens visuales y estilos base desde `mockup/v4/src/index.css` en `frontend/src/index.css` (paleta `stadio-*`, tipografía Inter, variante `dark`, foco visible, movimiento reducido y scrollbar), copiar `mockup/v4/public/logo.png` a `frontend/public/logo.png` y actualizar `frontend/index.html` con idioma español, título, `theme-color` y fuente Inter.
- [X] T025 [P] [US2] Crear las primitivas base derivadas de `mockup/v4` en `frontend/src/components/ui/Button.tsx`, `frontend/src/components/ui/Card.tsx`, `frontend/src/components/ui/Input.tsx`, `frontend/src/components/ui/Badge.tsx` y `frontend/src/components/ui/AsyncState.tsx` con estados de carga, vacío y error accesibles.
- [X] T026 [US2] Implementar el hook de tema y su control en `frontend/src/hooks/useTheme.ts` y `frontend/src/components/layout/ThemeToggle.tsx`, gestionando la clase `dark`, `localStorage` solo para `stadio.theme` y el cambio visible claro/oscuro.
- [X] T027 [US2] Crear el shell responsive en `frontend/src/components/layout/AppShell.tsx` con cabecera/identidad STADIO, navegación base no funcional, `ThemeToggle` y contenido principal adaptable de 390 a 1440 px.
- [X] T028 [US2] Crear la pantalla inicial en `frontend/src/pages/FoundationHomePage.tsx` en español con identidad STADIO, primitivas base y estados de carga/vacío/error de muestra, sin flujos ni módulos funcionales.
- [X] T029 [US2] Conectar la aplicación en `frontend/src/App.tsx` y `frontend/src/main.tsx` con React Router, ruta inicial de la fundación y fallback sin enlaces a módulos no implementados.
- [X] T030 [US2] Verificar y corregir la Historia 2 ejecutando `npm --prefix frontend run lint`, `npm --prefix frontend run typecheck`, `npm --prefix frontend run test` y `npm --prefix frontend run build`, y comprobando en navegador `http://localhost:5173` los criterios de `specs/000-project-foundation/quickstart.md` sección 3.

**Checkpoint**: La base web y el cliente API están listos y verificados de forma independiente.

---

## Phase 5: User Story 3 - Esqueleto móvil listo para crecer (Priority: P3)

**Goal**: Disponer de una app Expo + TypeScript estricto que arranca y muestra una pantalla inicial en español con identidad STADIO, sin autenticación, tokens, push, pagos ni módulos funcionales.

**Independent Test**: Ejecutar `npm --prefix mobile run lint` y `typecheck`, arrancar con `npm --prefix mobile start` y comprobar la pantalla inicial en dispositivo/simulador o QR, verificando la configuración de `EXPO_PUBLIC_API_BASE_URL`.

### Implementation for User Story 3

- [X] T031 [US3] Crear la pantalla inicial móvil en `mobile/src/screen.tsx` con identidad visual STADIO y textos en español, la configuración de entorno en `mobile/src/config.ts` y los recursos de marca en `mobile/assets/` tomados de `mockup/v4/public/logo.png`.
- [X] T032 [US3] Conectar la entrada de la app en `mobile/App.tsx` y completar `mobile/app.json` con nombre STADIO, slug `stadio`, esquema y metadatos en español, sin navegación ni lógica de negocio.
- [X] T033 [US3] Verificar la Historia 3 ejecutando `npm --prefix mobile run lint`, `npm --prefix mobile run typecheck` y `npm --prefix mobile start`, y comprobando los criterios de `specs/000-project-foundation/quickstart.md` sección 5.

**Checkpoint**: El esqueleto móvil arranca y pasa las comprobaciones estáticas de forma independiente.

---

## Phase 6: User Story 4 - Calidad y contrato automatizados (Priority: P4)

**Goal**: Ejecutar en local y en CI lint, tipos, pruebas, build, validación OpenAPI, comprobación de deriva de tipos, configuración de Compose y builds de imágenes, fallando ante cualquier error.

**Independent Test**: Ejecutar `./scripts/quality.sh` sobre copia limpia y comprobar éxito; introducir errores de contrato, deriva de tipos, lint o test y comprobar fallo con código distinto de cero; validar que CI ejecuta todos los bloques.

### Implementation for User Story 4

- [X] T034 [P] [US4] Crear el script npm `api:lint` en `frontend/package.json` que valide `docs/api/openapi.yaml` con Redocly CLI y reglas recomendadas, y devuelva código distinto de cero con mensaje claro si falla.
- [X] T035 [P] [US4] Crear el script npm `api:types` en `frontend/package.json` que regenere `frontend/src/api/schema.d.ts` desde `docs/api/openapi.yaml` mediante `openapi-typescript`.
- [X] T036 [P] [US4] Crear el script npm `api:check` en `frontend/package.json` y `frontend/scripts/check-api-types.cjs` que genere los tipos en un archivo temporal, los compare con `frontend/src/api/schema.d.ts`, limpie el temporal y falle con código distinto de cero si hay deriva.
- [X] T037 [US4] Crear `scripts/quality.sh` ejecutable que ejecute validación OpenAPI, comprobación de deriva de tipos, Pint y PHPUnit de backend contra `stadio_test` con `DB_CONNECTION=mysql` y `DB_DATABASE=stadio_test` usando Docker Compose (arrancando y esperando el servicio `mysql` saludable), lint/tipos/pruebas/build de frontend y lint/tipos de móvil, con error distinto de cero ante cualquier fallo.
- [X] T038 [US4] Crear `.github/workflows/ci.yml` con disparadores `push` y `pull_request` y jobs separados de backend (PHP 8.3 + servicio MySQL 8 con `MYSQL_DATABASE=stadio_test` y variables `DB_*` apuntando a `stadio_test`), frontend (Node 24), móvil (Node 24), contrato OpenAPI/deriva de tipos y Docker (`docker compose config` y build de `backend/Dockerfile`, `docker/nginx/Dockerfile` y target `production` de `frontend/Dockerfile`).
- [X] T039 [US4] Verificar la Historia 4 ejecutando `./scripts/quality.sh` y las pruebas negativas de `specs/000-project-foundation/quickstart.md` secciones 1, 4 y 6 (contrato inválido, tipos desactualizados y fallo de lint/test), y corregir los scripts o el workflow si procede.

**Checkpoint**: La calidad local y la CI cubren todos los bloques y fallan ante errores; todas las historias son independientemente verificables.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Documentación completa, auditoría de alcance/seguridad y validación final end-to-end.

- [X] T040 [P] Completar `README.md` en español con todos los requisitos de FR-026: requisitos previos, arranque único, URLs/puertos, variables de entorno, comandos de calidad, estructura del proyecto, app móvil, CI, solución de problemas, alcance de la fundación y flujo de Conventional Commits/parada por tarea.
- [X] T041 [P] Realizar auditoría final de alcance y seguridad del repositorio: confirmar que `docs/api/openapi.yaml` no cambió, que no hay secretos en `.env` versionados ni en el código, que `backend/database/migrations/` solo contiene tablas técnicas, que no hay rutas/pantallas de negocio y que `.gitignore` cubre artefactos; corregir lo necesario en `.gitignore` y `README.md`.
- [X] T042 Ejecutar la validación completa de `specs/000-project-foundation/quickstart.md` (secciones 1 a 7), incluida la batería `./scripts/quality.sh`, el arranque desde copia limpia y las comprobaciones visuales/móviles, y corregir cualquier defecto encontrado en los archivos afectados.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias; T002, T003, T004 y T005 pueden ejecutarse en paralelo tras T001.
- **Foundational (Phase 2)**: depende de Setup. T006 → T007 → T008; T009 y T010 en paralelo; T011 depende de T009. Bloquea todas las historias.
- **User Story 1 (Phase 3)**: depende de Foundational. T012–T016 en paralelo; T017 depende de T013–T016; T018 depende de T017; T019 depende de T018; T020 depende de todo el bloque.
- **User Story 2 (Phase 4)**: depende de Foundational. T021 y T022 en paralelo; T023 depende de T011 y T021; T024 y T025 en paralelo; T026 depende de T025; T027 depende de T024–T026; T028 depende de T025–T027; T029 depende de T028; T030 depende de T023–T029.
- **User Story 3 (Phase 5)**: depende de Foundational. T031 → T032 → T033.
- **User Story 4 (Phase 6)**: depende de Foundational y de que existan los tests base de US1/US2, los scripts de contrato y la infraestructura de Compose (T017). T034–T036 en paralelo; T037 depende de T034–T036 y T017; T038 depende de T037; T039 depende de T038.
- **Polish (Phase 7)**: depende de todas las historias. T040 y T041 en paralelo; T042 depende de T040–T041.

### User Story Dependencies

- **US1 (P1)**: base del MVP; no depende de otras historias, solo de Setup + Foundational.
- **US2 (P2)**: depende de Foundational (tooling y tipos); puede validarse sin US1 usando Vite local; la integración web completa con Docker se comprueba en US1/Polish.
- **US3 (P3)**: depende de Foundational; completamente independiente de US1, US2 y US4.
- **US4 (P4)**: depende de las pruebas y scripts base de las historias anteriores; aporta la automatización de calidad y CI.

### Parallel Opportunities

- Setup: T002, T003, T004 y T005 en archivos distintos.
- Foundational: T009 y T010 en paralelo.
- US1: T012, T013, T014, T015 y T016 en paralelo antes de T017.
- US2: T021 y T022 en paralelo; T023 en paralelo con T024/T025; T024 y T025 en paralelo.
- US4: T034, T035 y T036 en paralelo.
- Polish: T040 y T041 en paralelo.

---

## Parallel Example: User Story 2

```bash
# Pruebas del cliente API y de la pantalla inicial/tema (empezar en paralelo):
Task: "Escribir frontend/src/api/client.test.ts"
Task: "Escribir frontend/src/pages/FoundationHomePage.test.tsx"

# Implementaciones independientes tras las pruebas:
Task: "Implementar frontend/src/api/client.ts"
Task: "Crear tokens CSS y logo en frontend/src/index.css y frontend/public/logo.png"
Task: "Crear primitivas UI en frontend/src/components/ui/"
```

---

## Parallel Example: User Story 4

```bash
# Scripts npm de contrato independientes:
Task: "Crear script npm api:lint de validación OpenAPI"
Task: "Crear script npm api:types de generación de tipos"
Task: "Crear script npm api:check de comprobación de deriva"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Phase 1: Setup.
2. Completar Phase 2: Foundational.
3. Completar Phase 3: User Story 1.
4. **VALIDAR** con el Independent Test de US1 (`quickstart.md` secciones 2 y 7).
5. Esperar a que el usuario revise y cree el commit de cada tarea antes de continuar (constitución: parada por tarea).

### Incremental Delivery

1. Setup + Foundational → base técnica lista.
2. US1 → arranque reproducible del entorno completo (MVP).
3. US2 → base web visual, cliente API y tipos OpenAPI.
4. US3 → esqueleto móvil Expo.
5. US4 → scripts de calidad e integración continua.
6. Polish → README completo, auditoría de alcance/seguridad y validación quickstart completa.

### Notas

- `[P]` implica archivos distintos y sin dependencia de tareas incompletas.
- Cada tarea debe revisarse y commitearse por el usuario por separado siguiendo Conventional Commits en español de España, sin alcance entre paréntesis.
- No se modifica `docs/api/openapi.yaml`, no se crean módulos funcionales ni datos de dominio y no se introducen secretos reales.
