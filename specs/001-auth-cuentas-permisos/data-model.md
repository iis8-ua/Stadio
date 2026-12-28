# Data Model: Autenticación, cuentas y permisos (001)

## Alcance

Modelo relacional MySQL 8 para autenticación híbrida, cuentas de acceso, perfil, 2FA, tokens de acción, matriz de permisos, correos de acceso y auditoría. No se crean tablas de clientes, empleados, clases, reservas, pagos ni otros módulos; `client_id` y `employee_id` en `users` quedan reservados y nulos hasta las specs 003/004.

## Ampliación de `users` (tabla existente)

| Campo | Tipo | Reglas / notas |
|---|---|---|
| `id` | bigint unsigned PK | Existente. |
| `name` | string | Existente; obligatorio. |
| `email` | string unique | Existente; se normaliza a minúsculas; cambio requiere re-verificación. |
| `email_verified_at` | timestamp nullable | Existente; se pone a `null` al cambiar email. |
| `password` | string | Existente; siempre hash (cast `hashed`); nullable solo mientras cuenta pendiente? En la práctica se guarda hash de contraseña aleatoria no utilizable hasta activación. |
| `remember_token` | string nullable | Existente. |
| `role` | string / enum | `client`, `trainer`, `admin`, `reception`, `maintenance`; obligatorio; por defecto `client`. |
| `status` | string / enum | `pending_activation`, `active`, `disabled`; por defecto `pending_activation` para altas; bloquea login y tokens si no es `active`. |
| `active_profile` | string nullable | `personal`, `class_instructor`, `fitness_instructor`, `sports_monitor`; solo para rol `trainer`; debe pertenecer a sus perfiles. |
| `phone` | string nullable | Perfil; validación de formato español razonable. |
| `last_name` | string nullable | Apellidos; longitud limitada. |
| `sex` | string nullable | `Hombre` o `Mujer` según contrato `ProfileUpdateRequest`. |
| `birth_date` | date nullable | Perfil; fecha válida; protección RGPD. |
| `address` | string nullable | Dirección postal; longitud limitada. |
| `city` | string nullable | Ciudad; longitud limitada. |
| `postal_code` | string nullable | Código postal español; longitud limitada. |
| `goal` | string nullable | Perfil; longitud limitada. |
| `weight` | decimal(5,2) nullable | Perfil; > 0; dato de salud con protección RGPD. |
| `target_weight` | decimal(5,2) nullable | Perfil; > 0. |
| `frequency` | string nullable | Perfil; valor permitido. |
| `skills` | json nullable | Lista de competencias profesionales del perfil cuando corresponda; array de strings. |
| `certifications` | json nullable | Lista de certificaciones profesionales; array de strings. |
| `languages` | string nullable | Idiomas del perfil; texto validado. |
| `bio` | text nullable | Biografía profesional breve; longitud limitada. |
| `avatar_path` | string nullable | Ruta en Laravel Storage; no se almacena en base64; `UserSummary.avatarUrl` se deriva de esta ruta. |
| `preferences` | json nullable | `theme` (`light`/`dark`/`system`), `language` (`es`/`en`), `weightUnit` (`kg`/`lb`), `notifications` (`email`, `push`, `inApp` booleanos). Defaults controlados en modelo/servicio. |
| `two_factor_secret` | text nullable | Cifrado con cast `encrypted`; nunca se devuelve en recursos. |
| `two_factor_recovery_codes` | text nullable | Cifrado con cast `encrypted`; códigos de recuperación de un solo uso (se consumen y actualizan). |
| `two_factor_confirmed_at` | timestamp nullable | No nulo indica 2FA activa. |
| `last_login_at` | timestamp nullable | Último acceso correcto. |
| `client_id` | bigint unsigned nullable index | Reservado para vínculo con cliente en spec 003; sin FK hasta que exista la tabla. |
| `employee_id` | bigint unsigned nullable index | Reservado para vínculo con empleado en spec 004; sin FK hasta que exista la tabla. |
| `created_at`, `updated_at` | timestamps | Existentes. |

**Reglas de estado**:
- `pending_activation` → `active` mediante token de activación válido y contraseña conforme a la política.
- `active` → `disabled` por administración (spec posterior) o baja; cualquier estado distinto de `active` rechaza login, sesión y tokens.
- `email_verified_at` no nulo indica correo verificado; cambios de correo lo reinician a `null`.
- `joinedAt` de `UserSummary` deriva de `created_at`; no requiere columna adicional.

## `user_profiles`

- **Propósito**: perfiles docentes asignados a un usuario de personal (relación 1:N).
- **Campos**: `id`, `user_id` (FK `users.id`, cascade), `profile` (enum `personal`, `class_instructor`, `fitness_instructor`, `sports_monitor`), `created_at`, `updated_at`.
- **Restricciones**: `unique(user_id, profile)`; solo usuarios con rol `trainer` pueden tener perfiles; `active_profile` del usuario debe existir en sus filas.
- **Uso**: `UserSummary.trainerProfiles`, validación de `PATCH /me/active-profile` y resolución de permisos efectivos por perfil activo.

## `role_permissions`

