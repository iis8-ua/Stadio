# Research: Autenticación, cuentas y permisos (001)

## Contexto

La spec 001 construye sobre la fundación técnica de la spec 000 (Laravel 13/PHP 8.3/MySQL 8, Sanctum híbrido base, React 19/TypeScript/Vite/Tailwind, Docker Compose, Redocly/openapi-typescript y CI). La constitución v1.5.0 exige paridad fiel con `mockup/v4` en el frontend, código sin comentarios, contrato OpenAPI como fuente de verdad y parada por tarea con revisión y commit del usuario.

## Decisiones

### D-01: Flujo 2FA en dos pasos con ampliación previa del contrato OpenAPI

- **Decision**: Actualizar primero `docs/api/openapi.yaml` para añadir:
  - respuesta `202` con esquema `TwoFactorChallenge` (`challengeToken` string, `expiresAt` date-time) en `POST /auth/login` y `POST /auth/token` cuando la cuenta requiera segundo factor;
  - operación pública `POST /auth/2fa/verify` con cuerpo `TwoFactorVerifyRequest` (`challengeToken`, `code`) que devuelve `200` con `AuthSession` y errores `401`, `422` y `429`;
  - respuesta común `429 TooManyRequests` con esquema `Error` en operaciones sensibles.
  Validar con Redocly y regenerar `frontend/src/api/schema.d.ts` con el script npm `api:types` antes de backend/web.
- **Rationale**: clarificación aprobada; evita reenviar la contraseña en el segundo paso, mantiene contrato explícito para web y móvil y respeta el enfoque spec-first. El desafío temporal tendrá caducidad corta (5 minutos), consumo único y límite de intentos.
- **Alternatives considered**: añadir código opcional a `/auth/login` y reintentar con credenciales (menos seguro y menos claro en contrato); dejar 2FA solo en ajustes (incumple RF-08 en el acceso).

### D-02: TOTP con `pragmarx/google2fa` y secreto/códigos cifrados

- **Decision**: Añadir `pragmarx/google2fa` para generar y verificar códigos TOTP. Guardar secreto y códigos de recuperación cifrados en `users` mediante casts `encrypted`; los códigos de recuperación se emiten una vez, se almacenan como hashes o cifrados y se consumen de uno en uno. `TwoFactorService` encapsula setup, confirmación, verificación de desafío y desactivación.
- **Rationale**: es la librería TOTP usada habitualmente por Laravel/Fortify; evita registrar todas las rutas y vistas web de Fortify que no necesitamos en una API REST. Cumple TOTP obligatorio para administración y permite pruebas deterministas con códigos calculados.
- **Alternatives considered**: instalar Laravel Fortify completo (rutas/views extra y acoplamiento); 2FA por correo (no cumple TOTP ni el mockup de códigos de recuperación); librería externa de pago (innecesaria).

### D-03: Sesión web, CSRF e inactividad

- **Decision**: Mantener cookie de sesión Sanctum `HttpOnly`, `SameSite=Lax`, `Secure` en producción y CSRF (`/sanctum/csrf-cookie` + `X-XSRF-TOKEN`). Añadir middleware `EnforceSessionTimeout` que registra la última actividad autenticada en sesión y expira tras `security.session_timeout_minutes` (30 por defecto, configurable por entorno/configuración). `SESSION_DRIVER=database` existente. El frontend ante 401 redirige a login, ante 419 refresca CSRF y reintenta una vez, y muestra aviso de sesión expirada sin perder cambios guardados.
- **Rationale**: cumple RF-07 y la arquitectura de autenticación híbrida; el valor de 30 minutos coincide con el mockup y queda configurable para la spec 018.
- **Alternatives considered**: expiración solo en cliente (insegura, no protege API); timeout fijo no configurable (incumple RF-07); JWT (descartado por constitución).

### D-04: Tokens Bearer con abilities mínimas y revocación

- **Decision**: `/auth/token` valida credenciales (y 2FA si procede), crea un token Sanctum con ability mínima `api:access`, nombre de dispositivo (`deviceName`) y caducidad configurable de 30 días por defecto (`SANCTUM_EXPIRATION_MINUTES=43200`). `/auth/logout` revoca el token Bearer actual o invalida la sesión web según el esquema usado. Las rutas protegidas usan `auth:sanctum` y autorización por rol/perfil/permisos; nunca se aceptan tokens en `localStorage` desde la web.
- **Rationale**: cumple RF-08/FR-009/FR-010 y prepara la spec 020 sin implementar su UI; abilities mínimas reducen privilegios y la caducidad/revocación son verificables.
- **Alternatives considered**: tokens sin caducidad (incumple); abilities amplias por rol (duplica autorización y eleva privilegios); almacenar token en cookie para móvil (innecesario).

