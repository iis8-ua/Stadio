# Implementation Plan: Autenticación, cuentas y permisos (STADIO)

**Branch**: `001-auth-cuentas-permisos` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-auth-cuentas-permisos/spec.md`

## Summary

Implementar en backend Laravel 13 y frontend React 19 el sistema de autenticación híbrida de STADIO: sesión por cookie Sanctum con CSRF para la web, tokens Bearer con abilities mínimas para móvil/API, alta de cuentas sin autorregistro, activación/recuperación/verificación por correo, perfil/avatar/preferencias, 2FA TOTP obligatoria para administración y autorización por roles, perfiles y matriz de permisos. El contrato `docs/api/openapi.yaml` se amplía primero con el flujo 2FA en dos pasos (desafío temporal + verificación) y se regeneran los tipos del frontend. El frontend web porta fielmente `mockup/v4` (componentes, layouts, páginas, estilos, textos, estados e interacciones) eliminando datos mock, almacenes locales de dominio y accesos demo, y conectando cada pantalla a la API real. El alta de fichas completas de cliente/empleado y sus endpoints `/clients` y `/employees` quedan para las specs 003 y 004; esta spec entrega el servicio de cuentas, correo de acceso, activación y reenvío que consumirán. La UI móvil completa queda para la spec 020; el backend deja listo `/auth/token` y la revocación Bearer.

## Technical Context

**Language/Version**: PHP 8.3 + Laravel 13, MySQL 8.0 (backend); TypeScript ~5.9.3 estricto + React 19 + Vite 8 + Tailwind CSS 4 + React Router 7 (web); Node.js 24 LTS en contenedores/CI; Docker Compose existente.

**Primary Dependencies**:
- Backend: `laravel/framework` 13.x, `laravel/sanctum` 4.x (base existente), `pragmarx/google2fa` (TOTP, compatible con PHP 8.3/Laravel 13; alternativa a montar rutas completas de Fortify), Mail/Notifications y colas de Laravel, RateLimiter y Password Broker nativos, PHPUnit 12, Laravel Pint.
- Frontend: `react` 19, `react-dom` 19, `react-router-dom` 7, `tailwindcss` 4, `lucide-react`, `typescript` ~5.9.3, `oxlint`, `vitest` 5, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`; sin dependencias nuevas para portar `mockup/v4`.
- Contrato: `@redocly/cli` y `openapi-typescript` existentes en `frontend/package.json`; actualizar `docs/api/openapi.yaml` antes de implementar el flujo 2FA.
- Infraestructura/calidad: Docker Compose, GitHub Actions, `scripts/dev.sh`, `scripts/quality.sh` y scripts npm `api:lint`, `api:types`, `api:check`.

**Storage**: MySQL 8.0. Ampliación de `users` y nuevas tablas técnicas de cuentas, tokens de acción, desafíos 2FA, matriz de roles/permisos, correos de acceso y auditoría; sesiones en base de datos (`sessions`), tokens Bearer en `personal_access_tokens`, avatar en Laravel Storage local en desarrollo. Nada de datos de dominio en `localStorage`; solo preferencia visual de tema permitida.

**Testing**: PHPUnit en backend (feature/API y unitarias de servicios de autenticación, cuentas, 2FA, permisos, rate limiting, auditoría y tokens); Vitest + Testing Library en frontend (componentes y páginas portadas de `mockup/v4`, AuthProvider, guardas de ruta, formularios, errores 401/419/422/403 y paridad de textos/estados); Redocly (validación OpenAPI), comprobación de deriva de tipos y `./scripts/quality.sh`; pruebas negativas de contrato y seguridad en local y CI.

**Target Platform**: Backend y frontend en contenedores Linux con Docker Compose; web en navegadores actuales de escritorio y móvil (390–1440 px); API consumida por web y futura app móvil (solo backend Bearer en esta spec); CI Ubuntu GitHub Actions.

**Project Type**: Monorepo existente con API REST Laravel, SPA React y esqueleto móvil Expo; esta spec modifica `backend/`, `frontend/` y el contrato `docs/api/openapi.yaml`.

