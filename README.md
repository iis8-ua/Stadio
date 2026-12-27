# STADIO

Aplicación web y móvil de gestión integral de un gimnasio (TFG). Esta primera fase crea la **fundación técnica** del proyecto: backend Laravel, frontend React, esqueleto móvil Expo, infraestructura Docker reproducible, validación del contrato OpenAPI e integración continua. **No incluye módulos funcionales**.

## Requisitos previos

- Docker con Docker Compose v2 (Linux, macOS o Windows con WSL2/Git Bash).
- Node.js 24 LTS y npm para la app móvil y los comandos locales de calidad.
- Git.

## Arranque rápido

Desde la raíz del repositorio:

```bash
./scripts/dev.sh
```

El comando es idempotente:

1. Crea `.env` local a partir de `.env.example` si no existe.
2. Genera `APP_KEY` y contraseñas aleatorias de MySQL en `.env` (archivo ignorado por Git).
3. Ejecuta `docker compose up --build -d`.
4. Espera a que los seis servicios queden saludables y muestra las URLs.

No requiere configuración manual de base de datos ni secretos externos. Solo el servicio `backend` ejecuta las migraciones al arrancar (`RUN_MIGRATIONS=true`); `worker` y `scheduler` lo hacen con `RUN_MIGRATIONS=false`.

En Windows, ejecuta el script desde WSL2 o Git Bash.

## Direcciones locales

| Servicio | URL |
|---|---|
| Aplicación web (Vite dev) | http://localhost:5173 |
| API REST | http://localhost:8000 |
| Salud operativa (`/up`, fuera de OpenAPI) | http://localhost:8000/up |
| Cookie CSRF SPA | http://localhost:8000/sanctum/csrf-cookie |

Si el puerto 8000 o 5173 está ocupado en tu máquina, cambia `API_PORT` o `FRONTEND_PORT` en `.env` y ejecuta `docker compose up -d`. MySQL no se publica en el host; solo es accesible desde la red de Docker Compose.

## Servicios de Docker Compose

- `mysql`: MySQL 8.0 con volumen persistente `mysql-data`, base principal `stadio` y base de pruebas `stadio_test`.
- `backend`: Laravel 13 sobre PHP 8.3-FPM; ejecuta migraciones idempotentes al arrancar solo si `RUN_MIGRATIONS=true`.
- `nginx`: punto de entrada de la API (`/api`, `/sanctum`, `/up`) con cabeceras de seguridad.
- `worker`: procesa la cola de trabajos de Laravel (`queue:work`).
- `scheduler`: ejecuta tareas planificadas de Laravel (`schedule:work`).
- `frontend`: Vite en modo desarrollo con recarga en caliente y proxy de `/api`, `/sanctum` y `/up` hacia Nginx.

El frontend incluye un target `production` multi-etapa (`frontend/Dockerfile`, `frontend/nginx.conf`) que compila los estáticos y los sirve con Nginx, fallback SPA, cabeceras de seguridad y proxy hacia `BACKEND_UPSTREAM` (por defecto `http://nginx:80`).

## Variables de entorno