### D-05: Servicio de cuentas y correos de acceso en la 001

- **Decision**: Implementar `AccountService` y `AccountAccessNotification`/Mailable encolado: alta de cuenta de acceso con rol/perfiles iniciales, estado `pending_activation`, token de activación hasheado con caducidad y consumo único, registro en `account_emails` (destinatario, tipo, asunto, cuerpo con enlace enmascarado/plantilla sin contraseña ni token vivo en claro, estado, fecha) y `resendAccessEmail` que regenera token y registra un nuevo envío. Los endpoints `/clients` y `/employees` y las pantallas de ficha completa pertenecen a specs 003/004 y consumirán este servicio.
- **Rationale**: clarificación aprobada; evita duplicar CRUD de clientes/empleados y mantiene la 001 centrada en autenticación/cuentas. El correo real incluye el enlace de activación con el token; el registro consultable no expone tokens vivos ni contraseñas.
- **Alternatives considered**: implementar `/clients` y `/employees` en 001 (duplica specs 003/004); contraseña temporal en el correo como el mockup (prohibido por la spec); solo generar token sin registrar correo (incumple RF-10).

### D-06: Matriz de roles y permisos basada en el mockup

- **Decision**: Sembrar `role_permissions` con los roles/permisos de `mockup/v4/src/features/settings/rolePermissions.ts`: `admin`, `reception`, `maintenance`, `trainer`, `class_instructor`, `fitness_instructor`, `sports_monitor`, `client`. Los permisos usan los identificadores del mockup (`dashboard.ver`, `clientes.ver`, `roles.gestionar`, etc.). `PermissionService` combina rol global y perfil activo; `GET/PUT /settings/roles` devuelve/actualiza la matriz (`RolePermissions`); los permisos críticos de administración se protegen y los cambios se auditan. Los cambios se aplican dinámicamente en peticiones posteriores.
- **Rationale**: conserva exactamente las etiquetas/matriz que el mockup muestra en `RolesPermissions`, satisface RF-14 y la autorización efectiva de RF-13, y permite que los módulos posteriores consulten los mismos identificadores.
- **Alternatives considered**: permisos inventados distintos al mockup (rompe paridad visual/textual); solo middleware por rol (incumple RF-14 y permisos configurables); RBAC externo (complejidad innecesaria).

### D-07: Portado fiel de `mockup/v4` y sustitución de datos mock por API

- **Decision**: Portar a `frontend/src` los componentes, hooks, tipos y páginas del mockup necesarios para la 001 manteniendo markup, clases Tailwind, textos, modales, estados, iconos y estructura: `Logo`, `Modal`, `Confirmation`, `Button`, `Card`, `Input`, `Badge`, `ToggleSwitch`, `Avatar`, `AvatarUpload`, `ProfileView`, `ProfileMenu`, `ProfilePreferencesCard`, `SecuritySettings` (parte 2FA), `RolesPermissions`, `ToastProvider`/`useToast`, `useTheme`, `LoginPage`, páginas de perfil por rol y `AdminSettings` con las pestañas de seguridad/roles de esta spec. Se eliminan `mockup/v4/src/data/*`, `accountsStore`, `accountEmails`, `securitySettings`/`preferences`/`rolePermissions` como stores locales y los accesos rápidos/demo de `LoginPage`; en su lugar se crean servicios API y hooks (`features/auth`, `features/profile`, `features/settings`) sobre `apiRequest` y tipos OpenAPI. `AuthProvider` hidrata con `GET /me`; `RequireRole`/`RequireProfile` se portan con su lógica visual; las rutas de módulos aún no implementados no enlazan desde el menú hasta su spec. El mapeo exacto está en `contracts/ui-parity.md`.
- **Rationale**: cumple el principio IX de la constitución y la clarificación de paridad total; reutilizar el código del mockup reduce diferencias visuales y de interacción y acelera las specs siguientes.
- **Alternatives considered**: mantener primitivas simplificadas de la fundación (incumple paridad); copiar el mockup completo con datos mock (incumple backend como autoridad); rediseñar componentes (prohibido).

### D-08: Perfil, avatar, preferencias y protección de datos

