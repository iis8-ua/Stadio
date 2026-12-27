# Quickstart de validación: Autenticación, cuentas y permisos (001)

Guía para validar la spec 001 de extremo a extremo sin leer código. Los contratos están en [`contracts/`](./contracts/), el modelo en [`data-model.md`](./data-model.md) y las decisiones en [`research.md`](./research.md).

## Requisitos previos

- Entorno de la spec 000 funcionando: `./scripts/dev.sh` levanta backend, web, MySQL, Nginx, worker y scheduler.
- Node 24 LTS y dependencias instaladas en `frontend/` y `mobile/` (`npm --prefix frontend ci`, `npm --prefix mobile ci`).
- El contrato `docs/api/openapi.yaml` actualizado con la ampliación 2FA (dos pasos) y tipos regenerados.

## 1. Validar contrato, tipos y calidad base

```bash
npm --prefix frontend run api:lint
npm --prefix frontend run api:check
./scripts/quality.sh
```

**Resultado esperado**: Redocly valida el contrato actualizado sin errores, los tipos de `frontend/src/api/schema.d.ts` coinciden con la generación y `quality.sh` termina con éxito (Pint, PHPUnit en `stadio_test`, lint/tipos/tests/build web y lint/tipos móvil).

**Prueba negativa**: introduce un error en el contrato o desactualiza `schema.d.ts`; `api:lint`/`api:check` deben fallar con código distinto de 0. Restaura el estado correcto.

## 2. Validar backend con pruebas automatizadas

```bash
docker compose exec -T backend php artisan test
```

**Resultado esperado**: pasan las pruebas de:
- Login web, credenciales inválidas genéricas, cuenta pendiente/desactivada, logout y expiración por inactividad.
- 2FA: desafío temporal, verificación TOTP/código de recuperación, caducidad, consumo único, intentos fallidos, 2FA obligatoria en administración y protección de permisos críticos.
- `/auth/token` Bearer: emisión con `deviceName`, ability mínima, caducidad, uso en `/me` y revocación en logout; token caducado/revocado rechazado.
- Recuperación, restablecimiento, activación y verificación por correo: tokens válidos, caducados, reutilizados e inválidos; respuestas genéricas y rate limiting.
- Perfil, cambio de contraseña, avatar (formatos/tamaño), preferencias y cambio de perfil activo.
- Matriz de roles/permisos: GET/PUT solo admin, persistencia, protección de críticos, efectos en peticiones de usuarios afectados y auditoría.
- Servicio de cuentas: alta sin autorregistro, asignación de rol/perfiles, correo de acceso registrado sin contraseña ni token vivo en claro, reenvío y permisos.
- Auditoría de eventos sensibles sin secretos.

## 3. Validar flujos web manualmente

1. Arranca el entorno con `./scripts/dev.sh` y abre `http://localhost:5173`.
2. Comprueba que la pantalla de login es la del `mockup/v4` en español, con modo claro/oscuro, responsive 390–1440 y sin atajos/usuarios demo.
3. Inicia sesión con una cuenta de cliente activada: debe redirigir al portal de cliente. Intenta abrir una URL de otro rol y comprueba que se bloquea.
4. Cierra sesión y comprueba que las rutas protegidas vuelven a exigir autenticación.
5. Prueba recuperación de contraseña (respuesta genérica exista o no el correo; en desarrollo revisa `docker compose logs -f backend` o Mailpit/log para el enlace), restablece la contraseña y accede con la nueva.
6. Con una cuenta de administración activa con 2FA obligatoria: introduce credenciales, comprueba que no entra sin segundo factor, completa el código TOTP o un código de recuperación y accede al panel. Configura/confirma 2FA y verifica códigos de recuperación de un solo uso.
7. En perfil: edita datos, sube y quita avatar, cambia preferencias (tema/idioma/unidad), cambia contraseña y comprueba estados de error/validación. Como cliente, solicita y completa verificación de correo; cambia el correo y comprueba que vuelve a no verificado.
8. Con un empleado con varios perfiles, cambia el perfil activo desde la cabecera y comprueba que menú/rutas se actualizan; intenta activar un perfil no asignado y comprueba el rechazo.
9. Como administración con 2FA, consulta y modifica un permiso configurable en Roles y permisos; comprueba que el usuario afectado ve el cambio, que un permiso crítico de admin no puede quedar sin control y que el cambio queda en auditoría (tabla/registro backend; UI de auditoría en spec 018).
10. Verifica que no hay tokens en `localStorage` ni datos de dominio; solo la preferencia visual de tema puede persistirse localmente.

> **Alta de clientes/empleados**: la creación de fichas completas y sus pantallas pertenece a las specs 003/004. En la 001 se valida el servicio de cuentas y el flujo de activación mediante pruebas backend y el enlace de correo; no debe existir pantalla pública de autorregistro.

## 4. Validar tokens Bearer (API móvil/backend)

```bash
curl -sS -X POST http://localhost:8000/auth/token \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json' \
  -d '{"email":"admin@ejemplo.test","password":"...","deviceName":"CI-Prueba"}'
```

**Resultado esperado**: `201` con `AuthSession` y `token` (o `202` con `TwoFactorChallenge` si la cuenta requiere 2FA, completando después `POST /auth/2fa/verify`). Usar el token en `Authorization: Bearer <token>` contra `GET /me` devuelve `200`; tras `POST /auth/logout` el mismo token devuelve `401`. No usar cuentas demo: crear las cuentas de prueba con el servicio/factorías en el entorno de pruebas.

## 5. Validar paridad con `mockup/v4`

1. Compara lado a lado login, recuperación, perfil, 2FA y roles/permisos con `mockup/v4` en claro/oscuro y 390/1440 px: estructura, textos, botones, modales, badges, estados y navegación deben coincidir.
2. Comprueba que no hay imports desde `mockup/v4/src/data/*`, ni usuarios/credenciales demo, ni almacenes `localStorage` de dominio en `frontend/src`.
3. Ejecuta los tests de frontend portados: componentes/páginas, `AuthProvider`, guardas de rol/perfil, formularios, errores 401/419/422/403 y cambio de tema.

## 6. Comprobar límites de alcance

- No existen endpoints nuevos de `/clients`, `/employees`, `/settings/security` ni `/security/sessions*` en esta spec.
- No hay pantallas de módulos de otras specs conectadas a datos mock.
- `docs/api/openapi.yaml` solo cambió con la ampliación 2FA/TooManyRequests acordada y fue validado con Redocly.
- No hay contraseñas, tokens ni secretos en claro en base de datos, logs, respuestas o correo registrado.
- No hay comentarios en archivos nuevos.
