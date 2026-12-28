# Contrato de paridad con `mockup/v4`

`mockup/v4` es la referencia visual y funcional obligatoria del frontend web (constitución IX). En esta spec se portan exactamente las piezas de autenticación, perfil, seguridad 2FA y roles/permisos, sustituyendo datos mock y stores locales por API real. No se rediseñan componentes ni se cambian textos/estados visuales. La **Fase 1 del plan** ejecuta primero el portado literal de la base compartida (`index.css`, componentes, hooks, Sidebar y layouts) y de las páginas exactas, antes de conectar los flujos de negocio.

## Archivos del mockup a portar y adaptar

| Mockup `mockup/v4/src/...` | Destino `frontend/src/...` | Adaptación a backend |
|---|---|---|
| `index.css` (tokens, Inter, dark, foco, reduced motion) | `index.css` | Copia exacta de tokens/estilos; mantener `@import "tailwindcss"`, variante dark y utilidades. |
| `components/Logo.tsx` | `components/Logo.tsx` | Igual; usa logo de `frontend/public/logo.png`. |
| `components/Button.tsx`, `Card.tsx`, `Input.tsx`, `Badge.tsx`, `ToggleSwitch.tsx` | mismos nombres en `components/` | Reemplazar primitivas simplificadas de la fundación por las del mockup; conservar variantes, tamaños y clases. |
| `components/Modal.tsx`, `Confirmation.tsx` | `components/Modal.tsx`, `Confirmation.tsx` | Igual; usados por login, perfil, seguridad y roles. |
| `hooks/ToastProvider.tsx`, `hooks/useToast.ts` | iguales | Igual; proveedor en `main.tsx`. |
| `hooks/useTheme.ts` | `hooks/useTheme.ts` | Igual; mantiene `localStorage` solo para preferencia visual de tema. |
| `components/Avatar.tsx`, `AvatarUpload.tsx` | iguales | `AvatarUpload` deja de guardar data URL: envía `file` a `POST /me/avatar` y muestra error de backend; `DELETE /me/avatar` al quitar. |
| `components/Sidebar.tsx` | `components/Sidebar.tsx` | Portado exacto; navegación filtrada por rol/perfil/permisos de la API; las entradas de módulos de otras specs se incorporan en sus specs sin alterar el diseño. |
| `components/ProfileView.tsx`, `ProfileMenu.tsx`, `ProfilePreferencesCard.tsx`, `ProfileAvatar.tsx` | iguales | Datos desde `GET /me`; preferencias desde `GET/PATCH /me/preferences`; avatar desde `avatarUrl`; menú con logout API. |
| `features/auth/authContext.ts`, `AuthProvider.tsx`, `RequireRole.tsx`, `RequireProfile.tsx` | `features/auth/...` | `AuthProvider` hidrata con `GET /me`, expone rol/perfiles/perfil activo/permisos desde API; login/logout/cambio de perfil llaman a la API; sin `localStorage` de rol/perfil/ids; guardas mantienen lógica y redirecciones del mockup. |
| `pages/LoginPage.tsx` | `pages/LoginPage.tsx` | Conservar layout, tarjeta, campos, modal de recuperación, modal 2FA, selector de perfiles y textos. Eliminar listas de usuarios demo/atajos de acceso e imports de `data/*`; login real, recuperación real, paso 2FA real y selector de perfil con datos de `AuthSession`. |
| `components/SecuritySettings.tsx` | `components/SecuritySettings.tsx` | Conservar estructura de tarjetas/modales/etiquetas; conectar 2FA setup/confirm/disable y códigos de recuperación con `/me/2fa*`; las secciones de política de contraseñas/auto-logout/auditoría que dependan de `/settings/security` y `/audit-log` se completan en la spec 018 manteniendo la misma UI. |
| `pages/admin/AdminSettings.tsx` | `pages/admin/AdminSettings.tsx` | Portar estructura de pestañas exacta; activar Seguridad (2FA) y Roles y permisos en la 001; las demás pestañas se habilitan en sus specs (018 y otras). |
| `components/RolesPermissions.tsx` | `components/RolesPermissions.tsx` | Conservar matriz, tarjetas, modales y etiquetas; datos desde `GET/PUT /settings/roles`; eliminar conteos/datos de `data/employees` y `data/users`; protección de admin se refleja igual y se valida en backend. |
| `pages/admin/AdminProfile.tsx`, `pages/admin/ReceptionProfile.tsx`, `pages/client/ClientProfile.tsx`, `pages/trainer/TrainerProfile.tsx`, `pages/maintenance/MaintenanceProfile.tsx` | mismas rutas/páginas | Portar cabecera, edición de perfil, cambio de contraseña, avatar, preferencias y verificación de correo con API; las secciones estadísticas/listados de módulos de otras specs no se conectan en la 001 y se completan en sus specs. |
| `layouts/ClientLayout.tsx`, `TrainerLayout.tsx`, `AdminLayout.tsx`, `MaintenanceLayout.tsx`, `LayoutShell.tsx` | `layouts/...` | Portar estructura visual, sidebar/header, `ProfileMenu` y selector de perfil cuando se necesiten portales protegidos en esta spec; los enlaces a módulos aún no implementados se incorporan en sus specs. |
| `features/settings/rolePermissions.ts` | `features/settings/permissionsCatalog.ts` (constantes UI) | Mantener catálogo de módulos/etiquetas/descripciones para la matriz; la fuente de permisos efectivos es la API, no el store. |
| `features/settings/preferences.ts`, `securitySettings.ts`, `features/profile/*`, `features/accounts/*` | reemplazados por `features/` con hooks API | Eliminar stores `localStorage` de dominio, contraseñas temporales, `data/employees`, `data/users` y atajos demo. |

