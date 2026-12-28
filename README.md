# STADIO

Aplicación web y móvil de gestión integral de un gimnasio (TFG). Incluye la **fundación técnica** del proyecto (spec 000) —backend Laravel, frontend React, esqueleto móvil Expo, Docker Compose, contrato OpenAPI e integración continua— y el módulo de **autenticación, cuentas, perfiles, 2FA y permisos** (spec 001). Los módulos de negocio restantes pertenecen a las specs 002–020.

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

## Autenticación, cuentas y permisos (spec 001)

### Sesión web, logout e inactividad

- Login web en `POST /api/auth/login` con cookie de sesión Sanctum (`HttpOnly`, `SameSite=Lax` y `Secure` en producción), regeneración de sesión, protección CSRF y respuesta genérica ante credenciales incorrectas o cuentas inexistentes/pendientes/desactivadas.
- Tras iniciar sesión, cada rol se dirige a su espacio (`/client`, `/trainer`, `/admin`, `/maintenance`); las rutas y menús se filtran por rol, perfil activo y permisos efectivos.
- Logout en `POST /api/auth/logout` que invalida la sesión web o revoca el token Bearer actual, con registro en auditoría.
- La sesión web expira tras 30 minutos de inactividad por defecto (`SESSION_IDLE_TIMEOUT_MINUTES`); el frontend redirige a `/login` con aviso ante `401` y conserva los datos ya guardados.
- La web nunca guarda tokens Bearer ni datos de dominio en `localStorage`; solo puede persistirse la preferencia visual `stadio.theme`.

### Cuentas, activación y correos

- No existe autorregistro público. `AccountService` crea cuentas `pending_activation`, asigna rol/perfiles docentes, genera tokens de activación hasheados con caducidad y consumo único, registra el correo de acceso en `account_emails` y encola `AccountAccessNotification` con enlace a `/activate-account?token=...`.
- El reenvío invalida el token anterior y genera uno nuevo. Los endpoints `/clients` y `/employees` quedan para las specs 003/004, que consumirán este servicio.
- Recuperación y restablecimiento de contraseña: `POST /api/auth/forgot-password` (respuesta genérica `204`) y `POST /api/auth/reset-password` con token temporal en `/reset-password?token=...&email=...`; el correo nunca contiene contraseñas en claro.
- Verificación de correo: `POST /api/auth/verify-email` y `POST /api/auth/resend-verification` (cliente), con página `/verify-email`, aviso de correo pendiente en el perfil y re-verificación al cambiar de correo.
- Política de contraseñas configurable en `backend/config/security.php` (mínimo 8 caracteres, mayúsculas y minúsculas y número por defecto).

### Perfil, avatar y preferencias

- `GET/PATCH /api/me` devuelve y actualiza los datos personales ampliados del contrato; `PUT /api/me/password` cambia la contraseña actual con política y confirmación.
- `GET/PATCH /api/me/preferences` persiste tema, idioma, unidad de peso y notificaciones.
- `POST/DELETE /api/me/avatar` gestiona avatares JPG/PNG/WebP de hasta 2 MB en almacenamiento Laravel; si no hay avatar se muestran iniciales.
- Páginas web de perfil por rol en `/client/profile`, `/trainer/profile`, `/admin/profile` (incluye recepción) y `/maintenance/profile`, con edición, avatar, preferencias, verificación pendiente y cambio de contraseña.
- `PATCH /api/me/active-profile` permite al personal docente cambiar a un perfil asignado; el menú, las rutas y los permisos efectivos se actualizan.

### Verificación en dos pasos (administración)

- 2FA TOTP con `pragmarx/google2fa` obligatoria para administración cuando está configurada la política (`TWO_FACTOR_REQUIRED_FOR_ADMIN=true`).
- `POST /api/auth/login` y `POST /api/auth/token` devuelven `202` con `TwoFactorChallenge` cuando la cuenta requiere segundo factor; `POST /api/auth/2fa/verify` valida TOTP o código de recuperación de un solo uso y crea la sesión web o el token Bearer.
- Si la política exige 2FA a administración, una cuenta de administración sin 2FA confirmada queda confinada al flujo de configuración (`/admin/settings`); el panel y el resto de endpoints protegidos permanecen bloqueados hasta confirmar la 2FA.
- Desafíos con caducidad, consumo único y límite de intentos; secretos cifrados y códigos de recuperación hasheados/cifrados.
- `POST /api/me/2fa/setup`, `POST /api/me/2fa/confirm`, `POST /api/me/2fa/recovery-codes` y `DELETE /api/me/2fa` gestionan la configuración desde la pestaña Seguridad de `/admin/settings`; regenerar códigos invalida los anteriores y la desactivación se bloquea si la política la exige para administración.