- **Decision**: Ampliar `users` con datos de perfil del contrato y del mockup (`last_name`, `phone`, `sex`, `birth_date`, `address`, `city`, `postal_code`, `goal`, `weight`, `target_weight`, `frequency`, `skills`, `certifications`, `languages`, `bio`, `avatar_path`, `preferences` JSON) y estados de cuenta; `UserSummary` incluye `avatarUrl` y `joinedAt` derivado de `created_at`. Avatar validado en backend (JPG/PNG/WebP ≤2 MB) y almacenado en Laravel Storage, `POST /me/avatar` devuelve `avatarUrl`, `DELETE` lo elimina y la UI muestra iniciales si falta. Preferencias por usuario vía API; el tema puede persistirse localmente como preferencia visual permitida. Los datos de salud/medidas y peso se tratan con minimización, acceso restringido y sin exposición en logs. Email de cambio se re-verifica; validación única de email.
- **Rationale**: cumple FR-021 a FR-027, RGPD, el mockup de perfil/avatar/preferencias y evita data URLs locales como almacenamiento definitivo.
- **Alternatives considered**: guardar avatar en base64/localStorage (incumple Storage y RGPD); preferencias solo en localStorage (no sincroniza entre dispositivos ni cumple RF-06); validación solo cliente (insegura).

### D-09: Seguridad, rate limiting, auditoría y errores

- **Decision**: Aplicar rate limiting nombrado a login (`5/min` por email+IP con backoff), forgot/reset/activation/verification/2FA (`5/min` por IP/email), token (`10/min`), y respuestas `429` normalizadas. Endpoints sensibles devuelven `Error` español con `message`, `code`, `errors`; login inválido siempre `422` genérico sin enumeración. Hash de contraseñas con bcrypt/argon; tokens de acción hasheados (SHA-256) con caducidad y consumo único; respuestas de recursos nunca devuelven hashes, secretos 2FA ni tokens de acción. `AuditService` registra altas, reenvíos de acceso, cambios de contraseña, verificaciones, 2FA, cambio de perfil activo y cambios de roles/permisos con usuario/entidad/fecha/IP; logs de aplicación sin secretos. En desarrollo los correos usan `log`/Mailpit; en producción SMTP/Resend.
- **Rationale**: cumple RNF-05..RNF-12, FR-011 a FR-016, FR-036 y la arquitectura de seguridad; los mensajes y códigos son verificables en tests.
- **Alternatives considered**: limitar solo en frontend (eludible); guardar tokens en claro (riesgo); auditoría solo en logs de archivo (no consultable/estructurada para la spec 018).

### D-10: Estrategia de pruebas, calidad y flujo de implementación

- **Decision**: Backend PHPUnit feature/unitario con MySQL `stadio_test` (migraciones y RefreshDatabase por test), `Queue::fake()`/`Mail::fake()`/`Notification::fake()` para correos, time travel para caducidad de tokens/desafíos y tests de rate limiting/permisos/2FA. Frontend Vitest + Testing Library con `fetch` mockeado para AuthProvider/servicios/hooks, render de componentes/páginas portadas de `mockup/v4` (textos, estados, errores, tema, formularios) y paridad de estructura; sin tests de módulos ajenos. Validación Redocly y `api:check` antes de implementar y en `./scripts/quality.sh`/CI. Todo archivo nuevo sin comentarios. Cada tarea se implementa y se detiene para revisión y commit del usuario antes de continuar (constitución v1.4.0).
- **Rationale**: la constitución exige pruebas junto al desarrollo y contrato validado; la parada por tarea da control sobre el avance. El mock de `fetch` evita depender de servidores en tests unitarios de UI.
- **Alternatives considered**: solo tests manuales (incumple constitución); mocks de módulos complejos (fuera de alcance); commit automático por agente (prohibido por constitución vigente).

## Riesgos y mitigaciones

- **Cambio de contrato 2FA**: se documenta y valida primero; si el proceso de verificación necesita más campos, se amplía el contrato antes de tocar código y se regeneran tipos.
- **Doble flujo web/Bearer en 2FA**: `TwoFactorChallenge` guarda contexto (`web`/`token`) y la verificación devuelve `AuthSession` con sesión web o token según contexto; se prueba ambos caminos.
- **Paridad visual degradada**: checklist de archivos/componentes en `contracts/ui-parity.md` y pruebas de render/textos; revisión visual contra `mockup/v4` en `quickstart.md`.
- **Enumeración de cuentas**: respuestas constantes en login/recuperación y tiempos homogéneos; pruebas específicas.
- **Correos y tokens**: no se guardan tokens vivos ni contraseñas en registro; en dev se valida salida en log/Mailpit.
- **Alcance cruzado con specs 003/004/018/020**: `AccountService` sin endpoints de clientes/empleados; configuración de seguridad/sesiones activas e UI móvil fuera de alcance; documentado en assumptions y contratos.
