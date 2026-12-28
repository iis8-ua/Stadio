# Contrato de API: autenticación, cuentas y perfil

Fuente de verdad: `docs/api/openapi.yaml`. Esta spec **amplía primero** el contrato para el flujo 2FA y después implementa los endpoints. Todas las operaciones existentes deben conservar su forma actual; las respuestas de error usan `Error` (`message`, `code`, `errors`).

## Ampliación OpenAPI propuesta (antes de implementar 2FA)

### Nuevos esquemas

- `TwoFactorChallenge`:
  - `challengeToken`: string, obligatorio.
  - `expiresAt`: string `date-time`, obligatorio.
  - `methods`: array de `totp` | `recovery_code`, opcional (por defecto ambos).
- `TwoFactorVerifyRequest`:
  - `challengeToken`: string, obligatorio.
  - `code`: string, obligatorio (código TOTP de 6 dígitos o código de recuperación).
- Respuesta común `TooManyRequests` (`429`): `Error` con `message` y `code: "TOO_MANY_REQUESTS"`.

### Cambios en operaciones

| Operación | Cambio |
|---|---|
| `POST /auth/login` | Respuesta adicional `202` con `TwoFactorChallenge` cuando la cuenta de administración requiere 2FA; si no, `200` `AuthSession`. Errores `422` y `429`. |
| `POST /auth/token` | Respuesta adicional `202` con `TwoFactorChallenge` cuando requiere 2FA; si no, `201` `AuthSession` con `token`. Errores `422` y `429`. |
| `POST /auth/2fa/verify` | Nueva operación pública (`security: []`); cuerpo `TwoFactorVerifyRequest`; respuesta `200` `AuthSession` (con `token` si el desafío procede de `/auth/token`); errores `401`, `422`, `429`. |

Validación obligatoria antes de implementar: `npm --prefix frontend run api:lint`, `npm --prefix frontend run api:types` y `npm --prefix frontend run api:check` (sin deriva).

## Endpoints en alcance

### Sesión web y tokens

| Método y ruta | Seguridad | Comportamiento |
|---|---|---|
| `GET /sanctum/csrf-cookie` | Pública | Inicializa cookie CSRF (204) para escrituras de la SPA. |
| `POST /auth/login` | Pública | Valida email/contraseña, estado `active` y cuenta; aplica rate limit. Devuelve `AuthSession` o `202` `TwoFactorChallenge`; error genérico `422` sin revelar si el correo existe. |
| `POST /auth/2fa/verify` | Pública | Verifica desafío temporal y código TOTP/recuperación; consume desafío; crea sesión web o token según contexto. |
| `POST /auth/token` | Pública | Login para móvil/API; valida `deviceName`; devuelve `201` `AuthSession` con token Bearer de ability `api:access` y caducidad configurable (30 días por defecto) o `202` desafío. |
| `POST /auth/logout` | `cookieAuth` o `bearerAuth` | Invalida sesión web activa o revoca el token Bearer actual; `204`. |

### Recuperación, activación y verificación

| Método y ruta | Seguridad | Comportamiento |
|---|---|---|
| `POST /auth/forgot-password` | Pública | Siempre `204` (exista o no la cuenta); si existe, crea token `password_reset` y envía correo encolado con enlace; rate limit. |
| `POST /auth/reset-password` | Pública | Valida email, token `password_reset` de un solo uso/caducidad y política de contraseña (`password` + `passwordConfirmation`); `204` o `422`; no revela contraseñas. |
| `POST /auth/activate-account` | Pública | Valida token `activation` de un solo uso/caducidad, contraseña y confirmación; activa cuenta (`pending_activation` → `active`); `204` o `422`. |
| `POST /auth/verify-email` | Pública | Valida token `email_verification` de un solo uso/caducidad; marca `email_verified_at`; `204` o `422`. |
| `POST /auth/resend-verification` | `cookieAuth` o `bearerAuth` (cliente) | Reenvía verificación si el correo no está verificado; `204`; rate limit. Solo rol cliente según contrato. |

### Perfil y preferencias

