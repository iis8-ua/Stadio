# Research: Fundación técnica de STADIO (000)

## Contexto

La spec 000 crea el esqueleto técnico reproducible sin módulos funcionales. Todas las decisiones de stack están fijadas por la constitución y `docs/tecnologias.md`; la investigación resuelve los detalles de integración, versionado, arranque, contrato, calidad y alcance para que la implementación posterior no introduzca complejidad ni funcionalidad no aprobada.

## Decisiones

### D-01: Monorepo con tres aplicaciones e infraestructura en raíz

- **Decision**: Estructura `backend/`, `frontend/`, `mobile/` y elementos compartidos en raíz (`docker-compose.yml`, `docker/`, `scripts/`, `.github/`, `README.md`, `.env.example`, `.gitignore`).
- **Rationale**: coincide con `docs/specs-plan.md` y la constitución; mantiene separadas las aplicaciones y centraliza la orquestación y los scripts de calidad sin crear un proyecto Node adicional en la raíz.
- **Alternatives considered**: proyectos independientes sin monorepo (dificulta arranque único y CI); proyecto Node raíz con workspaces (complejidad no necesaria para tres apps con gestores distintos: Composer y npm).

### D-02: Backend Laravel 13 / PHP 8.3 con drivers de base de datos

- **Decision**: Laravel 13 con PHP 8.3, MySQL 8.0 y drivers `database` para sesión, caché y cola. Sin Redis. Lint con Pint y pruebas base con PHPUnit 12 (framework incluido en Laravel).
- **Rationale**: la constitución exige Laravel 13/PHP 8.3/MySQL 8 y permite cola/sesión en base de datos o Redis; usar MySQL evita un séptimo servicio y cumple la simplicidad. PHPUnit es el runner nativo de Laravel y reduce dependencias frente a Pest.
- **Alternatives considered**: Redis (servicio adicional no exigido); Pest (añade dependencias para un esqueleto base); SQLite en pruebas (menor paridad con MySQL; FR-024 pide base de datos de pruebas y el entorno ya incluye MySQL 8).

### D-03: Inicialización automática de base de datos y seeder vacío

- **Decision**: El entrypoint ejecuta `php artisan migrate --force` de forma idempotente solo si `RUN_MIGRATIONS=true`; el servicio `backend` lo activa y `worker`/`scheduler` lo desactivan. El `DatabaseSeeder` base no crea usuarios ni datos de dominio. Se crea una base `stadio_test` separada para pruebas (script de init en Compose y `MYSQL_DATABASE=stadio_test` en CI).
- **Rationale**: cumple FR-003 (arranque sin pasos manuales de BD) y FR-028 (seeder sin usuarios de acceso ni datos de negocio), evitando credenciales demo, alcance fantasma y carreras de migraciones concurrentes entre contenedores.
- **Alternatives considered**: migraciones manuales (incumple arranque único); usuario administrador demo (introduce seguridad y alcance de autenticación fuera de la spec); seeders de ejemplo de dominio (prohibido por constitución III).

### D-04: Sanctum híbrido configurado en base, sin endpoints funcionales de autenticación

- **Decision**: Instalar y configurar Laravel Sanctum con migración `personal_access_tokens`, `config/sanctum.php`, `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS`, CORS con credenciales, cookies `HttpOnly`/`SameSite=Lax`/`Secure` en producción y endpoint `/sanctum/csrf-cookie` del framework. No se implementan login, registro, recuperación, 2FA ni emisión de tokens.
- **Rationale**: deja la base híbrida exigida por la constitución y el contrato (`cookieAuth` + `bearerAuth`) lista para la spec 001 sin adelantar reglas de negocio.
- **Alternatives considered**: incluir endpoints de autenticación (spec 001); JWT propio (prohibido por constitución); tokens en `localStorage` (prohibido).

### D-05: Contrato OpenAPI sin cambios y salud operativa en `/up`

