# Contrato de variables de entorno

## Reglas generales

- Ningún secreto real se versiona. Los archivos `.env.example` documentan nombres y valores de desarrollo no sensibles; los `.env` reales están ignorados por Git.
- `scripts/dev.sh` copia `.env.example` a `.env` en el primer arranque y genera aleatoriamente `APP_KEY` y contraseñas locales de MySQL/BD.
- Los secretos de correo, push y Stripe solo pueden existir en el backend (variables vacías o marcadores en el ejemplo); nunca se exponen en frontend ni móvil.
- Los valores `VITE_*` y `EXPO_PUBLIC_*` son públicos en el cliente y no deben contener credenciales.
- En Docker Compose, las variables del `.env` raíz se inyectan en `backend`, `worker` y `scheduler` como variables de entorno; `backend/.env.example` documenta las mismas variables para ejecución local fuera de Docker.
- Las pruebas de backend usan siempre `DB_DATABASE=stadio_test` (base creada por `docker/mysql/init/01-create-test-database.sql` en Compose y por `MYSQL_DATABASE=stadio_test` en el servicio MySQL de CI); nunca se apuntan las pruebas a la base principal `stadio`.

## Archivos y variables

### Raíz `.env` / `.env.example` (Docker Compose)

| Variable | Ejemplo no sensible | Uso |
|---|---|---|
| `COMPOSE_PROJECT_NAME` | `stadio` | Nombre de proyecto y prefijo de red/volúmenes. |
| `FRONTEND_PORT` | `5173` | Puerto local del frontend web. |
| `API_PORT` | `8000` | Puerto local de Nginx/API. |
| `MYSQL_DATABASE` | `stadio` | Base de datos principal. |
| `MYSQL_TEST_DATABASE` | `stadio_test` | Base de datos de pruebas (valor fijado en esta fundación; la crea el init de Compose y CI usa el mismo nombre). |
| `MYSQL_USER` | `stadio` | Usuario de aplicación de MySQL. |
| `MYSQL_PASSWORD` | *(vacío; generado por `dev.sh`)* | Contraseña local del usuario de aplicación. |
| `MYSQL_ROOT_PASSWORD` | *(vacío; generado por `dev.sh`)* | Contraseña local de root de MySQL. |
| `APP_KEY` | *(vacío; generado por `dev.sh`)* | Clave de aplicación Laravel para desarrollo local. |
| `APP_URL` | `http://localhost:8000` | URL base del backend. |
| `FRONTEND_URL` | `http://localhost:5173` | Origen permitido de la SPA. |
| `SANCTUM_STATEFUL_DOMAINS` | `localhost:5173,localhost:8000,127.0.0.1:5173,127.0.0.1:8000` | Dominios con sesión por cookie de Sanctum. |
| `SESSION_DOMAIN` | `localhost` | Dominio de la cookie de sesión. |
| `VITE_API_BASE_URL` | `/api` | Base relativa de la API para la SPA. |
| `VITE_PROXY_TARGET` | `http://nginx:80` | Destino del proxy de Vite en Compose. |
| `EXPO_PUBLIC_API_BASE_URL` | `http://localhost:8000/api` | Base de API pública para la app móvil. |
| `BACKEND_UPSTREAM` | `http://nginx:80` | Upstream del Nginx de producción del frontend para `/api`, `/sanctum` y `/up` (configurable en despliegue). |

### Backend `backend/.env.example`

Incluye, como mínimo, `APP_NAME=STADIO`, `APP_ENV=local`, `APP_KEY`, `APP_DEBUG=true`, `APP_URL`, `APP_TIMEZONE=Europe/Madrid`, `APP_LOCALE=es`, `APP_FALLBACK_LOCALE=es`, `DB_CONNECTION=mysql`, `DB_HOST=mysql`, `DB_PORT=3306`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `SESSION_DRIVER=database`, `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS`, `CORS_ALLOWED_ORIGINS`/configuración de CORS, `QUEUE_CONNECTION=database`, `CACHE_STORE=database`, `MAIL_MAILER=log`, `MAIL_HOST`/`MAIL_PORT`/`MAIL_USERNAME`/`MAIL_PASSWORD` vacíos o marcadores, `STRIPE_*` y `PUSH_*`/`FCM_*` vacíos, `LOG_CHANNEL=stack`, `LOG_LEVEL=debug`. Todos los secretos quedan vacíos en el ejemplo.

### Frontend `frontend/.env.example`

| Variable | Valor de desarrollo | Uso |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Base de peticiones del cliente API centralizado. |
| `VITE_PROXY_TARGET` | `http://localhost:8000` | Destino del proxy de Vite fuera de Compose. |

### Móvil `mobile/.env.example`

| Variable | Valor de desarrollo | Uso |
|---|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | `http://localhost:8000/api` | Base pública de la API para la fundación móvil. |

## Matriz de exposición

| Variable | Backend | Frontend | Móvil | Compose |
|---|---|---|---|---|
| `APP_KEY` y contraseñas de BD | Sí | No | No | Solo inyección en contenedores |
| `DB_*` | Sí | No | No | MySQL/backend |
| `SANCTUM_STATEFUL_DOMAINS`, `SESSION_DOMAIN` | Sí | No | No | Backend/entorno |
| `VITE_API_BASE_URL`, `VITE_PROXY_TARGET` | No | Sí | No | Frontend |
| `EXPO_PUBLIC_API_BASE_URL` | No | No | Sí | Documentado para desarrollo local |
| Secretos de correo, push y Stripe | Sí (vacíos en la fundación) | No | No | Backend únicamente |
