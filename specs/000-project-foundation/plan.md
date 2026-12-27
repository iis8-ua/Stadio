# Implementation Plan: Fundación técnica del proyecto (STADIO)

**Branch**: `000-project-foundation` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/000-project-foundation/spec.md`

## Summary

Crear el esqueleto técnico reproducible de STADIO sin implementar módulos funcionales: monorepo con `backend/` (Laravel 13 + PHP 8.3 + MySQL 8 + Sanctum base + colas y scheduler), `frontend/` (React 19 + TypeScript + Vite + Tailwind con tokens y primitivas base extraídos de `mockup/v4`, cliente API centralizado y tipos generados desde OpenAPI), `mobile/` (Expo + TypeScript base), `docker-compose.yml` con seis servicios (PHP-FPM, Nginx, MySQL, worker, scheduler y frontend web), scripts de calidad, validación Redocly del contrato y CI de GitHub Actions. El contrato `docs/api/openapi.yaml` no se modifica; la salud operativa queda en `/up`, fuera de `/api` y fuera de OpenAPI.

## Technical Context

**Language/Version**: PHP 8.3 + Laravel 13 (backend); TypeScript ~5.9.3 estricto + React 19 + Vite 8 + Tailwind CSS 4 (web); TypeScript estricto + React Native + Expo SDK estable fijado en lockfile (móvil); Node.js 24 LTS para tooling web/móvil; MySQL 8.0; Docker Compose.

**Primary Dependencies**:
- Backend: `laravel/framework` 13.x, `laravel/sanctum` (versión compatible con Laravel 13 fijada en `composer.lock`), `laravel/pint` (lint), PHPUnit 12 (pruebas base). Drivers `database` para cola, sesión y caché (sin Redis).
- Frontend: `react` 19, `react-dom` 19, `react-router-dom` 7, `tailwindcss` 4 con `@tailwindcss/vite`, `vite` 8, `lucide-react`, `recharts`, `typescript` ~6.0.2, `oxlint`, `vitest` 5, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `openapi-typescript` y `@redocly/cli` (pinned en `package-lock.json`).
- Mobile: `expo` (SDK estable fijado en `package-lock.json`), `react`, `react-native`, `typescript` estricto y `oxlint`.
- Infraestructura/calidad: Docker Compose, GitHub Actions, scripts POSIX en `scripts/` y `npm` como gestor de paquetes en frontend y móvil.

**Storage**: MySQL 8.0 en contenedor con volumen persistente; tablas técnicas del framework exclusivamente (usuarios base, tokens Sanctum, sesiones, cola, caché y trabajos fallidos). Sin tablas ni datos de dominio. `localStorage` del navegador reservado a la preferencia visual del tema (`stadio.theme`); sin persistencia móvil en esta spec.

**Testing**: PHPUnit en backend (pruebas base de `/up` y `/sanctum/csrf-cookie`; base de datos de pruebas MySQL); Vitest + Testing Library en frontend (cliente API y pantalla/tema base); Redocly CLI para validar `docs/api/openapi.yaml`; comprobación de deriva de tipos generados; CI ejecuta lint, tipos, pruebas, build, validación de contrato y build de imágenes.

**Target Platform**: Contenedores Linux orquestados con Docker Compose sobre Linux, macOS y Windows (Docker Desktop; scripts POSIX en WSL2/Git Bash); SPA en navegadores actuales de escritorio y móvil (390–1440 px); app móvil Expo para iOS/Android en desarrollo; CI en GitHub Actions sobre Ubuntu.

**Project Type**: Monorepo con API REST, aplicación web SPA, aplicación móvil nativa e infraestructura de contenedores.

**Performance Goals**: `/up` responde en menos de 2 s en condiciones normales (RNF-01); arranque en frío y pantalla inicial visibles en 10 minutos o menos (SC-001); comando local de calidad en 10 minutos o menos (SC-002); reinicio completo saludable en 2 minutos o menos (SC-006).

**Constraints**: Cero módulos, rutas, tablas o pantallas de negocio; `docs/api/openapi.yaml` sin cambios; `/up` fuera de `/api` y fuera del contrato; migraciones automáticas e idempotentes ejecutadas solo por el servicio `backend`; seeder base sin usuarios ni datos de dominio; ningún secreto real en el repositorio; versiones fijadas en lockfiles e imágenes (tag exacto y digest); interfaz y documentación en español de España; frontend en Docker Compose con Vite y HMR en desarrollo, más build de producción multi-etapa servido por Nginx con proxy hacia el backend y verificado en CI.

**Scale/Scope**: 3 componentes de aplicación (`backend/`, `frontend/`, `mobile/`), 6 servicios de Compose, 0 entidades de dominio, 0 endpoints de negocio, 5 primitivas UI base más estados de carga/vacío/error y shell responsive.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio / requisito | Puerta | Estado | Evidencia en el plan |
|---|---|---|---|
| I. Simplicidad ante todo | Sin capas, dependencias ni servicios anticipados | PASS | Sin Redis (driver `database`); sin repositorios ni servicios vacíos; cliente `fetch` propio en lugar de librería adicional; primitivas UI mínimas acordadas. |
| II. Español de España y euro | Textos visibles y documentación en español | PASS | Pantalla inicial y README en español de España; documentación de la spec en español; sin datos monetarios aún. |
| III. Cero alcance fantasma | Solo lo aprobado en spec 000 | PASS | Sin módulos de negocio, sin autenticación funcional, sin usuarios demo, sin cambios en OpenAPI; integraciones externas solo como variables vacías/ejemplo. |
| IV. Verificable por persona no técnica | Criterios comprobables desde la aplicación y comandos | PASS | `quickstart.md` define comprobaciones en navegador, Expo y comandos; SC-001 a SC-009 verificables sin leer código. |
| V. Datos del usuario con respeto | Sin secretos ni datos innecesarios | PASS | `.env` ignorado; `.env.example` sin credenciales reales; `dev.sh` genera secretos locales aleatorios; sin datos personales ni usuarios seed. |
| VI. Conventional Commits | Commits convencionales | PASS | README y flujo de trabajo documentan Conventional Commits; tareas atómicas para commits por tarea. |
| VII. API-first y backend autoridad | Contrato OpenAPI validado y tipos derivados | PASS | Redocly valida `docs/api/openapi.yaml`; `openapi-typescript` genera tipos en frontend; cliente centralizado con credenciales y CSRF; sin lógica de dominio en frontend. |
| Stack tecnológico obligatorio | Laravel 13/PHP 8.3, MySQL 8, Sanctum híbrido, React 19/TS/Vite/Tailwind/Router/Recharts/Lucide/Inter, Expo/TS, OpenAPI 3.1, Docker, Actions, PHPUnit/Vitest | PASS | Todas las tecnologías se fijan en `Technical Context` y en dependencias lockfile. |
| Contenedores Docker | PHP-FPM, Nginx, MySQL 8, worker, scheduler y frontend web | PASS | Seis servicios en `docker-compose.yml` con healthchecks, dependencias y reinicio automático. |
| Calidad y pruebas | Pruebas base y validación de contrato en CI | PASS | PHPUnit y Vitest base, Redocly, deriva de tipos, lint, tipos, build e imágenes en CI. |
| Documentación y SpecKit | README y puesta en marcha; documentación como fuente de verdad | PASS | README de arranque y `quickstart.md`; artefactos de plan generados; `docs/` no alterado. |
| Git Flow individual | Trabajo en rama de feature y commits convencionales | PASS | Rama `000-project-foundation`; commits atómicos por tarea según constitución. |

**Post-diseño (Phase 1)**: PASS sin violaciones. No se requiere `Complexity Tracking`.

## Project Structure

### Documentation (this feature)

```text
specs/000-project-foundation/
├── plan.md              # Este archivo (/speckit.plan)
├── research.md          # Fase 0: decisiones y alternativas
├── data-model.md        # Fase 1: tablas técnicas mínimas
├── quickstart.md        # Fase 1: guía de validación
├── contracts/           # Fase 1: contratos de interfaz
│   ├── openapi-contract.md
│   ├── environment.md
│   └── runtime.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Fase 2 (/speckit.tasks - no creado aquí)
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── Http/Controllers/Controller.php
│   ├── Models/User.php
│   └── Providers/AppServiceProvider.php
├── bootstrap/app.php
├── config/                       # sanctum.php, cors.php, session.php, queue.php, etc.
├── database/
│   ├── factories/UserFactory.php
│   ├── migrations/               # users, personal_access_tokens, sessions, cache, jobs, failed_jobs
│   └── seeders/DatabaseSeeder.php
├── docker/
│   ├── entrypoint.sh             # migraciones solo si RUN_MIGRATIONS=true
│   └── php.ini
├── public/
├── routes/                       # sin rutas de negocio; /up del framework
├── tests/
│   ├── Feature/HealthTest.php
│   └── Feature/CsrfCookieTest.php
├── .env.example
├── Dockerfile                    # PHP-FPM 8.3
├── composer.json / composer.lock
├── phpunit.xml
├── pint.json
└── artisan
frontend/
├── public/
│   └── logo.png                  # recurso de marca tomado de mockup/v4
├── src/
│   ├── api/
│   │   ├── client.ts             # cliente fetch centralizado + CSRF/errores
│   │   ├── client.test.ts
│   │   └── schema.d.ts           # generado desde docs/api/openapi.yaml
│   ├── components/
│   │   ├── layout/AppShell.tsx
│   │   ├── layout/ThemeToggle.tsx
│   │   └── ui/                   # Button, Card, Input, Badge, AsyncState
│   ├── hooks/useTheme.ts
│   ├── pages/FoundationHomePage.tsx
│   ├── pages/FoundationHomePage.test.tsx
│   ├── test/setup.ts
│   ├── App.tsx
│   ├── index.css                 # tokens STADIO + Tailwind + dark/focus/motion
│   └── main.tsx
├── .env.example
├── Dockerfile                    # targets dev (Vite) y production (build + Nginx)
├── nginx.conf                    # SPA fallback + proxy /api,/sanctum,/up + cabeceras
├── index.html
├── package.json / package-lock.json
├── scripts/
│   ├── check-api-types.cjs       # comprueba deriva de tipos OpenAPI
│   └── strip-js-comments.cjs     # elimina comentarios del schema generado
├── tsconfig*.json
├── vite.config.ts
├── vitest.config.ts
└── .oxlintrc.json
mobile/
├── assets/                       # icono/logo de marca
├── src/
│   ├── config.ts                 # EXPO_PUBLIC_API_BASE_URL
│   └── screen.tsx                # pantalla inicial STADIO
├── App.tsx
├── app.json
├── .env.example
├── package.json / package-lock.json
├── tsconfig.json
└── .oxlintrc.json
docker/
├── nginx/
│   ├── Dockerfile
│   └── default.conf              # proxy /api, /sanctum, /up + cabeceras
└── mysql/
    └── init/01-create-test-database.sql