| Método y ruta | Seguridad | Comportamiento |
|---|---|---|
| `GET /me` | Autenticado | Devuelve `UserSummary`: `id`, `email`, `name`, `lastName`, `role`, `clientId`, `employeeId`, `trainerProfiles`, `activeProfile`, `permissions`, datos de perfil del usuario (`phone`, `sex`, `birthDate`, `address`, `city`, `postalCode`, `goal`, `weight`, `targetWeight`, `frequency`, `skills`, `certifications`, `languages`, `bio`), `emailVerified`, `twoFactorEnabled`, `avatarUrl` y `joinedAt`. Nunca devuelve datos sensibles. |
| `PATCH /me` | Autenticado | Actualiza campos permitidos de `ProfileUpdateRequest` ampliado (`lastName`, `name`, `email`, `phone`, `sex`, `birthDate`, `address`, `city`, `postalCode`, `goal`, `weight`, `targetWeight`, `frequency`, `skills`, `certifications`, `languages`, `bio`); valida email único; si cambia email → `email_verified_at=null` y nueva verificación; devuelve `UserSummary` con `avatarUrl` y `joinedAt`. |
| `PUT /me/password` | Autenticado | Valida contraseña actual, nueva y confirmación; aplica política; `200` con cuerpo `Error` (`message`) o `422`; no registra contraseñas. |
| `POST /me/avatar` | Autenticado | Multipart `file` JPG/PNG/WebP ≤ 2 MB; guarda en Storage; devuelve `AvatarResponse.avatarUrl`; `422` si inválido. |
| `DELETE /me/avatar` | Autenticado | Elimina avatar y referencia; `204`. |
| `GET /me/preferences` | Autenticado | Devuelve `Preferences` del usuario con valores por defecto. |
| `PATCH /me/preferences` | Autenticado | Valida y guarda `theme`, `language`, `weightUnit`, `notifications`; devuelve `Preferences`. |
| `PATCH /me/active-profile` | `trainer` | Valida perfil asignado; actualiza `active_profile`; devuelve `AuthSession`; `403`/`422` si no pertenece. |

### 2FA (administración)

| Método y ruta | Seguridad | Comportamiento |
|---|---|---|
| `POST /me/2fa/setup` | Admin autenticado | Genera secreto TOTP y códigos de recuperación cifrados; devuelve `TwoFactorSetup` (`secret`, `otpauthUrl`, `recoveryCodes`) sin activar hasta confirmar. |
| `POST /me/2fa/confirm` | Admin autenticado | Valida `code` contra el secreto pendiente; marca `two_factor_confirmed_at`; `204`; `422` si inválido. |
| `POST /me/2fa/recovery-codes` | Admin autenticado con 2FA | Regenera códigos de recuperación e invalida los anteriores; devuelve `TwoFactorRecoveryCodes`; auditado. |
| `DELETE /me/2fa` | Admin autenticado | Desactiva 2FA solo si la política vigente lo permite; por defecto denegado para administración si `two_factor_required_for_admin=true`; `204` o `403`/`422`; auditado. |

Si la política exige 2FA a administración, las cuentas de administración sin segundo factor confirmado solo pueden usar `/me`, `/auth/logout`, `/me/2fa/setup` y `/me/2fa/confirm`; el resto de endpoints protegidos responden `403 TWO_FACTOR_SETUP_REQUIRED` y `/auth/token` rechaza la emisión hasta completar la configuración.

### Matriz de roles y permisos

| Método y ruta | Seguridad | Comportamiento |
|---|---|---|
| `GET /settings/roles` | Admin | Devuelve `RolePermissions[]` con la matriz actual. |
| `PUT /settings/roles` | Admin | Valida y guarda `RolePermissionsUpdateRequest`; protege permisos críticos de admin; devuelve matriz actualizada; audita. `403` no admin, `422` inválido. |

## Reglas de error y seguridad

- Errores JSON en español con forma `Error`; `401` no autenticado, `403` sin permiso, `404` recurso inexistente, `422` validación/credenciales/2FA, `429` rate limit.
- `login` inválido no revela si el correo existe; `forgot-password` siempre `204`.
- `401` en frontend redirige a login; `419` refresca CSRF y reintenta una vez; `422` se mapea a campos; `403` muestra acceso denegado.
- La cookie de sesión web es `HttpOnly`, `SameSite=Lax` y `Secure` en producción; no se guardan tokens Bearer en `localStorage`.
- Los Bearer tokens usan `Authorization: Bearer <token>`; `auth:sanctum` acepta ambos esquemas; CSRF solo aplica a sesiones con cookie.

## Fuera de contrato de esta spec

- `/clients` y `/employees` (specs 003/004): consumirán `AccountService` y los endpoints de reenvío de correo de acceso ya previstos en OpenAPI; no se implementan en la 001.
- `/settings/security` y `/security/sessions*` (spec 018): la configuración de seguridad y listado de sesiones activas se implementan allí; en la 001 se usan los valores por defecto de `config/security.php`.