### Roles, permisos y auditoría

- Matriz editable en `GET/PUT /api/settings/roles` solo para administración, protegida por el permiso `roles.gestionar` y con bloqueo de retirada de permisos críticos de administración.
- La UI `/admin/settings#roles` muestra la matriz del mockup, permite editar permisos, restaurar valores por defecto y refleja errores de API.
- Cambios sensibles —altas, correos, login/logout, contraseñas, perfil, correo, avatar, preferencias, perfil activo, 2FA y matriz de permisos— se registran en `audit_logs` sin secretos.
- Rate limiting en login, recuperación, restablecimiento, activación, verificación, 2FA y emisión de tokens.

### Tokens Bearer para móvil/API

- `POST /api/auth/token` con `email`, `password` y `deviceName` emite un token Sanctum de ability mínima `api:access` y caducidad de 30 días por defecto (`SANCTUM_EXPIRATION_MINUTES`), o un desafío `202` si la cuenta requiere 2FA.
- `Authorization: Bearer <token>` funciona sobre la API protegida; `POST /api/auth/logout` revoca el token actual y los tokens revocados, caducados o manipulados se rechazan con `401`.
- La app móvil solo usa este flujo; sus pantallas completas pertenecen a la spec 020.

### Paridad con `mockup/v4`

- El frontend web porta la línea visual, estructura, textos, modales y estilos de `mockup/v4` para login, recuperación, activación, verificación, perfil, 2FA, seguridad y roles/permisos, sin usuarios demo, atajos de acceso ni datos mock.
- Rutas públicas: `/login`, `/activate-account`, `/reset-password`, `/verify-email`. Rutas protegidas por rol y perfil bajo `/client`, `/trainer`, `/admin` y `/maintenance`; configuración administrativa en `/admin/settings`.
- Los datos se obtienen siempre de la API real; los stores locales de dominio de `mockup/v4/src/data/*` no se importan ni se replican.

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
- `docker compose exec -T backend php artisan test`: ejecuta la suite backend contra el entorno Docker.
- Guía completa de validación de la spec 001: [`specs/001-auth-cuentas-permisos/quickstart.md`](specs/001-auth-cuentas-permisos/quickstart.md).

```bash
npm --prefix frontend run api:lint
npm --prefix frontend run api:types
npm --prefix frontend run api:check
./scripts/quality.sh
docker compose exec -T backend php artisan test
```

Para inicializar la matriz de roles/permisos en el entorno de desarrollo (sin crear usuarios demo):

```bash
docker compose exec -T backend php artisan db:seed --force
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

Expo arranca la pantalla inicial de STADIO en español. La URL base de la API se configura con `EXPO_PUBLIC_API_BASE_URL` en `mobile/.env` o en el entorno. El backend ya expone `/api/auth/token`, `/api/auth/2fa/verify` y `/api/auth/logout` para el futuro flujo móvil; las pantallas, push, pagos y módulos funcionales de la app pertenecen a la spec 020.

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

## Alcance actual

- Implementado: fundación técnica (spec 000) y autenticación, cuentas/activación, recuperación de contraseña, perfil/avatar/preferencias, verificación de correo, 2FA, roles/permisos y backend Bearer (spec 001).
- `docs/api/openapi.yaml` es la fuente de verdad y se ha ampliado para 2FA, permisos efectivos y campos de perfil; `frontend/src/api/schema.d.ts` debe permanecer sincronizado.
- Salud operativa en `/up`, fuera de OpenAPI.
- Pendiente para specs posteriores: CRUD y pantallas de `/clients` y `/employees` (003/004), módulos de negocio (clases, reservas, etc.), configuración avanzada de seguridad/auditoría (018) y pantallas completas de la app móvil (020). No existen endpoints de `/clients`, `/employees`, `/settings/security` ni `/security/sessions*` en esta spec.

## Convenciones de trabajo

- El proyecto es de desarrollo individual y sigue un Git Flow simplificado (`main`, `develop`, `feature/*`, `release/*`, `hotfix/*`).
- Los commits siguen Conventional Commits sin alcance entre paréntesis: `tipo: descripción` (por ejemplo `chore: crear estructura del monorepo`), con descripción en español de España, imperativo y minúscula.
- Al implementar una spec, se completa una historia de usuario —o un checkpoint de base/cierre—, se ejecutan sus pruebas, se resume lo hecho y se espera a que el usuario lo revise y cree el commit antes de continuar con la siguiente historia o checkpoint.