## Archivos mock que NO se usan como fuente de datos

- No se importan `mockup/v4/src/data/*` en `frontend/src`.
- No se usan `features/accounts/accountsStore.ts`, `accountEmails.ts`, `features/clients/clientsStore.ts`, `features/settings/auditLog.ts`, `securitySettings.ts` (store), `preferences.ts` (store), `rolePermissions.ts` (store) como almacenamiento; solo se conservan constantes de presentación cuando sean etiquetas puras.
- No se mantienen usuarios demo, contraseñas temporales, listas de cuentas de prueba ni credenciales visibles en la UI.

## Campos del mockup en el contrato de esta spec

Los campos editables del perfil del mockup que pertenecen a esta spec se amplían primero en `docs/api/openapi.yaml` (T002): `lastName`, `name`, `email`, `phone`, `sex`, `birthDate`, `address`, `city`, `postalCode`, `goal`, `weight`, `targetWeight`, `frequency`, `skills`, `certifications`, `languages` y `bio`; `UserSummary` incorpora `avatarUrl` y `joinedAt` como campos de solo lectura. Los campos de ficha de cliente o empleado que no formen parte de este perfil (por ejemplo, datos específicos de negocio de las specs 003/004) conservan la estructura visual del mockup y se conectan en su spec correspondiente, sin datos mock como fuente de verdad.

## Rutas y experiencia de esta spec

- `/login`: página exacta del mockup sin atajos demo, con login, recuperación, activación y 2FA.
- Rutas públicas de activación/recuperación/verificación según enlaces de correo con la misma línea visual del mockup.
- Portales protegidos por rol (`/client/*`, `/trainer/*`, `/admin/*`, `/maintenance/*`): estructura/layout del mockup; en esta spec las rutas de perfil/seguridad/roles y las landing mínimas; el resto de rutas se incorporan en sus specs sin romper la paridad.
- Selector de perfil en cabecera según mockup; el perfil activo y los permisos vienen de la API.
- Tema claro/oscuro, foco visible, responsive 390–1440, español de España y estados de carga/vacío/error/éxito de los componentes del mockup.

## Verificación de paridad

1. Revisión visual y funcional lado a lado con `mockup/v4` de login, recuperación, perfil, 2FA y roles/permisos en claro/oscuro y 390/1440 px.
2. Tests Vitest de componentes/páginas portadas comprueban textos, jerarquía, estados y llamadas API (sin `localStorage` de dominio).
3. Búsqueda en `frontend/src` que confirme ausencia de imports desde `mockup/v4/src/data/*` y ausencia de credenciales/usuarios demo.
4. Flujos de esta spec funcionando contra backend real en Docker; las pantallas de otras specs se verifican en sus propias specs con la misma paridad.
