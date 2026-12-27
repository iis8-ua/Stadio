# Feature 019 — Aplicación móvil nativa

## Descripción

La aplicación móvil nativa para iOS y Android forma parte del alcance de STADIO. Está disponible para todos los roles, consume la misma API REST documentada con OpenAPI que la aplicación web, utiliza autenticación mediante Bearer tokens de Sanctum y recibe notificaciones push. Cada rol dispone de una experiencia completa adaptada a sus funciones.

---

## HU-01 — Acceder a STADIO desde la app móvil

**Prioridad:** Must
**Requisitos relacionados:** RF-95

### Historia de usuario

> Como usuario de STADIO,
> quiero acceder a la aplicación móvil nativa con mi cuenta,
> para usar los servicios del gimnasio desde mi dispositivo.

### Criterios de aceptación

- La app móvil está disponible para iOS y Android para todos los roles: cliente, personal, administración, recepción y mantenimiento.
- El usuario puede iniciar y cerrar sesión mediante la API.
- La autenticación utiliza Bearer tokens de Sanctum con almacenamiento seguro en el dispositivo.
- La app respeta los roles, perfiles y permisos efectivos del usuario.
- Los errores de autenticación y permisos se muestran de forma clara.

---

## HU-02 — Usar las funcionalidades completas por rol

**Prioridad:** Must
**Requisitos relacionados:** RF-96

### Historia de usuario

> Como usuario de STADIO,
> quiero disponer en la app móvil de las funciones completas de mi rol,
> para trabajar desde el móvil con la misma capacidad que en la web.

### Criterios de aceptación

- El cliente dispone de inicio, reservas, entrenamiento, progreso, deportes, torneos, comunidad, notificaciones y perfil, además de los pagos con Stripe.
- El personal dispone de sus clientes, sesiones, clases, rutinas, agenda, incidencias y notificaciones según su perfil.
- Administración dispone de la gestión completa; recepción de su operativa permitida; mantenimiento de incidencias y equipos.
- Las operaciones respetan las mismas reglas de negocio, pagos y permisos que la web.
- Las notificaciones y estados se sincronizan con la API y la campana.

---

## HU-03 — Recibir notificaciones push

**Prioridad:** Should
**Requisitos relacionados:** RF-97

### Historia de usuario

> Como usuario de la app móvil,
> quiero recibir notificaciones push y gestionar mis preferencias,
> para estar informado de avisos, reservas y cambios relevantes.

### Criterios de aceptación

- La app solicita permiso para recibir notificaciones push.
- El token push se registra y asocia al usuario autenticado.
- El usuario recibe avisos según las reglas y canales configurados.
- El usuario puede gestionar sus preferencias de notificación.
- Al cerrar sesión o desinstalar se revoca o deja de utilizar el token cuando corresponda.
- La app puede consultar las notificaciones in-app desde su bandeja.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Acceso desde app móvil | RF-95 | Must |
| HU-02 — Funcionalidades principales del cliente | RF-96 | Must |
| HU-03 — Notificaciones push | RF-97 | Should |