**Performance Goals**: Flujos de login, perfil y permisos por debajo de 2 s en condiciones normales (RNF-01); envío de correos de acceso/recuperación/verificación asíncrono mediante colas (RNF-04); login y acciones sensibles protegidos con límites de intentos.

**Constraints**: Paridad exacta con `mockup/v4` en las pantallas web de alcance (FR-044); sin comentarios en código (constitución VIII); autenticación híbrida Sanctum (cookie HttpOnly + CSRF y Bearer con abilities mínimas, caducidad 30 días y revocación); 2FA en dos pasos con contrato OpenAPI ampliado primero; sin autorregistro público; contraseñas con hash robusto y nunca en claro; RGPD y protección especial de datos de salud/medidas; respuestas de error en español con forma `Error`; sin endpoints/pantallas CRUD de `/clients` o `/employees` (specs 003/004) ni `/settings/security` o `/security/sessions*` (spec 018); un solo commit por tarea creado por el usuario tras revisión (constitución v1.4.0).

**Scale/Scope**: 9 historias de usuario, 44 requisitos funcionales, 15 criterios de éxito; endpoints `Auth`/`/me` y `/settings/roles` (más la ampliación 2FA); 0 módulos funcionales ajenos; pantallas web de autenticación, perfil, seguridad 2FA y roles/permisos portadas del mockup; backend de tokens Bearer sin UI móvil.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio / requisito | Puerta | Estado | Evidencia en el plan |
|---|---|---|---|
| I. Simplicidad ante todo | Sin capas ni dependencias innecesarias | PASS | Servicios de dominio pequeños (`AuthService`, `AccountService`, `PermissionService`, `TwoFactorService`, `AuditService`), sin repositorios vacíos; TOTP con `pragmarx/google2fa` en lugar de montar rutas completas de Fortify; sin TanStack Query añadido (hooks propios sobre `apiRequest`). |
| II. Español de España y euro | Textos y documentación en español | PASS | Todos los textos, emails, errores y pantallas en español; se conservan textos del mockup; sin cambios monetarios en esta spec. |
| III. Cero alcance fantasma | Solo RF-01..RF-14 y contrato acordado | PASS | Scopes excluidos explícitos: `/clients` y `/employees` (specs 003/004), `/settings/security` y `/security/sessions*` (spec 018), UI móvil (spec 020), módulos ajenos. Se eliminan datos/demo del mockup. |
| IV. Verificable por persona no técnica | Criterios comprobables desde la aplicación web | PASS | Los 15 criterios de éxito de `spec.md` se comprueban en la interfaz web con `quickstart.md`; las verificaciones técnicas de backend (Bearer, auditoría, correo registrado y pruebas automatizadas) se tratan como puertas de calidad documentadas en quickstart/CI, no como criterios de éxito visibles. |
| V. Datos del usuario con respeto | Minimización, RGPD, secretos fuera del repo | PASS | Hash de contraseñas, tokens de acción hasheados y caducidad, secretos 2FA cifrados, correos sin contraseñas en claro, logs sin secretos, datos de perfil mínimos y protección de medidas; `.env` fuera de Git. |
| VI. Conventional Commits | Commits sin alcance y en español | PASS | Se documenta formato `tipo: descripción` en español; las tareas se commitean de una en una. |
| VII. API-first y backend autoridad | OpenAPI primero, tipos generados, sin dominio en localStorage | PASS | Fase 0/1 define ampliación OpenAPI 2FA y contratos; Redocly y `api:types`/`api:check`; `AuthProvider` y servicios consumen API; sin datos mock ni tokens en `localStorage`. |
| VIII. Código sin comentarios | Sin comentarios en código/config/scripts | PASS | Componentes portados desde `mockup/v4` se limpian de comentarios al portarlos; scripts y migraciones nuevas sin comentarios; `strip-js-comments` mantiene el `schema.d.ts` limpio. |
| IX. Paridad con mockup/v4 y frontend conectado al backend | Mismo frontend exacto del mockup con API real | PASS | `contracts/ui-parity.md` mapea archivos del mockup a `frontend/src`; se conservan componentes/layouts/estilos/textos/estados; se eliminan `mockup/v4/src/data`, stores de dominio y accesos demo; pruebas de paridad y API real. |
| Stack y contenedores obligatorios | Laravel/PHP/MySQL, React/TS/Vite/Tailwind, Sanctum, Docker | PASS | Se usa la base existente de la spec 000; no se añade framework alternativo; contenedores y CI ya operativos. |
| Calidad y pruebas | Pruebas junto al desarrollo, contrato en CI | PASS | Tests backend/frontend por historia, validación Redocly, deriva de tipos, `quality.sh` y CI; pruebas negativas 401/403/419/422 y 2FA. |
| Documentación y SpecKit | Documentación actualizada y trazable | PASS | `docs/api/openapi.yaml` actualizado antes del flujo 2FA; `quickstart.md`, `research.md`, `data-model.md` y `contracts/` generados; README actualizado al cerrar. |
| Flujo de trabajo individual | Git Flow, parada por tarea y revisión del usuario | PASS | Cada tarea se implementa y se resume; el usuario revisa y crea el commit antes de continuar; no se encadenan tareas. |