- **Decision**: `docs/api/openapi.yaml` es la fuente de verdad y no se modifica en la spec 000. Se valida con Redocly CLI (reglas recomendadas para OpenAPI 3.1). La salud operativa usa `GET /up` de Laravel fuera de `/api` y fuera de OpenAPI. Los tipos del frontend se generan con `openapi-typescript` en `frontend/src/api/schema.d.ts`, versionados y comprobados contra deriva.
- **Rationale**: decisión de clarificación aprobada (`/up` fuera de contrato); Redocly valida directamente OpenAPI 3.1 con mensajes útiles y sin reglas personalizadas innecesarias; la generación reproducible evita tipos manuales.
- **Alternatives considered**: añadir `/api/health` a OpenAPI (modifica contrato sin necesidad y mezcla operación con API funcional); Spectral (permitido por docs pero requiere configurar reglas); `openapi-fetch` (librería adicional innecesaria; un wrapper `fetch` tipado cumple FR-016/017).

### D-06: Frontend React 19 + TypeScript estricto + Vite + Tailwind y base visual de `mockup/v4`

- **Decision**: Tomar de `mockup/v4` la paleta `--color-stadio-*`, tipografía Inter, variante `dark` por clase, foco visible rojo, soporte de movimiento reducido, logo y las primitivas acordadas: `Button`, `Card`, `Input`, `Badge`, `LoadingState`, `EmptyState` y `ErrorState`, más shell responsive y selector de tema. Sin pantallas ni rutas de módulos funcionales. Tema persistido solo en `localStorage` con clave `stadio.theme`.
- **Rationale**: garantiza consistencia visual con el diseño aprobado y proporciona una base reutilizable mínima sin copiar el mockup funcional completo.
- **Alternatives considered**: extraer toda la biblioteca del mockup (alcance excesivo y riesgo de lógica de módulo); solo tokens sin primitivas (insuficiente para las specs siguientes); CSS distinto al mockup (rompe consistencia).

### D-07: Frontend en Docker Compose con Vite y build de producción multi-etapa

- **Decision**: El servicio `frontend` de Compose usa un target `dev` de `frontend/Dockerfile` con Vite escuchando en `0.0.0.0:5173`, montando el código para HMR y con proxy `/api`, `/sanctum`, `/up` hacia Nginx. El mismo Dockerfile define un target `production` que compila con `npm run build` y sirve estáticos mediante Nginx con fallback SPA, cabeceras de seguridad y proxy `/api`, `/sanctum`, `/up` hacia un backend configurable por entorno (`BACKEND_UPSTREAM`, por defecto `http://nginx:80`); CI construye y verifica este target.
- **Rationale**: clarificación aprobada; mantiene arranque único con Docker, desarrollo con HMR y paridad de producción en el mismo origen (cookies/CSRF funcionales) sin añadir servicios duplicados.
- **Alternatives considered**: Nginx estático también en desarrollo (pierde HMR); dos servicios frontend separados (duplica configuración y puertos); frontend fuera de Docker (contradice el arranque único y la constitución).

### D-08: Cliente API centralizado con CSRF y errores normalizados

- **Decision**: Implementar `frontend/src/api/client.ts` sobre `fetch` nativo con base `VITE_API_BASE_URL` (por defecto `/api`), `credentials: "include"`, obtención de `/sanctum/csrf-cookie` y cabecera `X-XSRF-TOKEN` en métodos de escritura, reintento único tras refrescar CSRF en 419, evento/aviso de sesión no autenticada en 401 y normalización de errores 403/422 al esquema `Error`. No guardar tokens ni datos de dominio en `localStorage`.
- **Rationale**: cumple FR-016/017 y la arquitectura de referencia usando el proxy de mismo origen en desarrollo y producción, sin dependencias extra.
- **Alternatives considered**: `axios` (dependencia no necesaria); `openapi-fetch` (librería adicional; se prefiere wrapper propio simple con tipos generados); fetch sin wrapper centralizado (duplica manejo de CSRF/errores).

### D-09: Tests base y scripts de calidad

- **Decision**: Backend con PHPUnit: feature tests de `/up` y `/sanctum/csrf-cookie` y ejemplo unitario, usando base `stadio_test`. Frontend con Vitest + jsdom + Testing Library: tests del cliente API (CSRF, 419 con un reintento, 401, 403/422, credenciales) y smoke test de la pantalla inicial/tema. Móvil solo lint y typecheck (aún sin lógica ni componentes funcionales). Scripts raíz `scripts/quality.sh` y `scripts/dev.sh`; scripts npm de contrato en `frontend/package.json` (`api:lint`, `api:types` y `api:check`), todos con salida de error distinta de cero.
- **Rationale**: cumple FR-021 a FR-024 y la constitución (pruebas junto al desarrollo) sin escribir pruebas de negocio inexistentes.
- **Alternatives considered**: Jest (stack fijado pide Vitest); solo test de ejemplo sin cubrir cliente API (FR-016 quedaría sin verificación); lint móvil con ESLint (se unifica oxlint).

