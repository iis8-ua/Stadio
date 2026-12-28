---
description: "Task list for STADIO authentication, accounts and permissions"
---

# Tasks: Autenticación, cuentas y permisos (STADIO)

**Input**: Design documents from `/specs/001-auth-cuentas-permisos/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: Incluidas por exigencia de la constitución (pruebas junto al desarrollo) y de la spec 001 (FR-014, SC-014 y escenarios de aceptación). Escribir las pruebas antes de la implementación correspondiente cuando aplique.

**Organization**: Tareas agrupadas por historia de usuario para que cada una sea implementable y verificable de forma independiente, respetando el orden de fases del plan. El proyecto es individual: cada historia de usuario —o checkpoint de base/cierre— se completa, se valida, se resume y se espera a que el usuario la revise y cree el commit antes de continuar (constitución v1.6.0).

**Checkpoints de revisión y commit**: Setup + Foundational (T001–T014), cada historia de usuario US1–US9 y Polish (T066–T068).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo porque toca archivos distintos y no depende de tareas incompletas.
- **[Story]**: Historia de usuario a la que pertenece la tarea (`US1` a `US9`).
- Todas las descripciones incluyen rutas exactas de archivo.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Actualizar primero el contrato OpenAPI 2FA/perfil, regenerar tipos y preparar dependencias/configuración compartidas.

- [X] T001 Ampliar `docs/api/openapi.yaml` con el flujo 2FA en dos pasos: esquemas `TwoFactorChallenge` y `TwoFactorVerifyRequest`, respuesta `202` en `POST /auth/login` y `POST /auth/token`, operación pública `POST /auth/2fa/verify` que devuelve `200` `AuthSession`, y respuesta común `429` `TooManyRequests` con `Error`.
- [X] T002 Ampliar `docs/api/openapi.yaml` para la paridad con `mockup/v4`: `ProfileUpdateRequest` con `lastName`, `name`, `email`, `phone`, `sex`, `birthDate`, `address`, `city`, `postalCode`, `goal`, `weight`, `targetWeight`, `frequency`, `skills`, `certifications`, `languages` y `bio`; `UserSummary` con `avatarUrl` y `joinedAt` de solo lectura; sin eliminar ni romper esquemas existentes.
- [X] T003 Validar el contrato actualizado con `npm --prefix frontend run api:lint`, regenerar `frontend/src/api/schema.d.ts` con `npm --prefix frontend run api:types` y comprobar la deriva con `npm --prefix frontend run api:check` antes de continuar.
- [X] T004 [P] Instalar `pragmarx/google2fa` en `backend/composer.json` y `backend/composer.lock`, crear `backend/config/security.php` con valores por defecto (inactividad 30 min, política de contraseñas 8+ con mayúsculas/minúsculas/número, caducidad de tokens/enlaces 30 días/24 h/60 min, TTL de desafío 2FA 5 min, avatar JPG/PNG/WebP ≤2 MB, límites de intentos) y documentar las variables correspondientes en `backend/.env.example` y `/.env.example` sin comentarios.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Esquema de datos, servicios transversales, middleware y portado fiel inicial de la base compartida de `mockup/v4`. Debe completarse antes de implementar las historias.

**⚠️ CRITICAL**: Ninguna historia de usuario puede completarse hasta terminar esta fase.

- [X] T005 Crear las migraciones de backend en `backend/database/migrations/`: ampliación de `users`, `user_profiles`, `role_permissions`, `account_action_tokens`, `two_factor_challenges`, `account_emails` y `audit_logs` según `data-model.md`, con índices y restricciones únicas.
- [X] T006 Actualizar `backend/app/Models/User.php` y crear `UserProfile.php`, `RolePermission.php`, `AccountActionToken.php`, `TwoFactorChallenge.php`, `AccountEmail.php` y `AuditLog.php` con relaciones, casts (`hashed`, `encrypted`, `array`, `datetime`), scopes y factories de prueba en `backend/database/factories/`.
- [X] T007 Crear `backend/database/seeders/RolePermissionSeeder.php` con la matriz por defecto de `mockup/v4/src/features/settings/rolePermissions.ts` e integrarla en `backend/database/seeders/DatabaseSeeder.php` sin crear usuarios demo.
- [X] T008 Crear `backend/app/Services/Auth/AuditService.php` con registro de eventos sensibles en `audit_logs` sin secretos y sus pruebas unitarias en `backend/tests/Unit/Auth/AuditServiceTest.php`.
- [X] T009 Crear `backend/app/Services/Auth/PermissionService.php` con resolución de permisos efectivos por rol, perfil activo y matriz, protección de permisos críticos de administración y pruebas en `backend/tests/Unit/Auth/PermissionServiceTest.php`.
- [X] T010 Implementar `backend/app/Http/Middleware/EnforceSessionTimeout.php` y `EnsureActiveAccount.php`, registrarlos en `backend/bootstrap/app.php` y cubrir expiración por inactividad y bloqueo de cuentas no activas en `backend/tests/Unit/Auth/SessionTimeoutTest.php`.
- [X] T011 [P] Portar literalmente `mockup/v4/src/index.css` a `frontend/src/index.css` (sin comentarios) y los hooks/componentes base `Logo.tsx`, `ToastProvider.tsx`, `useToast.ts`, `useTheme.ts` desde `mockup/v4/src` a `frontend/src/components/` y `frontend/src/hooks/`, integrando `ToastProvider` en `frontend/src/main.tsx`.
- [X] T012 [P] Portar literalmente las primitivas base de `mockup/v4/src/components/` a `frontend/src/components/`: `Button.tsx`, `Card.tsx`, `Input.tsx`, `Badge.tsx`, `ToggleSwitch.tsx`, `Modal.tsx`, `Confirmation.tsx`, `Avatar.tsx` y `AvatarUpload.tsx`, sustituyendo las primitivas simplificadas de la fundación y eliminando los archivos obsoletos de `frontend/src/components/ui/` (`AsyncState.tsx`, `Badge.tsx`, `Button.tsx`, `Card.tsx`, `Input.tsx` cuando queden sin uso) y los comentarios.
- [X] T013 Portar los layouts y navegación de `mockup/v4/src/layouts/` y `mockup/v4/src/components/Sidebar.tsx` a `frontend/src/layouts/` y `frontend/src/components/Sidebar.tsx`: `LayoutShell`, `ClientLayout`, `TrainerLayout`, `AdminLayout` y `MaintenanceLayout`, conservando estructura, etiquetas y estilos del mockup y preparando la navegación para recibir rol/perfil/permisos de la API.
- [X] T014 Portar los componentes y catálogo de presentación compartidos de `mockup/v4/src/components/` a `frontend/src/components/` y `frontend/src/features/settings/permissionsCatalog.ts`: `ProfileView.tsx`, `ProfileMenu.tsx`, `ProfilePreferencesCard.tsx`, `SecuritySettings.tsx` (estructura visual), `RolesPermissions.tsx` (estructura visual) y constantes de módulos/etiquetas; dejar sus datos/handlers preparados para conectar API en fases posteriores y sin comentarios ni stores mock.

**Checkpoint**: Contrato actualizado, esquema y servicios transversales listos y base visual exacta del mockup portada; puede empezar US1.

---

## Phase 3: User Story 1 - Iniciar sesión y acceder al espacio correspondiente (Priority: P1) 🎯 MVP

**Goal**: Login web con cookie de sesión Sanctum, errores genéricos, redirección por rol/perfil, rutas protegidas y pantalla de login exacta del mockup sin accesos demo.

**Independent Test**: Con un usuario activo, iniciar sesión en la web, comprobar cookie y redirección a su rol; con credenciales inválidas o cuenta pendiente/desactivada comprobar rechazo y mensaje genérico; abrir una ruta protegida sin sesión y comprobar redirección a login.

### Tests for User Story 1

- [X] T015 [P] [US1] Escribir `backend/tests/Feature/Auth/LoginTest.php` cubriendo login web válido (cliente, personal con perfil, recepción/mantenimiento), contraseña incorrecta y correo inexistente con respuesta genérica, cuenta pendiente/desactivada, validación 422, rate limit 429, estado de sesión y registro de auditoría del inicio de sesión.
- [X] T016 [P] [US1] Escribir `frontend/src/pages/LoginPage.test.tsx` cubriendo textos/estructura exacta del mockup, envío de credenciales a API, errores de validación/servidor, redirección por rol y ausencia de atajos/usuarios demo.

### Implementation for User Story 1

- [X] T017 [US1] Implementar `backend/app/Services/Auth/AuthService.php` (login web, regeneración de sesión, validación de estado activo, respuesta genérica y auditoría del inicio de sesión con `AuditService`), `backend/app/Http/Controllers/Api/Auth/AuthController.php`, `backend/app/Http/Requests/Auth/LoginRequest.php`, `backend/app/Http/Resources/UserResource.php` y `AuthSessionResource.php`, y registrar `POST /auth/login` en `backend/routes/api.php` con rate limiting.
- [X] T018 [US1] Crear `frontend/src/api/auth.ts` con login/me/logout usando `apiRequest`, reescribir `frontend/src/features/auth/authContext.ts` y `AuthProvider.tsx` para hidratar sesión con `GET /me`, exponer usuario/rol/perfiles/perfil activo y login sin almacenar tokens ni datos de dominio en `localStorage`; integrar el provider en `frontend/src/App.tsx`.
- [X] T019 [US1] Portar `mockup/v4/src/pages/LoginPage.tsx` a `frontend/src/pages/LoginPage.tsx` conservando layout, campos, textos, tema y modales visuales, eliminando listas de usuarios demo/atajos de acceso e imports de `data/*`, y conectando el formulario a la API real con estados de carga/error/éxito.
- [X] T020 [US1] Sustituir la ruta pública `FoundationHomePage` en `frontend/src/App.tsx` por `/login` y las rutas de aterrizaje protegidas por rol; eliminar `frontend/src/pages/FoundationHomePage.tsx`, `frontend/src/pages/FoundationHomePage.test.tsx`, `frontend/src/components/layout/AppShell.tsx` y `frontend/src/components/layout/ThemeToggle.tsx` cuando queden sin uso, limpiando imports y pruebas obsoletas.

**Checkpoint**: US1 operativa y verificable de forma independiente.

---

## Phase 4: User Story 2 - Cerrar sesión y controlar la expiración por inactividad (Priority: P1)

**Goal**: Logout que invalida sesión/token, expiración por inactividad y manejo en frontend de sesión caducada sin pérdida de datos guardados.

**Independent Test**: Cerrar sesión y comprobar que las rutas protegidas rechazan la sesión anterior; dejar una sesión inactiva más allá del límite configurado y comprobar que se requiere login de nuevo y que los datos guardados permanecen.

### Tests for User Story 2

- [X] T021 [P] [US2] Escribir `backend/tests/Feature/Auth/LogoutTest.php` y completar `backend/tests/Unit/Auth/SessionTimeoutTest.php` para logout 204 con sesión/token invalidado, petición posterior 401, expiración tras inactividad y renovación con actividad reciente.
- [X] T022 [P] [US2] Escribir `frontend/src/features/auth/AuthProvider.session.test.tsx` y `frontend/src/components/ProfileMenu.test.tsx` para logout, limpieza de estado, redirección a login tras 401/sesión expirada y ausencia de tokens en `localStorage`.

### Implementation for User Story 2

- [X] T023 [US2] Implementar logout en `backend/app/Http/Controllers/Api/Auth/AuthController.php` y `AuthService.php` (invalidar sesión web/revocar token actual, 204), registrar `POST /auth/logout` en `backend/routes/api.php`, auditar el evento y aplicar `EnforceSessionTimeout` a rutas protegidas.
- [X] T024 [US2] Completar `frontend/src/features/auth/AuthProvider.tsx`, `frontend/src/features/auth/authContext.ts` y `frontend/src/components/ProfileMenu.tsx` con logout API, escucha del evento 401 de `frontend/src/api/client.ts`, redirección a login con aviso de sesión expirada y conservación de datos ya guardados.

**Checkpoint**: US1 y US2 funcionan de forma independiente y conjunta.

---

## Phase 5: User Story 3 - Gestionar roles, perfiles y autorización por permisos (Priority: P1)

**Goal**: Roles globales, perfiles múltiples, cambio de perfil activo, permisos efectivos, rutas/menús protegidos y guardas de navegación del mockup.

**Independent Test**: Iniciar sesión con cada rol y con un empleado multipérfil; cambiar perfil activo y comprobar navegación/permisos; intentar acceder por URL o API a una acción no permitida y comprobar rechazo.

### Tests for User Story 3

- [X] T025 [P] [US3] Escribir `backend/tests/Feature/Auth/ActiveProfileTest.php` y `backend/tests/Feature/Auth/AuthorizationTest.php` cubriendo cambio de perfil permitido/denegado, auditoría del cambio de perfil activo, permisos efectivos por rol/perfil, restricciones de recepción, mantenimiento, cliente y acciones no autorizadas.
- [X] T026 [P] [US3] Escribir `frontend/src/features/auth/RequireRole.test.tsx`, `RequireProfile.test.tsx` y `frontend/src/components/Sidebar.test.tsx` cubriendo redirecciones, bloqueo de URL directa, filtrado de menú por rol/perfil/permisos y cambio de perfil activo.

### Implementation for User Story 3

- [X] T027 [US3] Implementar `backend/app/Http/Controllers/Api/Auth/ActiveProfileController.php` con `PATCH /me/active-profile`, validación de perfil asignado, actualización de `users.active_profile`, registro en `AuditService`, respuesta `AuthSession` y ruta en `backend/routes/api.php`.
- [X] T028 [US3] Implementar la autorización efectiva en `backend/app/Http/Middleware/EnsurePermission.php`, `backend/app/Providers/AppServiceProvider.php` (Gates/Policies) y `backend/routes/api.php` para exigir `auth:sanctum`, cuenta activa y permisos efectivos según rol/perfil en los endpoints de esta spec.
- [X] T029 [US3] Portar `mockup/v4/src/features/auth/RequireRole.tsx` y `RequireProfile.tsx` a `frontend/src/features/auth/`, exponer en `AuthProvider.tsx` permisos/rol/perfil activo desde `GET /me`, añadir el servicio `PATCH /me/active-profile` en `frontend/src/api/auth.ts` y filtrar `frontend/src/components/Sidebar.tsx` y layouts con los permisos reales.
- [X] T030 [US3] Portar el selector de perfil activo de la cabecera del mockup (layout de personal) en `frontend/src/layouts/`/`frontend/src/components/` conectado a `PATCH /me/active-profile`, y configurar en `frontend/src/App.tsx` las rutas de aterrizaje protegidas por rol y perfil.

**Checkpoint**: US1, US2 y US3 operativas con autorización efectiva.

---

## Phase 6: User Story 4 - Dar de alta cuentas y activar el acceso mediante correo (Priority: P1)

**Goal**: Servicio de cuentas sin autorregistro, correo de acceso registrado y reenviable sin secretos en claro, activación por enlace de un solo uso y página web de activación.

**Independent Test**: Invocar `AccountService` con permiso para crear cuentas de cliente/empleado con perfiles, comprobar correo registrado sin contraseña/token vivo, activar con enlace válido y rechazar enlaces caducados/reutilizados; verificar que no hay pantalla pública de registro y que un usuario sin permiso es rechazado.

### Tests for User Story 4

- [X] T031 [P] [US4] Escribir `backend/tests/Unit/Auth/AccountServiceTest.php` cubriendo creación de cuenta pendiente, roles/perfiles, correo de acceso registrado sin secretos en claro, reenvío con nuevo token, permisos y auditoría.
- [X] T032 [P] [US4] Escribir `backend/tests/Feature/Auth/AccountActivationTest.php` cubriendo activación válida, contraseña fuera de política, token caducado/reutilizado/inválido, rate limit 429 y bloqueo de login antes de activar.
- [X] T033 [P] [US4] Escribir `frontend/src/pages/AccountActivationPage.test.tsx` cubriendo formulario de activación con diseño del mockup, validación, errores 422 y éxito, y ausencia de autorregistro.

### Implementation for User Story 4

- [X] T034 [US4] Implementar `backend/app/Services/Auth/AccountService.php` (crear cuenta pendiente, asignar rol/perfiles, token de activación hasheado, registro en `account_emails`, método de reenvío) y `backend/app/Notifications/AccountAccessNotification.php` encolada con enlace de activación sin contraseña en claro; registrar auditoría.
- [X] T035 [US4] Implementar `backend/app/Http/Controllers/Api/Auth/AccountActivationController.php`, `backend/app/Http/Requests/Auth/ActivateAccountRequest.php` y la ruta `POST /auth/activate-account` en `backend/routes/api.php` con consumo único, caducidad, política de contraseña, rate limiting, activación de cuenta y auditoría.
- [X] T036 [US4] Añadir `activateAccount` a `frontend/src/api/auth.ts`, portar/crear `frontend/src/pages/AccountActivationPage.tsx` con el diseño y componentes exactos del mockup, y registrar la ruta pública en `frontend/src/App.tsx`.

**Checkpoint**: US4 verificable desde pruebas de servicio/API y flujo web de activación.

---

## Phase 7: User Story 5 - Recuperar la contraseña olvidada y cambiarla desde el perfil (Priority: P2)

**Goal**: Recuperación genérica por correo, restablecimiento con token de un solo uso y cambio de contraseña autenticado con política y confirmación.

**Independent Test**: Solicitar recuperación para correo existente/inexistente y comprobar respuesta equivalente; completar restablecimiento con enlace válido y rechazar caducado/reutilizado; cambiar contraseña desde perfil y comprobar validaciones y nuevo login.

### Tests for User Story 5

- [X] T037 [P] [US5] Escribir `backend/tests/Feature/Auth/PasswordResetTest.php` cubriendo `forgot-password` genérico 204, token `password_reset` válido/caducado/reutilizado, política de contraseña, rate limiting, correo sin contraseña y login con nueva contraseña.
- [X] T038 [P] [US5] Escribir `backend/tests/Feature/Auth/ChangePasswordTest.php` cubriendo contraseña actual incorrecta, nueva inválida, confirmación no coincidente, éxito y auditoría.
- [X] T039 [P] [US5] Escribir `frontend/src/pages/PasswordRecoveryPage.test.tsx` y `frontend/src/components/ProfilePasswordSection.test.tsx` cubriendo solicitud, confirmación de correo enviado, restablecimiento y cambio desde perfil con errores/éxito.

### Implementation for User Story 5

- [X] T040 [US5] Implementar `backend/app/Services/Auth/PasswordResetService.php`, `backend/app/Notifications/ResetPasswordNotification.php`, `backend/app/Http/Controllers/Api/Auth/PasswordResetController.php`, requests y rutas `POST /auth/forgot-password` y `POST /auth/reset-password` en `backend/routes/api.php`, con token hasheado de un solo uso, caducidad, rate limit y auditoría.
- [X] T041 [US5] Implementar `PUT /me/password` en `backend/app/Http/Controllers/Api/Auth/ProfileController.php` (o controlador dedicado), `ChangePasswordRequest` y ruta en `backend/routes/api.php`, validando contraseña actual, política y confirmación con auditoría.
- [X] T042 [US5] Portar la recuperación de contraseña del mockup a `frontend/src/pages/PasswordRecoveryPage.tsx` y al modal de recuperación de `frontend/src/pages/LoginPage.tsx`, conectando `forgotPassword`/`resetPassword` de `frontend/src/api/auth.ts` y registrando la ruta pública en `frontend/src/App.tsx`.
- [X] T043 [US5] Crear `frontend/src/components/ProfilePasswordSection.tsx` y el hook/servicio en `frontend/src/features/profile/` con el diseño exacto del mockup, conectado a `PUT /me/password`, con validaciones y feedback de éxito/error para integrarlo en las páginas de perfil.

**Checkpoint**: US5 operativa de extremo a extremo.

---

## Phase 8: User Story 6 - Editar perfil, avatar, preferencias y verificar correo (Priority: P2)

**Goal**: Perfil real por rol, edición de datos, avatar en Storage, preferencias por API, cambio de correo con re-verificación y página de verificación.

**Independent Test**: Editar datos/perfil y preferencias, subir/quitar avatar, cambiar correo y comprobar estado no verificado y envío de verificación; completar verificación desde perfil y con enlace; comprobar errores de formato/tamaño y persistencia al recargar.

### Tests for User Story 6

- [X] T044 [P] [US6] Escribir `backend/tests/Feature/Auth/ProfileTest.php` y `backend/tests/Feature/Auth/PreferencesTest.php` cubriendo GET/PATCH `/me`, validaciones de todos los campos de perfil, email único, cambio de correo no verificado, preferencias, auditoría de cambios de perfil/correo/preferencias y protección de datos.
- [X] T045 [P] [US6] Escribir `backend/tests/Feature/Auth/AvatarTest.php` y `backend/tests/Feature/Auth/EmailVerificationTest.php` cubriendo subida/eliminación de avatar JPG/PNG/WebP ≤2 MB, formato/tamaño inválido, verificación con token válido/caducado/reutilizado y reenvío de verificación.
- [X] T046 [P] [US6] Escribir `frontend/src/pages/ProfilePages.test.tsx`, `frontend/src/components/ProfilePreferencesCard.test.tsx` y `frontend/src/components/AvatarUpload.test.tsx` cubriendo edición por rol, avatar, iniciales, preferencias, verificación pendiente y errores 422.
- [X] T047 [P] [US6] Escribir `frontend/src/pages/EmailVerificationPage.test.tsx` cubriendo enlace válido, inválido/caducado y estado/aviso del perfil.

### Implementation for User Story 6

- [X] T048 [US6] Implementar `backend/app/Http/Controllers/Api/Auth/ProfileController.php` con `GET/PATCH /me` (todos los campos ampliados en T002), `PreferencesController.php` con `GET/PATCH /me/preferences`, requests y resources (`UserResource` con `avatarUrl`/`joinedAt`, `PreferencesResource`), cambio de email con re-verificación y notificación, auditoría de cambios de perfil/correo/preferencias y rutas en `backend/routes/api.php`.
- [X] T049 [US6] Implementar `backend/app/Http/Controllers/Api/Auth/AvatarController.php` (`POST/DELETE /me/avatar` con validación y Storage), `EmailVerificationService.php`, `EmailVerificationController.php` (`POST /auth/verify-email` y `/auth/resend-verification`), notificación de verificación encolada y rutas, con auditoría y rate limiting.
- [X] T050 [US6] Crear `frontend/src/api/profile.ts` y hooks en `frontend/src/features/profile/` para perfil, avatar, preferencias y verificación; adaptar `frontend/src/components/AvatarUpload.tsx` a multipart API y `ProfilePreferencesCard.tsx` a preferencias reales; mostrar iniciales si no hay avatar y aviso de correo pendiente.
- [X] T051 [US6] Portar las páginas exactas de perfil por rol (`AdminProfile`, `ReceptionProfile`, `ClientProfile`, `TrainerProfile`, `MaintenanceProfile`) desde `mockup/v4/src/pages/` a `frontend/src/pages/`, conectando datos reales de auth/perfil/avatar/preferencias/verificación e integrando `ProfilePasswordSection`; mantener estructura/estilos y dejar las secciones de módulos ajenos para sus specs.
- [X] T052 [US6] Crear `frontend/src/pages/EmailVerificationPage.tsx` con la línea visual del mockup, conectar `verifyEmail`/`resendVerification` en `frontend/src/api/auth.ts` y registrar su ruta en `frontend/src/App.tsx`.

**Checkpoint**: US6 operativa y con paridad visual/funcional respecto al mockup en las pantallas de perfil.

---

## Phase 9: User Story 7 - Autenticación en dos pasos obligatoria para administración (Priority: P2)

**Goal**: 2FA TOTP obligatoria para administración con desafío temporal en login/token, verificación, códigos de recuperación y gestión en seguridad.

**Independent Test**: Con administración y 2FA activa, comprobar `202` de desafío en login/token, rechazo sin código válido, acceso con TOTP o código de recuperación de un solo uso, configuración/confirmación/desactivación desde seguridad y bloqueo de desactivación si la política la exige.

### Tests for User Story 7

- [X] T053 [P] [US7] Escribir `backend/tests/Unit/Auth/TwoFactorServiceTest.php` cubriendo generación de secreto/URL otpauth/códigos, confirmación, verificación TOTP, consumo único de recuperación, caducidad/intentos del desafío y cifrado de secretos.
- [X] T054 [P] [US7] Escribir `backend/tests/Feature/Auth/TwoFactorTest.php` cubriendo `/auth/login` y `/auth/token` con `202`, `/auth/2fa/verify` web/token, `/me/2fa/setup|confirm|2fa`, política obligatoria de admin, desactivación denegada y auditoría.
- [X] T055 [P] [US7] Escribir `frontend/src/pages/LoginPage.twofactor.test.tsx` y `frontend/src/components/SecuritySettings.test.tsx` cubriendo modal 2FA del mockup, envío de código, errores, setup/confirmación/desactivación y códigos de recuperación.

### Implementation for User Story 7

- [X] T056 [US7] Implementar `backend/app/Services/Auth/TwoFactorService.php`, `backend/app/Http/Controllers/Api/Auth/TwoFactorController.php`, requests y rutas `/me/2fa/setup`, `/me/2fa/confirm`, `/me/2fa`; ampliar `AuthService.php`/`AuthController.php` para devolver `202 TwoFactorChallenge` en login/token y crear `POST /auth/2fa/verify` con expiración, consumo único, límite de intentos, contexto web/token, política admin y auditoría.
- [X] T057 [US7] Ampliar `frontend/src/api/auth.ts` con `verifyTwoFactor`, `setupTwoFactor`, `confirmTwoFactor` y `disableTwoFactor`; adaptar el modal 2FA de `frontend/src/pages/LoginPage.tsx` al desafío real y conectar `frontend/src/components/SecuritySettings.tsx` y la pestaña Seguridad de `frontend/src/pages/admin/AdminSettings.tsx` a la API real de 2FA y códigos de recuperación, eliminando el store mock local.

**Checkpoint**: US7 operativa con flujo 2FA web y backend Bearer, sin bypass.

---

## Phase 10: User Story 8 - Configurar la matriz de roles y permisos (Priority: P2)

**Goal**: Consulta y edición real de la matriz de roles/permisos del mockup con protección de permisos críticos y auditoría.

**Independent Test**: Como administración con 2FA consultar y modificar la matriz, comprobar persistencia y efecto en un usuario afectado, rechazo de eliminación de permisos críticos, rechazo a no administradores y registro en auditoría.

### Tests for User Story 8

- [X] T058 [P] [US8] Escribir `backend/tests/Feature/Auth/RolePermissionTest.php` cubriendo `GET/PUT /settings/roles` solo admin, validación 422, persistencia, protección de críticos, aplicación de permisos y auditoría.
- [X] T059 [P] [US8] Escribir `frontend/src/components/RolesPermissions.test.tsx` y `frontend/src/pages/admin/AdminSettings.test.tsx` cubriendo matriz exacta del mockup, edición, bloqueo de admin, guardado/cancelación, errores API y pestañas de esta spec.

### Implementation for User Story 8

- [X] T060 [US8] Implementar `backend/app/Http/Controllers/Api/Auth/RolePermissionController.php`, requests/resources y rutas `GET/PUT /settings/roles` en `backend/routes/api.php`, con validación de roles/permisos, protección de los permisos críticos de administración, actualización efectiva y auditoría.
- [X] T061 [US8] Crear `frontend/src/api/roles.ts` y hooks en `frontend/src/features/settings/`, adaptar `frontend/src/components/RolesPermissions.tsx` y `frontend/src/pages/admin/AdminSettings.tsx` a la API real, usando el catálogo estático de etiquetas del mockup y eliminando conteos/datos mock de `data/users` y `data/employees`.

**Checkpoint**: US8 operativa con paridad visual con la pantalla del mockup.

---

## Phase 11: User Story 9 - Autenticar la app móvil/API mediante tokens Bearer (Priority: P3)

**Goal**: Endpoint `/auth/token` con token Sanctum de ability mínima, caducidad, 2FA cuando corresponda y revocación en logout; web sin almacenamiento de Bearer tokens.

**Independent Test**: Obtener token con credenciales y `deviceName`, usarlo en `/me`, comprobar caducidad/ability/revocación y rechazo de token revocado/caducado; comprobar que la web no guarda ni lee tokens en `localStorage`.

### Tests for User Story 9

- [X] T062 [P] [US9] Escribir `backend/tests/Feature/Auth/BearerTokenTest.php` cubriendo `POST /auth/token` 201, `TokenLoginRequest` (422, `deviceName`), ability `api:access`, caducidad 30 días, rate limit 429, uso en `GET /me`, logout revoca, token caducado/revocado 401 y desafío 2FA con contexto token.
- [X] T063 [P] [US9] Escribir `frontend/src/features/auth/sessionPersistence.test.tsx` comprobando que la sesión web solo usa cookie/GET `/me`, no lee/escribe tokens Bearer ni datos de dominio en `localStorage` y mantiene únicamente la preferencia visual de tema.

### Implementation for User Story 9

- [X] T064 [US9] Implementar `POST /auth/token` en `backend/app/Http/Controllers/Api/Auth/AuthController.php` y `AuthService.php` con `TokenLoginRequest`, `deviceName`, rate limiting, token Sanctum de ability mínima y caducidad configurada; integrar contexto token en `TwoFactorService`/`verify`, auditoría y revocación en logout; actualizar `backend/config/sanctum.php`.
- [X] T065 [US9] Revisar y ajustar `frontend/src/api/client.ts` y `frontend/src/features/auth/AuthProvider.tsx` para garantizar que la web nunca almacena/lee Bearer tokens, mantiene cookie de sesión con CSRF y maneja 401/419 según contrato; actualizar pruebas si procede.

**Checkpoint**: Backend Bearer listo para spec 020 y web sin tokens almacenados.

---

## Phase 12: Polish & Cross-Cutting Concerns

**Purpose**: Documentación, auditoría de paridad/seguridad/alcance y validación final.

- [X] T066 [P] Actualizar `README.md` en español con los flujos de autenticación, 2FA, cuentas/activación, perfil, roles/permisos, flujo Bearer para móvil, comandos de validación y notas de paridad con `mockup/v4`.
- [X] T067 [P] Auditar el repositorio: sin comentarios en archivos nuevos/modificados, sin imports de `mockup/v4/src/data/*`, sin stores locales de dominio/usuarios demo, sin endpoints fuera de alcance (`/clients`, `/employees`, `/settings/security`, `/security/sessions*`), contrato OpenAPI válido, tipos sincronizados, sin secretos/contraseñas/tokens en claro en código, BD de prueba, logs o respuestas.
- [X] T068 Ejecutar la validación completa de `specs/001-auth-cuentas-permisos/quickstart.md` (secciones 1 a 6), incluido `./scripts/quality.sh`, `npm --prefix frontend run api:lint`, `api:check`, pruebas backend/frontend, flujos web manuales, verificación de tokens Bearer y comparación visual/funcional con `mockup/v4` en claro/oscuro y 390–1440 px; corregir defectos encontrados en los archivos afectados.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 Setup**: sin dependencias; T001 → T002 → T003; T004 puede hacerse en paralelo con T001–T003.
- **Phase 2 Foundational**: depende de Setup. Backend T005 → T006 → T007 → T008/T009/T010; frontend base T011 y T012 en paralelo, T013 y T014 tras T012. Bloquea todas las historias.
- **US1 (Phase 3)**: depende de Foundational. T015/T016 en paralelo; T017 → T018 → T019/T020; validar tras el bloque.
- **US2 (Phase 4)**: depende de US1 para logout/sesión. T021/T022 en paralelo; T023 después de US1; T024 después de T023; validar.
- **US3 (Phase 5)**: depende de US1; T025/T026 en paralelo; T027 → T028 → T029/T030; validar.
- **US4 (Phase 6)**: depende de Foundational (modelos/tokens/AuditService/PermissionService). T031/T032/T033 en paralelo; T034 → T035 → T036; validar.
- **US5 (Phase 7)**: depende de Foundational y US1 (usuario autenticado). T037/T038/T039 en paralelo; T040 → T041 → T042/T043; validar.
- **US6 (Phase 8)**: depende de Foundational, US1, US2 (usuario autenticado) y US5 para `ProfilePasswordSection`. T044/T045/T046/T047 en paralelo; T048 → T049 → T050 → T051/T052; validar.
- **US7 (Phase 9)**: depende de Setup T001/T003 (contrato 2FA), Foundational y US1/US9 para login/token; T053/T054/T055 en paralelo; T056 → T057; validar.
- **US8 (Phase 10)**: depende de Foundational (PermissionService/RolePermissionSeeder), US1, US3 y US7 (admin con 2FA). T058/T059 en paralelo; T060 → T061; validar.
- **US9 (Phase 11)**: depende de Setup T001/T003 y Foundational y US1/US2; T062/T063 en paralelo; T064 → T065; validar.
- **Polish (Phase 12)**: depende de todas las historias. T066 y T067 en paralelo; T068 depende de T066–T067.

### User Story Dependencies

- **US1 (P1)**: base de autenticación web; no depende de otras historias.
- **US2 (P1)**: depende de US1 (sesión web).
- **US3 (P1)**: depende de US1 (usuario/sesión) y Foundational (PermissionService).
- **US4 (P1)**: depende de Foundational; se valida a nivel servicio/API y activación web sin requerir CRUD de clientes/empleados.
- **US5 (P2)**: depende de US1.
- **US6 (P2)**: depende de US1 y US5 (cambio de contraseña en perfil).
- **US7 (P2)**: depende de US1 y del contrato 2FA de Setup.
- **US8 (P2)**: depende de US3 (permisos) y US7 (administración con 2FA).
- **US9 (P3)**: depende de US1/US2 y contrato 2FA; entrega backend Bearer sin UI móvil.

### Parallel Opportunities

- Setup: T001–T003 secuenciales por tocar `docs/api/openapi.yaml`; T004 en paralelo.
- Foundational: T011 y T012 en paralelo.
- US1: T015 y T016 en paralelo.
- US2: T021 y T022 en paralelo.
- US3: T025 y T026 en paralelo.
- US4: T031, T032 y T033 en paralelo.
- US5: T037–T039 en paralelo.
- US6: T044–T047 en paralelo.
- US7: T053–T055 en paralelo.
- US8: T058 y T059 en paralelo.
- US9: T062 y T063 en paralelo.
- Polish: T066 y T067 en paralelo.

---

## Parallel Example: User Story 1

```bash
# Pruebas independientes de backend y frontend:
Task: "Escribir backend/tests/Feature/Auth/LoginTest.php"
Task: "Escribir frontend/src/pages/LoginPage.test.tsx"
```

## Parallel Example: User Story 6

```bash
# Pruebas de backend y frontend independientes:
Task: "Escribir backend/tests/Feature/Auth/ProfileTest.php y PreferencesTest.php"
Task: "Escribir backend/tests/Feature/Auth/AvatarTest.php y EmailVerificationTest.php"
Task: "Escribir frontend/src/pages/ProfilePages.test.tsx, ProfilePreferencesCard.test.tsx y AvatarUpload.test.tsx"
Task: "Escribir frontend/src/pages/EmailVerificationPage.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Phase 1 Setup.
2. Completar Phase 2 Foundational (incluye el portado base de `mockup/v4`).
3. Completar Phase 3: US1.
4. **STOP y VALIDAR** con el Independent Test de US1 (`quickstart.md` login y rutas protegidas).
5. Al terminar Setup + Foundational, cada historia y Polish, revisar y crear el commit del bloque con el usuario antes de avanzar (constitución v1.6.0).

### Incremental Delivery

1. Setup + Foundational → base técnica y visual exacta lista.
2. US1 → login y acceso por rol (MVP).
3. US2 → logout e inactividad.
4. US3 → roles, perfiles y autorización.
5. US4 → cuentas, correo de acceso y activación.
6. US5 → recuperación y cambio de contraseña.
7. US6 → perfil, avatar, preferencias y verificación de correo.
8. US7 → 2FA obligatoria de administración.
9. US8 → matriz configurable de roles y permisos.
10. US9 → tokens Bearer para móvil/API.
11. Polish → documentación, auditoría y quickstart completo.

### Notas

- `[P]` implica archivos distintos y sin dependencia de tareas incompletas.
- Cada historia de usuario y cada checkpoint de base/cierre se detiene para que el usuario lo revise y cree el commit con Conventional Commits sin alcance (`tipo: descripción`); el agente no crea commits.
- No se implementan endpoints/pantallas de `/clients` o `/employees` (specs 003/004), ni `/settings/security` o `/security/sessions*` (spec 018), ni UI móvil completa (spec 020).
- No se añaden comentarios en el código y no se usan datos mock, accesos demo ni almacenes locales de dominio en el frontend.
- Si una prueba o validación del mockup revela un dato/endpoint inexistente, se actualiza primero `docs/api/openapi.yaml` y se regeneran tipos antes de continuar.

---

## Phase 13: Convergence

- [X] T070 CRITICAL: Garantizar que una cuenta de administración sin 2FA confirmada no pueda acceder al panel administrativo ni saltarse el segundo factor, definiendo y aplicando el flujo de alta obligatoria de 2FA y cubriéndolo en backend y frontend per FR-034, SC-009 (contradicts)
- [X] T071 Implementar la regeneración real de códigos de recuperación 2FA con invalidación de los códigos anteriores: ampliar primero OpenAPI, añadir endpoint/servicio/auditoría, conectar el botón de `SecuritySettings` y cubrir el consumo único de los códigos antiguos per FR-035 (missing)
- [X] T072 Filtrar o bloquear los enlaces de navegación a módulos aún no implementados en layouts/sidebar (por ejemplo client/trainer/admin/maintenance) para que solo enlacen a pantallas disponibles en la spec 001 o a rutas protegidas existentes, manteniendo la estructura del mockup per FR-040 (contradicts)
- [X] T073 Completar los formularios y vistas de perfil por rol para que todos los campos editables del contrato (`phone`, `lastName`, `address`, `city`, `postalCode`, `weight`, `skills`, `certifications`, `languages`, `bio`, etc.) sean editables y visibles según corresponda, incluyendo la posibilidad de limpiar valores opcionales per FR-022, SC-007 (partial)
- [X] T074 Mostrar los errores de validación 422 del backend en todos los tipos de campo de `ProfileEditModal` (select, fecha, número, textarea y listas) y conservar los datos introducidos, añadiendo pruebas de mapeo de errores per FR-041, SC-013 (partial)
- [X] T075 Aplicar limitación de frecuencia al reenvío de correo de acceso de `AccountService` (con configuración y pruebas de rechazo) para cumplir el requisito de reenvío controlado per FR-018 (partial)
- [X] T076 Registrar en auditoría los cierres de sesión forzados por expiración de inactividad y por cuenta desactivada en los middlewares correspondientes, sin incluir secretos y con pruebas per FR-036 (partial)
- [X] T077 Alinear la validación local de contraseñas del frontend con la política configurable del backend (o delegar en el backend) para que cambios en `security.password_policy` no bloqueen contraseñas válidas ni permitan incoherencias entre formularios per FR-015 (partial)