**Post-diseño (Phase 1)**: PASS sin violaciones. No se requiere `Complexity Tracking`.

## Project Structure

### Documentation (this feature)

```text
specs/001-auth-cuentas-permisos/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── auth-api.md
│   ├── permissions-matrix.md
│   └── ui-parity.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/Auth/
│   │   │   ├── AuthController.php
│   │   │   ├── PasswordResetController.php
│   │   │   ├── AccountActivationController.php
│   │   │   ├── EmailVerificationController.php
│   │   │   ├── ProfileController.php
│   │   │   ├── AvatarController.php
│   │   │   ├── PreferencesController.php
│   │   │   ├── ActiveProfileController.php
│   │   │   ├── TwoFactorController.php
│   │   │   └── RolePermissionController.php
│   │   ├── Middleware/
│   │   │   ├── EnforceSessionTimeout.php
│   │   │   └── EnsureActiveAccount.php
│   │   ├── Requests/Auth/
│   │   └── Resources/
│   │       ├── UserResource.php
│   │       ├── AuthSessionResource.php
│   │       └── RolePermissionResource.php
│   ├── Models/
│   │   ├── User.php
│   │   ├── UserProfile.php
│   │   ├── AccountActionToken.php
│   │   ├── TwoFactorChallenge.php
│   │   ├── RolePermission.php
│   │   ├── AccountEmail.php
│   │   └── AuditLog.php
│   ├── Notifications/
│   │   ├── AccountAccessNotification.php
│   │   ├── ResetPasswordNotification.php
│   │   └── VerifyEmailNotification.php
│   └── Services/Auth/
│       ├── AuthService.php
│       ├── AccountService.php
│       ├── PermissionService.php
│       ├── TwoFactorService.php
│       ├── PasswordResetService.php
│       ├── EmailVerificationService.php
│       ├── SessionService.php
│       └── AuditService.php
├── config/
│   ├── security.php
│   ├── sanctum.php
│   └── auth.php
├── database/
│   ├── migrations/
│   │   ├── *_add_auth_fields_to_users_table.php
│   │   ├── *_create_user_profiles_table.php
│   │   ├── *_create_role_permissions_table.php
│   │   ├── *_create_account_action_tokens_table.php
│   │   ├── *_create_two_factor_challenges_table.php
│   │   ├── *_create_account_emails_table.php
│   │   └── *_create_audit_logs_table.php
│   └── seeders/
│       └── RolePermissionSeeder.php
├── routes/api.php
└── tests/
    ├── Feature/Auth/
    │   ├── LoginTest.php
    │   ├── LogoutTest.php
    │   ├── PasswordResetTest.php
    │   ├── AccountActivationTest.php
    │   ├── EmailVerificationTest.php
    │   ├── ProfileTest.php
    │   ├── AvatarTest.php
    │   ├── PreferencesTest.php
    │   ├── ActiveProfileTest.php
    │   ├── TwoFactorTest.php
    │   ├── RolePermissionTest.php
    │   └── BearerTokenTest.php
    └── Unit/Auth/
        ├── AccountServiceTest.php
        ├── PermissionServiceTest.php
        ├── TwoFactorServiceTest.php
        ├── SessionTimeoutTest.php
        └── AuditServiceTest.php
frontend/
├── src/
│   ├── api/
│   │   ├── client.ts
│   │   ├── schema.d.ts
│   │   ├── auth.ts
│   │   ├── profile.ts
│   │   └── roles.ts
│   ├── components/
│   │   ├── Logo.tsx
│   │   ├── Modal.tsx
│   │   ├── Confirmation.tsx
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Badge.tsx
│   │   ├── ToggleSwitch.tsx
│   │   ├── Avatar.tsx
│   │   ├── AvatarUpload.tsx
│   │   ├── Sidebar.tsx
│   │   ├── ProfileView.tsx
│   │   ├── ProfileMenu.tsx
│   │   ├── ProfilePreferencesCard.tsx
│   │   ├── SecuritySettings.tsx
│   │   └── RolesPermissions.tsx
│   ├── features/
│   │   ├── auth/
│   │   │   ├── authContext.ts
│   │   │   ├── AuthProvider.tsx
│   │   │   ├── RequireRole.tsx
│   │   │   └── RequireProfile.tsx
│   │   ├── profile/
│   │   └── settings/
│   ├── hooks/
│   │   ├── ToastProvider.tsx
│   │   ├── useToast.ts
│   │   └── useTheme.ts
│   ├── layouts/
│   │   ├── LayoutShell.tsx
│   │   └── portal layouts needed for protected landing pages
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── AccountActivationPage.tsx
│   │   ├── PasswordRecoveryPage.tsx
│   │   ├── EmailVerificationPage.tsx
│   │   ├── ProfilePages (client/admin/reception/trainer/maintenance)
│   │   └── RoleLandingPages / placeholder shells for protected portals
│   └── App.tsx
└── tests/ (junto a componentes/páginas)
docs/
└── api/openapi.yaml
```