### D-10: CI de GitHub Actions

- **Decision**: Workflow `.github/workflows/ci.yml` en `push` y `pull_request` con jobs: `backend` (PHP 8.3, MySQL 8 service, Composer, Pint `--test`, PHPUnit), `frontend` (Node 24, `npm ci`, oxlint, typecheck, Vitest, build), `mobile` (Node 24, `npm ci`, oxlint, typecheck), `contract` (Redocly lint + deriva de tipos) y `docker` (`docker compose config`, build de imagen backend, nginx y target `production` de frontend). Cualquier paso falla el job.
- **Rationale**: satisface FR-025 y RNF-23 con bloques separados y trazables; la validación de compose e imágenes cubre RNF-22.
- **Alternatives considered**: un único job monolítico (menos claridad de fallos); omitir build de imágenes (incumple FR-025).

### D-11: Esqueleto móvil Expo + TypeScript

- **Decision**: Proyecto `mobile/` con plantilla mínima Expo TypeScript estricto, gestor npm, `EXPO_PUBLIC_API_BASE_URL` configurable (por defecto `http://localhost:8000/api`), pantalla inicial en español con identidad STADIO, scripts `start`, `lint` y `typecheck`. Sin navegación, autenticación, almacenamiento de tokens, push, pagos ni lógica de negocio; sin configuración EAS en esta spec.
- **Rationale**: cumple FR-019/020 y deja base para spec 020 sin adelantar alcance. Las variables `EXPO_PUBLIC_*` no son secretas; se documenta que no deben contener credenciales.
- **Alternatives considered**: incluir navegación/autenticación base (fuera de alcance); EAS build config (spec 020); Expo Router (complejidad no necesaria para una pantalla base).

### D-12: Entorno, secretos y scripts de arranque

- **Decision**: `.env.example` en raíz y en cada componente con valores no sensibles y secretos vacíos o marcadores. `scripts/dev.sh` copia `.env.example` a `.env` (ignorado) si no existe, genera `APP_KEY` y contraseñas locales aleatorias para MySQL/BD, y ejecuta `docker compose up --build -d`; espera a servicios saludables y muestra URLs. Solo `backend` ejecuta migraciones (`RUN_MIGRATIONS=true`). Todas las imágenes base se fijan con tag exacto y digest. `.gitignore` excluye `.env`, `vendor/`, `node_modules/`, `dist/`, logs y cachés. En Windows se ejecuta desde WSL2/Git Bash.
- **Rationale**: cumple arranque único sin secretos en repo (FR-003/009/027), con valores de desarrollo generados fuera de control de versiones y builds reproducibles (FR-006).
- **Alternatives considered**: secretos fijos en `.env.example` o compose (prohibido por constitución V); pasos manuales de copia/edición (incumple SC-001); dependencias obligatorias en host para el arranque (solo Docker lo requiere; Node se requiere para calidad/móvil).

## Riesgos y mitigaciones

- **Base de datos no lista al arrancar**: `depends_on: condition: service_healthy` en MySQL y reintento en entrypoint/worker; healthcheck `mysqladmin ping`.
- **Conflictos de puertos locales**: puertos documentados y variables de entorno opcionales para mapeo (por defecto 8000/5173); README con diagnóstico.
- **Deriva de tipos OpenAPI**: script de generación en temporal y `diff` en calidad/CI; falla si difiere el archivo versionado.
- **Secretos accidentales**: `.gitignore` estricto, `.env.example` sin secretos, scripts que generan `.env` local; revisión en CI/quickstart.
- **Alcance fantasma**: lista de verificación en quickstart (rutas, tablas y pantallas permitidas) y revisión contra FR negativos (FR-010, FR-017, FR-020, FR-028).
- **Expo SDK/versiones**: fijar versiones exactas en `package-lock.json`/`composer.lock` al inicializar y no usar rangos flotantes en imágenes Docker (tags/digests fijos en implementación).
