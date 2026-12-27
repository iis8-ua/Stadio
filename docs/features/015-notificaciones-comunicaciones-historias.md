# Feature 015 — Notificaciones y comunicaciones

## Descripción

Sistema de notificaciones internas y externas: bandejas por rol, campana sincronizada, tipos configurables, comunicados por roles y envío por correo electrónico y push según reglas configuradas.

---

## HU-01 — Gestionar la bandeja unificada de administración y recepción

**Prioridad:** Must
**Requisitos relacionados:** RF-69

### Historia de usuario

> Como administrador o recepcionista,
> quiero consultar y gestionar las notificaciones del centro,
> para atender avisos y comunicados de forma centralizada.

### Criterios de aceptación

- Administración y recepción comparten la bandeja unificada de notificaciones.
- Se puede buscar y filtrar por tipo, estado, categoría y periodo.
- Se puede abrir el detalle de una notificación.
- Se puede marcar como leída/no leída, archivar, restaurar y eliminar.
- Las acciones quedan reflejadas y sincronizadas con la campana.

---

## HU-02 — Consultar notificaciones por rol

**Prioridad:** Must
**Requisitos relacionados:** RF-70

### Historia de usuario

> Como cliente, personal o mantenimiento,
> quiero consultar mis notificaciones y avisos,
> para estar al día de cambios y comunicados que me afectan.

### Criterios de aceptación

- Cada rol dispone de su bandeja de notificaciones.
- La campana muestra el número de notificaciones no leídas.
- Se puede marcar una notificación como leída o no leída.
- Se puede archivar, restaurar o eliminar según corresponda.
- Las notificaciones de comunicados se diferencian de los avisos personales.

---

## HU-03 — Configurar tipos de notificación

**Prioridad:** Should
**Requisitos relacionados:** RF-71

### Historia de usuario

> Como administrador,
> quiero configurar los tipos de notificación y su estilo,
> para adaptar las categorías de avisos del gimnasio.

### Criterios de aceptación

- Se pueden crear, editar, activar y desactivar tipos de notificación.
- Cada tipo tiene nombre, descripción, categoría, color/estilo e icono o variante.
- Los tipos activos se ofrecen al crear avisos y comunicados.
- Los tipos desactivados dejan de ofrecerse sin borrar el histórico.
- Los cambios quedan auditados.

---

## HU-04 — Enviar comunicados por roles

**Prioridad:** Should
**Requisitos relacionados:** RF-72

### Historia de usuario

> Como administrador o recepcionista,
> quiero enviar comunicados a uno, varios o todos los roles,
> para comunicar información relevante de forma segmentada.

### Criterios de aceptación

- Se puede seleccionar uno, varios o todos los roles destinatarios.
- Se puede filtrar el destino de entrenadores por perfil cuando aplique.
- El comunicado incluye título, contenido, tipo y fecha.
- Los destinatarios reciben la notificación en su bandeja correspondiente.
- Se conserva un histórico de comunicados enviados.
- Solo los perfiles autorizados pueden enviar comunicados.

---

## HU-05 — Enviar notificaciones por correo y push

**Prioridad:** Should
**Requisitos relacionados:** RF-73

### Historia de usuario

> Como administrador,
> quiero configurar y activar los canales de correo y push,
> para que los avisos lleguen también fuera de la aplicación.

### Criterios de aceptación

- Los canales disponibles son in-app, correo electrónico y push.
- Las reglas permiten activar/desactivar cada canal y configurar antelación cuando aplique.
- El backend realiza el envío real mediante los servicios configurados.
- Si un canal no está configurado no se ofrece como disponible.
- Los secretos de integración se gestionan en el backend.
- Los envíos fallidos quedan registrados para diagnóstico.

---

## HU-06 — Generar avisos automáticos

**Prioridad:** Should
**Requisitos relacionados:** RF-74

### Historia de usuario

> Como usuario de STADIO,
> quiero recibir avisos automáticos de los cambios que me afectan,
> para estar informado sin revisar manualmente cada módulo.

### Criterios de aceptación

- Al crear una cuenta se registra/envía el aviso de acceso.
- Las cancelaciones y reubicaciones de clases notifican al cliente afectado.
- Las incidencias graves notifican a clientes; las demás al personal correspondiente.
- Las solicitudes y respuestas de sesiones PT/check-up notifican al cliente y al entrenador.
- Los pagos confirmados, fallidos y reembolsados generan avisos al cliente y a administración/recepción cuando corresponda.
- Los avisos respetan las reglas y canales configurados; en desarrollo se usa Mailpit/SMTP local y push simulado, y en producción proveedores reales.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Bandeja admin/recepción | RF-69 | Must |
| HU-02 — Bandejas por rol y campana | RF-70 | Must |
| HU-03 — Tipos configurables | RF-71 | Should |
| HU-04 — Comunicados por roles | RF-72 | Should |
| HU-05 — Canales correo y push | RF-73 | Should |
| HU-06 — Avisos automáticos | RF-74 | Should |
