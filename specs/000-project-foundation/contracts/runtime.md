# Contrato de ejecución y contenedores

## Comando de arranque

- **Comando único documentado**: `./scripts/dev.sh` desde la raíz del repositorio.
- **Comportamiento**: si no existe `.env`, lo crea a partir de `.env.example`; genera `APP_KEY` y contraseñas locales aleatorias en `.env`; ejecuta `docker compose up --build -d`; espera a que los servicios estén saludables y muestra las URLs.
- **Idempotencia**: ejecutarlo de nuevo no sobrescribe `.env` existente ni borra el volumen de MySQL.
- **Dependencias del host**: solo Docker (y Docker Compose v2) para arrancar el entorno. Node 24 es necesario para ejecutar los scripts de calidad web/móvil y el desarrollo móvil fuera de Docker.

## Servicios de Docker Compose

| Servicio | Imagen / build | Puerto host | Depende de | Comando / función | Healthcheck | Persistencia / reinicio |
|---|---|---|---|---|---|---|
| `mysql` | `mysql:8.0` (tag fijado) | No publicado (solo red interna) | — | Servidor MySQL 8; inicializa BD principal y `stadio_test` | `mysqladmin ping` | Volumen `mysql-data`; `restart: unless-stopped` |
| `backend` | `backend/Dockerfile` (PHP 8.3-FPM) | No publicado (9000 interno) | `mysql` healthy | Entrypoint: migraciones idempotentes + `php-fpm` | Comprobación de socket/estado PHP-FPM en 9000 | `restart: unless-stopped` |
| `nginx` | `docker/nginx/Dockerfile` (Nginx estable fijado) | `${API_PORT:-8000}:80` | `backend` healthy | Sirve `/up`, `/sanctum`, `/api` hacia PHP-FPM; cabeceras de seguridad | `GET http://localhost/up` | `restart: unless-stopped` |
| `worker` | Misma imagen que `backend` | — | `mysql` healthy, `backend` healthy | `php artisan queue:work --sleep=3 --tries=3` | Proceso `queue:work` activo | `restart: unless-stopped` |
| `scheduler` | Misma imagen que `backend` | — | `mysql` healthy, `backend` healthy | `php artisan schedule:work` | Proceso `schedule:work` activo | `restart: unless-stopped` |
| `frontend` | `frontend/Dockerfile` target `dev` (Node 24) | `${FRONTEND_PORT:-5173}:5173` | `nginx` | `npm run dev -- --host 0.0.0.0` con Vite y HMR; proxy `/api`, `/sanctum`, `/up` hacia `http://nginx` | HTTP a `http://localhost:5173` | Código montado para HMR; `restart: unless-stopped` |

## URLs y flujo de red

| Interfaz | URL local | Destino |
|---|---|---|
| Aplicación web (Vite dev) | `http://localhost:5173` | Servicio `frontend` |
| API REST base | `http://localhost:8000` | Servicio `nginx` → `backend` |
| Salud operativa | `http://localhost:8000/up` | Laravel (`/up`, fuera de OpenAPI) |
| Cookie CSRF SPA | `http://localhost:8000/sanctum/csrf-cookie` | Laravel Sanctum |
| Proxy de Vite (mismo origen) | `http://localhost:5173/api`, `/sanctum`, `/up` | `http://nginx:80` |

- El frontend usa rutas relativas (`/api`, `/sanctum/csrf-cookie`) para que las cookies de sesión funcionen en mismo origen a través del proxy de Vite en desarrollo y de Nginx en producción.
- En producción, el target `production` del `frontend/Dockerfile` compila con `npm run build` y sirve los estáticos con Nginx (fallback SPA) aplicando cabeceras de seguridad; CI construye este target.
- No se publica el puerto de MySQL en el host; las pruebas locales se ejecutan contra el servicio `mysql` de Compose.

## Cabeceras de seguridad (Nginx)

- `Content-Security-Policy` compatible con Vite HMR en desarrollo y estricta en producción (configurable por entorno).
- `X-Content-Type-Options: nosniff`.
- `X-Frame-Options: SAMEORIGIN`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Strict-Transport-Security` en producción (HTTPS).

## Volúmenes y datos

- `mysql-data`: volumen nombrado de MySQL; sobrevive a `docker compose down` y reinicios. Solo se elimina con `down -v` de forma explícita.
- No se definen datos de negocio ni seeders de usuarios en el arranque.

## Verificación de salud

1. `docker compose ps` muestra los seis servicios en estado `healthy`/`running`.
2. `GET http://localhost:8000/up` responde correctamente.
3. `GET http://localhost:8000/sanctum/csrf-cookie` responde conforme a Sanctum e inicializa la cookie CSRF.
4. `docker compose exec backend php artisan migrate:status` muestra las migraciones técnicas aplicadas.
5. `docker compose restart` o reiniciar un contenedor devuelve el servicio a estado operativo sin pasos manuales.