scripts/
├── dev.sh                        # bootstrap .env + docker compose up --build
└── quality.sh                    # ejecuta todas las comprobaciones locales
.github/
└── workflows/ci.yml
docker-compose.yml
README.md
.env.example
.gitignore
```

**Structure Decision**: Monorepo de tres aplicaciones (`backend/`, `frontend/`, `mobile/`) más infraestructura compartida en raíz (`docker/`, `scripts/`, `.github/`). El backend conserva la estructura base estándar de Laravel 13 sin servicios ni controladores de dominio; el frontend parte de tokens, shell y primitivas de `mockup/v4` y convergerá en las specs posteriores a la estructura exacta de `mockup/v4/src` (`components`, `layouts`, `pages`, `features`, `hooks`, `types`, `utils`) conectada a la API real, sin datos mock ni almacenes locales de dominio; el móvil usa una plantilla Expo mínima. Los scripts raíz coordinan las herramientas instaladas en cada componente para evitar un proyecto Node adicional en la raíz.

## Design Notes

- **Paridad con `mockup/v4` (transversal)**: `mockup/v4` es la especificación visual y funcional obligatoria del frontend web. Las specs posteriores deben portar las mismas rutas, layouts, componentes, estilos, textos, estados e interacciones y sustituir `mockup/v4/src/data`, los stores locales de dominio y los accesos demo por llamadas a la API real; solo se admite `localStorage` para preferencias visuales permitidas. Si una pantalla del mockup necesita datos sin endpoint, se actualiza primero `docs/api/openapi.yaml` y se valida. La fundación entrega la base técnica y las primitivas iniciales; no se rediseña la interfaz.

- **Arranque**: `scripts/dev.sh` es el único comando documentado de arranque. En el primer uso copia `.env.example` a `.env` si no existe, genera `APP_KEY` y contraseñas locales aleatorias no versionadas, y ejecuta `docker compose up --build -d`. El entrypoint ejecuta migraciones idempotentes solo cuando `RUN_MIGRATIONS=true`: el servicio `backend` lo activa y `worker`/`scheduler` lo desactivan para evitar ejecuciones concurrentes. En Windows se documenta su ejecución desde WSL2/Git Bash.
- **Red y puertos**: frontend en `http://localhost:5173` (Vite dev, proxy interno hacia Nginx para `/api`, `/sanctum` y `/up`); API en `http://localhost:8000`; MySQL solo en red interna (sin publicar puerto al host). El build de producción del frontend usa un target `production` servido por Nginx con fallback SPA y proxy de `/api`, `/sanctum` y `/up` hacia el backend configurable por entorno (`BACKEND_UPSTREAM`, por defecto `http://nginx:80`).
- **Imágenes fijadas**: cada Dockerfile y servicio de Compose fija un tag exacto y digest de imagen base (`php:8.3.x-fpm-alpine@sha256:...`, `nginx:...`, `node:24.x-alpine@sha256:...`, `mysql:8.0.x@sha256:...`), registrado también en `contracts/runtime.md`.
- **Base de pruebas**: `stadio_test` se crea mediante `docker/mysql/init/01-create-test-database.sql` en Compose y mediante `MYSQL_DATABASE=stadio_test` en el servicio MySQL de CI; `scripts/quality.sh` ejecuta PHPUnit con `DB_DATABASE=stadio_test` sin tocar la base principal.
- **Contrato**: `docs/api/openapi.yaml` no se modifica. Redocly lo valida con reglas recomendadas; `openapi-typescript` genera `frontend/src/api/schema.d.ts`; `npm --prefix frontend run api:check` genera en temporal y compara para detectar deriva.
- **Cliente API**: `src/api/client.ts` usa `fetch` nativo tipado con `paths`/`components` generados, `credentials: "include"`, obtiene `/sanctum/csrf-cookie` y envía `X-XSRF-TOKEN` en métodos de escritura, reintenta una vez tras refrescar CSRF en 419, emite notificación/evento de no autenticado en 401 y normaliza errores 403/422 con la forma `Error` del contrato. Sin tokens ni datos de dominio en `localStorage`.
- **Calidad local**: `scripts/quality.sh` ejecuta validación OpenAPI, comprobación de deriva de tipos, lint/tipos/pruebas/build de frontend, lint/tipos de móvil y lint/pruebas de backend mediante Docker Compose; falla al primer error con código distinto de cero.
- **CI**: `.github/workflows/ci.yml` define jobs separados para backend (MySQL 8 como servicio), frontend, móvil, contrato OpenAPI/deriva de tipos y Docker (validación de configuración y build de imágenes, incluido target `production` del frontend). Todos los checks deben pasar en push y pull request.
- **Diseño y accesibilidad**: tokens de `mockup/v4/src/index.css` (`--color-stadio-*`, Inter, `dark` variant, foco rojo visible, movimiento reducido) y primitivas `Button`, `Card`, `Input`, `Badge`, `LoadingState`, `EmptyState`, `ErrorState`; shell responsive con selector de tema persistido solo como preferencia visual.

## Complexity Tracking

No existe ninguna violación de la constitución ni complejidad anticipada que requiera justificación adicional.