- **Propósito**: matriz configurable de permisos por rol/perfil del sistema.
- **Campos**: `id`, `role` (string único; valores iniciales `admin`, `reception`, `maintenance`, `trainer`, `class_instructor`, `fitness_instructor`, `sports_monitor`, `client`), `permissions` (json array de strings con IDs de permiso del mockup), `created_at`, `updated_at`.
- **Seeder**: `RolePermissionSeeder` con la matriz por defecto tomada de `mockup/v4/src/features/settings/rolePermissions.ts`; no crea usuarios.
- **Reglas**: `GET /settings/roles` devuelve todas; `PUT` reemplaza la matriz validando formato y roles conocidos; los permisos críticos de administración (`configuracion.ver`, `config.editar`, `roles.gestionar` y el conjunto completo de admin) no pueden eliminarse; cambios auditados.

## `account_action_tokens`

- **Propósito**: tokens de un solo uso y caducidad para activación de cuenta, recuperación de contraseña y verificación de correo.
- **Campos**: `id`, `user_id` (FK `users.id`, cascade), `type` (enum `activation`, `password_reset`, `email_verification`), `token_hash` (string 64 único; SHA-256 del token), `expires_at` (timestamp indexado), `used_at` (timestamp nullable), `created_at`, `updated_at`.
- **Reglas**: el token en claro solo viaja en el correo; en BD solo hash. Caducidad por defecto: 24 h activación/verificación, 60 min recuperación. Al usarlo se marca `used_at` y se invalida para reutilización; al regenerar se invalida el anterior activo del mismo tipo/usuario.
- **Limpieza**: tokens caducados/usados pueden purgarse por scheduler o al generar nuevos.

## `two_factor_challenges`

- **Propósito**: desafío temporal intermedio del login 2FA (web o token móvil).
- **Campos**: `id`, `user_id` (FK `users.id`, cascade), `token_hash` (string 64 único), `context` (enum `web`, `token`), `device_name` (string nullable, solo contexto token), `expires_at` (timestamp indexado), `consumed_at` (timestamp nullable), `attempts` (unsigned tinyint default 0), `created_at`, `updated_at`.
- **Reglas**: caducidad 5 min; consumo único; máximo 5 intentos fallidos antes de invalidar; un desafío válido solo completa la sesión o token del contexto correspondiente; no sustituye la comprobación de estado `active` del usuario.

## `account_emails`

- **Propósito**: registro consultable de correos de acceso enviados/reenviados para cuentas.
- **Campos**: `id`, `user_id` (FK `users.id`, cascade), `recipient_email` (string), `type` (enum `access`, `resend_access`), `subject` (string), `body_preview` (text; cuerpo con enlace/plantilla sin contraseña ni token vivo en claro), `created_by` (FK `users.id` nullable, `nullOnDelete`), `sent_at` (timestamp nullable), `created_at`, `updated_at`.
- **Reglas**: no almacena contraseñas en claro ni tokens vivos; el reenvío crea un nuevo registro y regenera token; solo usuarios con permiso de gestión de cuentas pueden consultar/reenviar; no hay endpoint público.

## `audit_logs`

- **Propósito**: traza estructurada de eventos sensibles de seguridad para FR-036 y futura UI de auditoría (spec 018).
- **Campos**: `id`, `user_id` (FK `users.id` nullable, `nullOnDelete`), `action` (string indexado), `entity_type` (string nullable), `entity_id` (string nullable), `details` (json nullable; sin secretos), `ip_address` (string 45 nullable), `created_at`, `updated_at`.
- **Eventos**: alta de cuenta, correo de acceso enviado/reenviado, inicio/cierre de sesión relevante, cambio/restablecimiento de contraseña, verificación de correo, setup/confirmación/desactivación 2FA, cambio de perfil activo, cambio de perfil/correo, cambio de matriz de roles/permisos.
- **Índices**: `(action, created_at)`, `(user_id, created_at)`.

## Relaciones

- `users` 1:N `user_profiles` (un empleado puede tener varios perfiles).
- `users` 1:N `account_action_tokens` (tokens de activación, recuperación y verificación).
- `users` 1:N `two_factor_challenges`.
- `users` 1:N `account_emails`; `account_emails.created_by` → usuario administrador/recepción que solicitó.
- `users` 1:N `audit_logs` (nullable para eventos del sistema).
- `role_permissions` es catálogo por clave `role` sin FK a `users`; el rol global del usuario y su perfil activo se resuelven contra esta matriz.

## Datos iniciales y seeders

- `RolePermissionSeeder` siembra la matriz por defecto de roles/permisos; `DatabaseSeeder` lo invoca.
- No se crean usuarios demo ni contraseñas en el seeder (se mantiene la regla de la spec 000). Las cuentas reales se crean mediante `AccountService` desde los flujos de specs 003/004 o pruebas.
- Las pruebas usan factories específicas con estados `pending_activation`, `active`, `disabled` y perfiles.

## Validaciones y reglas transversales

- Email único normalizado; contraseña mínimo 8 caracteres, mayúsculas, minúsculas y número; confirmación coincidente en activación/restablecimiento/cambio.
- Preferencias con valores enum permitidos; notificaciones booleanas.
- Avatar JPG/PNG/WebP ≤ 2 MB; ruta segura en Storage; eliminación limpia.
- Datos de salud/medidas (`weight`, `target_weight`, `goal`, `birth_date`) con acceso restringido al propio usuario/roles autorizados y sin logs; minimización RGPD.
- No se devuelven en respuestas `password`, `remember_token`, secretos 2FA, hashes de tokens ni `token_hash`.