- `.env.example` (raíz): variables de Docker Compose. Los secretos (`APP_KEY`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`) están vacíos y se generan en `.env`, que no se versiona.
- `backend/.env.example`: configuración de Laravel. Los secretos de correo, push y Stripe quedan vacíos; solo pueden existir en el backend.
- `frontend/.env.example`: `VITE_API_BASE_URL` y `VITE_PROXY_TARGET` (valores públicos).
- `mobile/.env.example`: `EXPO_PUBLIC_API_BASE_URL` (valor público).

## Calidad y pruebas

Instala dependencias de los clientes antes de ejecutar los comandos locales:

```bash
npm --prefix frontend ci
npm --prefix mobile ci
```

Comandos principales:

- `npm --prefix frontend run api:lint`: valida `docs/api/openapi.yaml` con Redocly CLI.
- `npm --prefix frontend run api:types`: regenera `frontend/src/api/schema.d.ts`.
- `npm --prefix frontend run api:check`: falla si los tipos versionados no coinciden con el contrato.
- `./scripts/quality.sh`: valida contrato, backend, frontend y móvil.

```bash
npm --prefix frontend run api:lint
npm --prefix frontend run api:types
npm --prefix frontend run api:check
./scripts/quality.sh
```

`./scripts/quality.sh` ejecuta, en orden:

- validación Redocly del contrato y comprobación de deriva de tipos;
- backend: Laravel Pint y PHPUnit con base de pruebas MySQL `stadio_test` mediante Docker Compose;
- frontend: oxlint, TypeScript estricto, Vitest y build de producción;
- móvil: oxlint y TypeScript estricto.

Comandos individuales útiles:

```bash
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run test
npm --prefix frontend run build
npm --prefix mobile run lint
npm --prefix mobile run typecheck
```

### App móvil

```bash
npm --prefix mobile ci
npm --prefix mobile start
```

Expo arranca la pantalla inicial de STADIO en español. La URL base de la API se configura con `EXPO_PUBLIC_API_BASE_URL` en `mobile/.env` o en el entorno. No hay autenticación, tokens, push, pagos ni módulos funcionales en esta fase; se completarán en la spec 020.

## Integración continua

`.github/workflows/ci.yml` se ejecuta en cada `push` y `pull_request` con jobs separados:

- **backend**: PHP 8.3 + MySQL 8 de servicio (`stadio_test`), Pint y PHPUnit;
- **frontend**: Node 24, oxlint, TypeScript, Vitest y build;
- **mobile**: Node 24, oxlint y TypeScript;
- **contract**: Redocly y comprobación de deriva de tipos;
- **docker**: `docker compose config` y build de backend, Nginx y target `production` del frontend.

Cualquier fallo en un paso marca el job y la ejecución como fallidos.

## Estructura del proyecto

```text
backend/      Laravel 13 + PHP 8.3 (API REST, Sanctum base, Dockerfile)
frontend/     React 19 + TypeScript + Vite 8 + Tailwind CSS 4
mobile/       Expo + React Native + TypeScript
docker/       Configuración de Nginx y MySQL
scripts/      dev.sh y quality.sh
.github/      Workflow de GitHub Actions
docs/         Documentación funcional y contrato docs/api/openapi.yaml
specs/        Especificaciones, plan y tareas de SpecKit
```

## Solución de problemas

- **Docker no disponible**: instala/arranca Docker Desktop o el daemon de Docker y vuelve a ejecutar `./scripts/dev.sh`.
- **Puerto ocupado**: cambia `API_PORT` o `FRONTEND_PORT` en `.env` y repite `docker compose up -d`.
- **Primer arranque lento**: la primera construcción descarga imágenes y dependencias; espera a que `docker compose ps` muestre los servicios como `healthy`.
- **Ver logs**: `docker compose logs --tail=100` (o `docker compose logs -f backend`).
- **Reiniciar sin perder datos**: `docker compose restart` conserva el volumen `mysql-data`; evita `docker compose down -v` salvo que quieras borrar la base.
- **Error de tipos OpenAPI**: ejecuta `npm --prefix frontend run api:types` y revisa el diff de `frontend/src/api/schema.d.ts`.

## Alcance de la fundación

Esta fase **no implementa módulos funcionales**: no hay endpoints de negocio, autenticación funcional, tablas de dominio ni pantallas de producto. `docs/api/openapi.yaml` no se modifica en esta spec. La salud operativa vive en `/up`, fuera de `/api` y fuera de OpenAPI. Los módulos funcionales pertenecen a las specs 001 a 020.

## Convenciones de trabajo

- El proyecto es de desarrollo individual y sigue un Git Flow simplificado (`main`, `develop`, `feature/*`, `release/*`, `hotfix/*`).
- Los commits siguen Conventional Commits sin alcance entre paréntesis: `tipo: descripción` (por ejemplo `chore: crear estructura del monorepo`), con descripción en español de España, imperativo y minúscula.
- Al implementar una spec, se completa una historia de usuario —o un checkpoint de base/cierre—, se ejecutan sus pruebas, se resume lo hecho y se espera a que el usuario lo revise y cree el commit antes de continuar con la siguiente historia o checkpoint.
