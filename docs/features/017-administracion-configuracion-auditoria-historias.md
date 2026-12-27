# Feature 017 — Administración, configuración y auditoría

## Descripción

Agrupa el panel de administración y recepción, el portal de mantenimiento, la configuración del gimnasio, integraciones, notificaciones, seguridad, cuentas de acceso y auditoría.

---

## HU-01 — Consultar el dashboard administrativo

**Prioridad:** Must
**Requisitos relacionados:** RF-80

### Historia de usuario

> Como administrador o recepcionista,
> quiero consultar el dashboard con indicadores del día,
> para supervisar la operativa del gimnasio.

### Criterios de aceptación

- Se muestran KPIs de clientes, clases de hoy, reservas de hoy, empleados e incidencias abiertas.
- Se muestra la ocupación actual si existe un recuento válido.
- Se listan las clases de hoy y las reservas próximas.
- Se muestra actividad reciente y clientes recientes cuando corresponda.
- Los accesos directos respetan los permisos del rol.

---

## HU-02 — Restringir el panel de recepción

**Prioridad:** Must
**Requisitos relacionados:** RF-81

### Historia de usuario

> Como recepcionista,
> quiero acceder únicamente a las secciones autorizadas del panel,
> para realizar la operativa diaria sin modificar configuraciones críticas.

### Criterios de aceptación

- Recepción accede a clientes, empleados, clases, reservas, deportes, comunidad y notificaciones según permisos.
- No accede a configuración, promociones ni gestión completa de instalaciones.
- Las rutas excluidas redirigen o muestran acceso no permitido.
- Las acciones no permitidas son rechazadas también en backend.

---

## HU-03 — Usar el portal de mantenimiento

**Prioridad:** Must
**Requisitos relacionados:** RF-82

### Historia de usuario

> Como personal de mantenimiento,
> quiero disponer de un portal con incidencias y equipos,
> para gestionar las reparaciones que me corresponden.

### Criterios de aceptación

- Mantenimiento accede a incidencias, equipos, notificaciones y perfil.
- Puede consultar y actualizar el estado de incidencias y equipos.
- Puede marcar incidencias como reparadas o cerradas.
- El portal no permite acceder a áreas administrativas no autorizadas.

---

## HU-04 — Configurar los datos del gimnasio

**Prioridad:** Must
**Requisitos relacionados:** RF-83

### Historia de usuario

> Como administrador,
> quiero editar los datos generales y configuración operativa del gimnasio,
> para mantener actualizada la información del centro.

### Criterios de aceptación

- Se pueden editar nombre, CIF/NIF, capacidad, dirección, contacto, precios de servicios (bonos, sesiones, check-up y pistas) y parámetros disponibles.
- Se validan campos obligatorios y valores numéricos.
- Los cambios se guardan y afectan a las vistas que usan esa configuración.
- La edición queda auditada.

---

## HU-05 — Configurar integraciones

**Prioridad:** Should
**Requisitos relacionados:** RF-84

### Historia de usuario

> Como administrador,
> quiero configurar las integraciones de correo, push y aplicación,
> para habilitar los canales externos de comunicación.

### Criterios de aceptación

- Se muestran las integraciones de correo, push, aplicación y Stripe con su estado.
- Se pueden rellenar y guardar sus campos de configuración.
- Las credenciales sensibles (incluidas las claves de Stripe) no se exponen en el frontend.
- Se puede comprobar la configuración cuando el backend lo permita.
- El estado configurado condiciona la disponibilidad de los canales y de los pagos.

---

## HU-06 — Configurar reglas de notificación

**Prioridad:** Should
**Requisitos relacionados:** RF-85

### Historia de usuario

> Como administrador,
> quiero configurar reglas y canales de notificación,
> para decidir qué avisos se envían y con qué antelación.

### Criterios de aceptación

- Se listan las reglas de notificación disponibles.
- Cada regla permite activarla, configurar antelación y seleccionar canales.
- Los canales no configurados no se pueden activar.
- Se valida que una regla activa tenga al menos un canal.
- Los cambios se guardan y quedan auditados.

---

## HU-07 — Gestionar seguridad, sesiones y preferencias

**Prioridad:** Should
**Requisitos relacionados:** RF-86

### Historia de usuario

> Como administrador,
> quiero gestionar la seguridad de mi cuenta y las sesiones activas,
> para proteger el acceso al sistema.

### Criterios de aceptación

- El administrador puede revisar y cerrar sesiones activas.
- Puede consultar y configurar la seguridad y 2FA según disponibilidad.
- Puede gestionar preferencias visuales del panel.
- Los cambios de seguridad relevantes quedan auditados.
- Las acciones críticas solicitan confirmación.

---

## HU-08 — Consultar la auditoría

**Prioridad:** Should
**Requisitos relacionados:** RF-87

### Historia de usuario

> Como administrador,
> quiero consultar el registro de auditoría,
> para revisar las acciones relevantes realizadas en el sistema.

### Criterios de aceptación

- Cada acción relevante registra usuario, acción, entidad, detalle y fecha.
- El listado permite filtrar y ordenar entradas.
- La auditoría es de solo lectura.
- Los perfiles sin permisos no pueden acceder al registro.
- El histórico se conserva en la base de datos.

---

## HU-09 — Reenviar el correo de acceso

**Prioridad:** Should
**Requisitos relacionados:** RF-88

### Historia de usuario

> Como administrador o recepcionista,
> quiero consultar o reenviar el correo de acceso de una cuenta,
> para ayudar a un cliente o empleado que no lo recibió.

### Criterios de aceptación

- La ficha de cuenta permite consultar el correo de acceso generado.
- Se puede reenviar el correo con nueva información o enlace de acceso.
- El reenvío queda registrado en el histórico de comunicaciones.
- La acción solo está disponible para perfiles autorizados.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Dashboard administrativo | RF-80 | Must |
| HU-02 — Restricciones de recepción | RF-81 | Must |
| HU-03 — Portal de mantenimiento | RF-82 | Must |
| HU-04 — Datos del gimnasio | RF-83 | Must |
| HU-05 — Integraciones | RF-84 | Should |
| HU-06 — Reglas de notificación | RF-85 | Should |
| HU-07 — Seguridad, sesiones y preferencias | RF-86 | Should |
| HU-08 — Auditoría | RF-87 | Should |
| HU-09 — Reenvío de correo de acceso | RF-88 | Should |
