# Feature 014 — Instalaciones, ocupación y mantenimiento

## Descripción

Gestiona espacios, pistas, salas y equipamiento; el registro y análisis de ocupación; las reservas de instalaciones; y el ciclo de incidencias y mantenimiento con sus notificaciones y roles.

---

## HU-01 — Gestionar espacios y plano del gimnasio

**Prioridad:** Should
**Requisitos relacionados:** RF-62

### Historia de usuario

> Como administrador,
> quiero gestionar salas, pistas, categorías y el plano del gimnasio,
> para mantener actualizada la distribución de las instalaciones.

### Criterios de aceptación

- Se pueden crear, editar y eliminar espacios y categorías de instalación.
- El plano permite colocar y organizar los espacios del gimnasio.
- Los cambios se reflejan en la vista de sala y en las reservas.
- Los espacios no disponibles no se ofrecen para reserva.
- Las acciones quedan auditadas.

---

## HU-02 — Gestionar equipamiento

**Prioridad:** Should
**Requisitos relacionados:** RF-63

### Historia de usuario

> Como administrador o mantenimiento,
> quiero gestionar los equipos y su estado,
> para conocer el equipamiento disponible y sus incidencias.

### Criterios de aceptación

- Se puede crear, editar y eliminar equipamiento indicando sala, tipo y estado.
- Los estados posibles incluyen disponible, mantenimiento, fuera de servicio y no disponible.
- El estado se refleja en la vista de sala y en las clases que usan ese material.
- Los cambios de estado quedan registrados.
- Mantenimiento puede consultar y actualizar los equipos desde su portal.

---

## HU-03 — Registrar incidencias y mantenimientos

**Prioridad:** Must
**Requisitos relacionados:** RF-64

### Historia de usuario

> Como administrador o instructor de fitness,
> quiero registrar incidencias y mantenimientos,
> para que el personal de mantenimiento pueda resolverlos.

### Criterios de aceptación

- Se puede registrar una incidencia con título, descripción, ubicación, área, severidad y responsable.
- Las severidades disponibles son baja, media, alta y crítica.
- Se pueden registrar mantenimientos preventivos o correctivos con su estado.
- Se puede editar o eliminar una incidencia según permisos.
- La incidencia muestra su estado abierto, en proceso o resuelta.
- Las acciones relevantes quedan en auditoría.

---

## HU-04 — Notificar y cerrar incidencias según rol y gravedad

**Prioridad:** Must
**Requisitos relacionados:** RF-65

### Historia de usuario

> Como miembro del personal,
> quiero que las incidencias se notifiquen al rol adecuado y que mantenimiento pueda cerrarlas,
> para resolverlas con eficacia y sin avisar a clientes de incidencias leves.

### Criterios de aceptación

- Las incidencias graves generan notificación a los clientes cuando corresponda.
- Las incidencias no graves se notifican al personal correspondiente según el área.
- Administración recibe todas las incidencias.
- El personal de sala/fitness puede crear y borrar incidencias, pero no cerrar las que corresponden a mantenimiento.
- Mantenimiento recibe las notificaciones y puede marcar la incidencia como reparada o cerrada.
- El cambio de estado se refleja en la ficha y en el listado de incidencias.

---

## HU-05 — Registrar ocupación y analizar su evolución mensual

**Prioridad:** Must
**Requisitos relacionados:** RF-66

### Historia de usuario

> Como instructor de fitness o administrador,
> quiero registrar la ocupación por zonas y consultar gráficas mensuales,
> para analizar la afluencia y tomar decisiones de gestión.

### Criterios de aceptación

- El personal de sala puede registrar recuentos de ocupación por zona y franja horaria.
- La ocupación se representa sobre el plano y en listados.
- Administración dispone de gráficas y comparativas mensuales de ocupación.
- Se pueden consultar medias, picos y comparativas entre periodos.
- Los registros de ocupación se conservan para su análisis en la base de datos.

---

## HU-06 — Reservar instalaciones y pistas

**Prioridad:** Should
**Requisitos relacionados:** RF-67

### Historia de usuario

> Como cliente,
> quiero consultar y reservar instalaciones o pistas disponibles según mi complemento,
> para practicar mi actividad.

### Criterios de aceptación

- Se muestra la disponibilidad de pistas y espacios por fecha y franja.
- Los bloqueos por clases o mantenimiento no se ofrecen como disponibles.
- La reserva respeta el aforo y el complemento de socio requerido.
- Si la instalación tiene precio, el pago se realiza mediante Stripe en modo de pruebas y la plaza queda retenida hasta 15 minutos mientras se completa el pago.
- La reserva se confirma y aparece en “Mis reservas” con su estado de pago.
- Administración y recepción pueden consultar y gestionar las reservas de instalaciones.

---

## HU-07 — Consultar la ocupación actual

**Prioridad:** Should
**Requisitos relacionados:** RF-68

### Historia de usuario

> Como administrador,
> quiero consultar la ocupación actual del centro y sus salas,
> para supervisar el estado operativo del gimnasio.

### Criterios de aceptación

- El dashboard muestra la ocupación actual cuando existe un recuento válido.
- Se muestra la capacidad total y el porcentaje de ocupación.
- Si no hay recuento reciente se indica que no hay datos.
- La información se actualiza con los últimos registros de ocupación.
- Es visible para los perfiles con permisos suficientes.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Espacios y plano | RF-62 | Should |
| HU-02 — Equipamiento | RF-63 | Should |
| HU-03 — Incidencias y mantenimientos | RF-64 | Must |
| HU-04 — Notificaciones y cierre de incidencias | RF-65 | Must |
| HU-05 — Ocupación y gráficas mensuales | RF-66 | Must |
| HU-06 — Reserva de instalaciones | RF-67 | Should |
| HU-07 — Ocupación actual | RF-68 | Should |