**Structure Decision**: Se mantiene el monorepo de la fundación. El backend incorpora controladores finos, Form Requests, Resources, Policies/Gates y servicios de dominio bajo `app/Services/Auth`; los modelos Eloquent se limitan a datos, relaciones, casts y scopes. El frontend sustituye la base mínima de la fundación por los componentes, hooks, layouts y páginas reales de `mockup/v4` en las áreas de autenticación, perfil, seguridad 2FA y roles/permisos, con una capa API centralizada y hooks de estado propios; los módulos de otras specs se incorporarán después manteniendo la misma estructura del mockup.

## Implementation Phases

1. **Fase 0 — Contrato 2FA primero**: ampliar `docs/api/openapi.yaml` con `TwoFactorChallenge`, `TwoFactorVerifyRequest`, `/auth/2fa/verify` y `TooManyRequests`; validar con `npm --prefix frontend run api:lint`, regenerar tipos con `api:types` y comprobar deriva con `api:check`. Ninguna implementación 2FA empieza antes de esta fase.
2. **Fase 1 — Portado fiel de la base compartida de `mockup/v4`** (primera fase de implementación frontend, antes de conectar flujos de negocio de autenticación): copiar literalmente `mockup/v4/src/index.css` (tokens, Inter, modo oscuro, foco visible, movimiento reducido) y portar los componentes, hooks y layouts compartidos reales del mockup —`Logo`, `Button`, `Card`, `Input`, `Badge`, `ToggleSwitch`, `Modal`, `Confirmation`, `ToastProvider`/`useToast`, `useTheme`, `Avatar`, `AvatarUpload`, `Sidebar`, `LayoutShell` y layouts de portal necesarios, `ProfileView`, `ProfileMenu`, `ProfilePreferencesCard`, `SecuritySettings`, `RolesPermissions`— manteniendo markup, clases Tailwind, textos, estados y comportamiento. Portar las páginas exactas de login, recuperación/activación, perfil por rol, seguridad 2FA y roles/permisos con su estructura visual; retirar la `FoundationHomePage` como pantalla pública. En esta fase no se importan `mockup/v4/src/data/*` ni stores locales de dominio ni se conservan accesos demo; los datos se obtienen desde la capa API (se permiten fixtures de test solo en tests, nunca en la aplicación).
3. **Fase 2 — Backend de cuentas, sesión, 2FA y permisos**: migraciones y modelos (`users`, `user_profiles`, `role_permissions`, `account_action_tokens`, `two_factor_challenges`, `account_emails`, `audit_logs`), `RolePermissionSeeder`, servicios `AuthService`, `AccountService`, `PermissionService`, `TwoFactorService`, `PasswordResetService`, `EmailVerificationService`, `SessionService`, `AuditService`, Form Requests/Resources/Policies, middleware de inactividad y cuentas activas, notificaciones encoladas, endpoints `Auth`/`/me`/`/settings/roles` y pruebas PHPUnit.
4. **Fase 3 — Conexión frontend-backend y flujos completos**: servicios `frontend/src/api/{auth,profile,roles}.ts`, `AuthProvider` basado en `GET /me`, guardas `RequireRole`/`RequireProfile`, login real sin atajos demo, recuperación/activación/verificación, 2FA en dos pasos, perfil/avatar/preferencias/contraseña, cambio de perfil activo y matriz de roles/permisos; eliminar por completo datos mock y almacenes locales de dominio; pruebas Vitest/Testing Library y contraste con `mockup/v4` (claro/oscuro, 390–1440, estados, textos y modales).
5. **Fase 4 — Calidad, paridad y cierre**: ejecutar `./scripts/quality.sh`, pruebas negativas (401/403/419/422/429, 2FA, tokens caducados/revocados, permisos críticos), auditoría de ausencia de imports mock/demo/localStorage de dominio y comentarios, revisión de `contracts/ui-parity.md` y validación de `quickstart.md`. Cada tarea de todas las fases se detiene para revisión y commit del usuario (constitución v1.4.0).

