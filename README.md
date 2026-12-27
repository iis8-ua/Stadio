# STADIO

Aplicación web y móvil de gestión integral de gimnasio (TFG). Esta primera fase crea la **fundación técnica** del proyecto: backend Laravel, frontend React, esqueleto móvil Expo e infraestructura Docker reproducible.

## Requisitos previos

- Docker con Docker Compose v2 (Linux, macOS o Windows con WSL2/Git Bash).
- Node.js 24 LTS y npm para las comprobaciones locales del frontend/móvil.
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

No requiere configuración manual de base de datos ni secretos externos.

## Direcciones locales

| Servicio | URL |
|---|---|
| Aplicación web (Vite dev) | http://localhost:5173 |
| API REST | http://localhost:8000 |
| Salud operativa (`/up`, fuera de OpenAPI) | http://localhost:8000/up |
| Cookie CSRF SPA | http://localhost:8000/sanctum/csrf-cookie |

MySQL no se publica en el host; solo es accesible desde la red de Docker Compose.

## Servicios

`docker-compose.yml` levanta:

- `mysql`: MySQL 8.0 con volumen persistente `mysql-data` y base de pruebas `stadio_test`.
- `backend`: Laravel 13 sobre PHP 8.3-FPM; ejecuta migraciones idempotentes al arrancar.
- `nginx`: punto de entrada de la API (`/api`, `/sanctum`, `/up`) con cabeceras de seguridad.
- `worker`: procesa la cola de trabajos de Laravel.
- `scheduler`: ejecuta tareas planificadas de Laravel.
- `frontend`: Vite en modo desarrollo con recarga en caliente.

El frontend incluye además un target `production` multi-etapa servido por Nginx con fallback SPA y proxy hacia el backend.

## Variables de entorno

- `.env.example` (raíz): variables de Docker Compose. Los secretos (`APP_KEY`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`) están vacíos y se generan en `.env`, que no se versiona.
- `backend/.env.example`: configuración de Laravel. Los secretos de correo, push y Stripe quedan vacíos; solo pueden existir en el backend.
- `frontend/.env.example`: `VITE_API_BASE_URL` y `VITE_PROXY_TARGET` (valores públicos).
- `mobile/.env.example`: `EXPO_PUBLIC_API_BASE_URL` (valor público).

## Solución de problemas

- **Docker no disponible**: instala/arranca Docker Desktop o el daemon de Docker y vuelve a ejecutar `./scripts/dev.sh`.
- **Puerto ocupado**: cambia `API_PORT` o `FRONTEND_PORT` en `.env` y repite `docker compose up -d`.
- **Servicios lentos en el primer arranque**: la primera construcción descarga imágenes y dependencias; espera a que `docker compose ps` muestre los servicios como `healthy`.
- **Ver logs**: `docker compose logs --tail=100` (o `docker compose logs -f backend`).
- **Reiniciar sin perder datos**: `docker compose restart` conserva el volumen `mysql-data`; evita `docker compose down -v` salvo que quieras borrar la base.

## Alcance de la fundación

Esta fase **no implementa módulos funcionales**: no hay endpoints de negocio, autenticación funcional, tablas de dominio ni pantallas de producto. `docs/api/openapi.yaml` no se modifica en esta spec. La salud operativa vive en `/up`, fuera de `/api` y fuera de OpenAPI.
