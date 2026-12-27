# Contrato de roles y matriz de permisos

## Roles y perfiles

- **Roles globales**: `client`, `trainer`, `admin`, `reception`, `maintenance`.
- **Perfiles de personal** (`trainerProfiles`, solo rol `trainer`): `personal`, `class_instructor`, `fitness_instructor`, `sports_monitor`.
- Cada usuario tiene un rol global; los empleados de personal pueden tener uno o varios perfiles y un `activeProfile` que debe pertenecer a su lista.
- La matriz de permisos se almacena por clave de configuración: los roles globales `admin`, `reception`, `maintenance`, `client` y las claves de perfil `trainer` (perfil `personal`), `class_instructor`, `fitness_instructor`, `sports_monitor` (coherente con `mockup/v4/src/features/settings/rolePermissions.ts`).

## Identificadores de permisos (mockup/v4)

Los permisos usan los identificadores y agrupaciones del mockup para conservar la UI exacta:

- `dashboard.ver`, `dashboard.administrar`
- `clientes.ver`, `clientes.crear`, `clientes.editar`, `clientes.eliminar`, `clientes.gestionar`
- `empleados.ver`, `empleados.crear`, `empleados.editar`, `empleados.eliminar`, `empleados.gestionar`
- `clases.ver`, `clases.crear`, `clases.editar`, `clases.eliminar`, `clases.gestionar`
- `deportes.ver_reservas`, `deportes.crear`, `deportes.editar`, `deportes.eliminar`, `deportes.gestionar`
- `reservas.ver`, `reservas.reservar`, `reservas.gestionar`, `reservas.eliminar`, `reservas.administrar`
- `promociones.ver`, `promociones.crear`, `promociones.editar`, `promociones.eliminar`, `promociones.gestionar`
- `instalaciones.ver`, `instalaciones.crear`, `instalaciones.editar`, `instalaciones.eliminar`, `sala.gestionar`
- `analitica.ver`, `ia.usar`
- `notificaciones.ver`, `notificaciones.gestionar`
- `configuracion.ver`, `config.editar`, `roles.gestionar`

## Matriz por defecto

La semilla `RolePermissionSeeder` reproduce los valores iniciales de `DEFAULT_ROLES` del mockup:

| Rol | Resumen |
|---|---|
| `admin` | Todos los permisos. |
| `reception` | Todos excepto `promociones.*`, `instalaciones.*`, `sala.gestionar`, `configuracion.*`, `config.editar`, `roles.gestionar`. |
| `maintenance` | `dashboard.ver`. |
| `trainer` | Dashboard, clientes, clases, deportes, reservas, instalaciones/sala, analítica/IA. |
| `class_instructor` | Dashboard, clases, deportes.ver_reservas, instalaciones.ver. |
| `fitness_instructor` | Dashboard, instalaciones/sala, analítica/IA y consultas del mockup. |
| `sports_monitor` | Dashboard, deportes, reservas, clases e instalaciones según mockup. |
| `client` | Permisos de consulta/reserva propios según mockup. |

Los valores exactos se toman de `DEFAULT_ROLES` de `mockup/v4/src/features/settings/rolePermissions.ts`; si el mockup cambia, se actualiza la semilla y la matriz de pruebas.

## Reglas de autorización efectiva

- **Resolución**: `PermissionService` determina la clave de configuración: rol global; si el rol es `trainer`, usa `active_profile` (`personal` → `trainer`, el resto por su nombre). Los permisos efectivos son la lista de esa clave.
- **Backend autoridad**: cada controlador exige `auth:sanctum` + estado `active` + permiso/rol/perfil requerido mediante middleware/Policies. Ocultar rutas en React solo mejora la navegación.
- **Restricciones funcionales**:
  - `client`: solo su propio ámbito; no rutas de personal/admin/mantenimiento.
  - `trainer`: según perfil activo; entrenador personal solo sus clientes PT en futuras specs; en esta spec cambio de perfil y protección de rutas.
  - `reception`: no configuración, promociones ni gestión completa de instalaciones.
  - `maintenance`: solo su portal.
  - `admin`: matriz completa, con 2FA obligatoria.
- **Cambio de perfil**: `PATCH /me/active-profile` solo acepta perfiles asignados (`user_profiles`); si no, `403`/`422`, no modifica el activo y devuelve `AuthSession` actualizado.
- **Matriz configurable**: `GET /settings/roles` y `PUT /settings/roles` solo admin; los cambios se persisten en `role_permissions`, se aplican a las siguientes peticiones de los usuarios afectados y se registran en `audit_logs`.
- **Permisos críticos**: `configuracion.ver`, `config.editar`, `roles.gestionar` y el conjunto completo de `admin` no pueden quedar sin control; un `PUT` que los elimine de `admin` se rechaza con `422` sin modificar la matriz.
- **Frontend**: `AuthProvider` obtiene permisos/rol/perfil efectivos del backend; `RequireRole`/`RequireProfile` y el filtrado de menús usan esos datos; no se usan arrays de permisos mock como autoridad.

## Pruebas mínimas de permisos

- `GET/PUT /settings/roles` autenticación, autorización admin, validación, persistencia, protección de críticos y auditoría.
- Resolución de permisos por rol y perfil activo; cambio de perfil permitido/denegado.
- Acceso directo a rutas/acciones no permitidas devuelve 403 en backend y redirección/bloqueo en frontend.
- Matriz por defecto coincide con `mockup/v4` y es estable ante el seed idempotente.