## Design Notes

- **Contrato primero (2FA en dos pasos)**: antes de implementar backend/web de 2FA se amplía `docs/api/openapi.yaml`: `/auth/login` y `/auth/token` añaden respuesta `202` con `TwoFactorChallenge` (`challengeToken`, `expiresAt`), nueva operación `POST /auth/2fa/verify` con `TwoFactorVerifyRequest` (`challengeToken`, `code`) que devuelve `AuthSession` (`200`) y errores `401/422/429`, y se documenta la respuesta común `429 TooManyRequests`. Se valida con Redocly y se regeneran tipos (`npm --prefix frontend run api:types`) antes de implementar controllers/UI.
- **Sesión web y tokens**: Sanctum existente; login web crea sesión y cookie HttpOnly/SameSite=Lax/Secure en producción con CSRF; `AuthProvider` hidrata sesión con `GET /me`; no se guardan tokens en `localStorage`. `/auth/token` emite Personal Access Token con ability mínima `api:access`, caducidad 30 días configurable y nombre de dispositivo; `logout` invalida sesión web o revoca token actual; middleware de sesión expira tras 30 min de inactividad configurable (`config/security.php`).
- **2FA**: `pragmarx/google2fa` para TOTP; secreto y códigos de recuperación cifrados en base de datos (`encrypted` cast), códigos de recuperación de un solo uso hasheados/consumidos; desafío temporal en `two_factor_challenges` con hash, caducidad (5 min), consumo único y límite de intentos; login devuelve `202` con desafío si la cuenta admin requiere 2FA; verificación completa sesión web o emite token solo si el desafío procede de `/auth/token`.
- **Cuentas y correos**: `AccountService` crea cuentas pendientes de activación, asigna rol/perfiles, genera token de activación hasheado y registro en `account_emails` (sin contraseña ni token vivo en claro); `AccountAccessNotification` se envía por cola con enlace de activación; `resendAccessEmail` regenera token y registra nuevo correo. Los endpoints `/clients` y `/employees` y sus pantallas no se implementan aquí (specs 003/004); sus futuros flujos invocan `AccountService`.
- **Tokens de acción y contraseñas**: tabla `account_action_tokens` con tipo (`activation`, `password_reset`, `email_verification`), hash único, caducidad (24 h activación/verificación, 60 min recuperación por defecto) y consumo único; contraseñas con cast `hashed`/Hash, política por defecto 8+ caracteres con mayúsculas, minúsculas y número; `forgot-password` responde 204 siempre; `reset-password`, `activate-account`, `verify-email` consumen token válido y fallan con 422 en token inválido/caducado; `changePassword` valida actual y política.
- **Roles, perfiles y permisos**: roles globales y perfiles de personal en `users`/`user_profiles`; matriz inicial en `role_permissions` sembrada desde los valores de `mockup/v4/src/features/settings/rolePermissions.ts` (`admin`, `reception`, `maintenance`, `trainer`, `class_instructor`, `fitness_instructor`, `sports_monitor`, `client`); `PermissionService` resuelve permisos efectivos por rol global + perfil activo; `GET/PUT /settings/roles` solo admin; permisos críticos de administración (`configuracion.ver`, `config.editar`, `roles.gestionar` y permisos completos de admin) protegidos; cambios auditados; `PATCH /me/active-profile` valida que el perfil pertenezca al empleado.
- **Perfil, avatar y preferencias**: `GET/PATCH /me` con `ProfileUpdateRequest` ampliado a nombre, apellidos, correo, teléfono, sexo, fecha de nacimiento, dirección, ciudad, código postal, objetivo, peso, peso objetivo, frecuencia, competencias, certificaciones, idiomas y biografía; cambio de email marca `email_verified_at=null` y emite verificación; avatar en `POST/DELETE /me/avatar` con validación JPG/PNG/WebP ≤2 MB y almacenamiento en Storage (ruta guardada), respuesta `AvatarResponse` y `avatarUrl` en `UserSummary`; `joinedAt` derivado de `created_at`; preferencias en columna JSON con valores por defecto (`theme`, `language`, `weightUnit`, `notifications`); `AuthSessionResource`/`UserResource` devuelven el esquema `UserSummary` con `trainerProfiles`, `activeProfile`, `emailVerified`, `twoFactorEnabled`, `clientId`, `employeeId` (nulos hasta specs 003/004).
- **Auditoría**: `AuditService` escribe en `audit_logs` (usuario, acción, entidad, detalle JSON, IP, fecha) los eventos de FR-036; sin secretos ni contraseñas/tokens; la UI de consulta queda para spec 018.
- **Paridad con `mockup/v4`**: portar literalmente los componentes/hooks/páginas/layouts necesarios del mockup (con sus clases Tailwind, textos, estados, modales y estructura) en `frontend/src`; sustituir `data/employees`, `data/users`, stores locales y demo por servicios API reales; adaptar `LoginPage` eliminando atajos demo/usuarios de prueba pero conservando el diseño, formulario, modal de recuperación y flujo 2FA/role picker; adaptar `AvatarUpload` a subida multipart real; `ProfilePreferencesCard`, `SecuritySettings` (parte 2FA) y `RolesPermissions` a endpoints reales; `AuthProvider`/`RequireRole`/`RequireProfile` con sesión API; retirar `FoundationHomePage` como pantalla pública sustituyéndola por el login y portales protegidos. El mapa exacto está en `contracts/ui-parity.md`.
- **Calidad y pruebas**: pruebas PHPUnit y Vitest por tarea; validación Redocly y deriva de tipos; `./scripts/quality.sh`; pruebas negativas de 401/403/419/422, rate limiting, token caducado, desafío 2FA reutilizado/caducado, permisos críticos; todos los archivos nuevos sin comentarios; cada tarea se detiene para revisión y commit del usuario según la constitución v1.4.0.

## Complexity Tracking

No existe ninguna violación de la constitución ni complejidad anticipada que requiera justificación adicional.
