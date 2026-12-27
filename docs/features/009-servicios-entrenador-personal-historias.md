# Feature 009 — Servicios de entrenador personal

## Descripción

Gestiona la asignación de entrenador personal, la reserva de sesiones personales y check-up, y la aceptación o rechazo de solicitudes por parte del entrenador.

---

## HU-01 — Asignar entrenador personal a un cliente

**Prioridad:** Must
**Requisitos relacionados:** RF-46

### Historia de usuario

> Como administrador,
> quiero asignar, cambiar o retirar el entrenador personal de un cliente,
> para que cada cliente PT tenga el seguimiento que le corresponde.

### Criterios de aceptación

- Administración puede asignar un entrenador personal activo a un cliente.
- Puede cambiar el entrenador asignado o retirarlo.
- El entrenador solo ve los clientes PT que tiene asignados.
- La ficha del cliente muestra el entrenador asignado.
- El cliente puede consultar y solicitar o cancelar el servicio PT según el flujo disponible.

---

## HU-02 — Reservar una sesión de entrenamiento personal

**Prioridad:** Should
**Requisitos relacionados:** RF-47

### Historia de usuario

> Como cliente,
> quiero reservar una sesión de 60 minutos con un entrenador personal disponible,
> para recibir un entrenamiento personalizado.

### Criterios de aceptación

- El cliente puede elegir servicio de entrenamiento personal y entrenador disponible.
- Las sesiones tienen una duración de 60 minutos.
- Solo se ofrecen horarios disponibles según la agenda del entrenador.
- La reserva queda incluida en el servicio de socio sin pasarela de pago.
- El cliente ve sus sesiones en “Mis reservas” y recibe confirmación o aviso de estado.
- No se permiten solapamientos con otras reservas del cliente o del entrenador.

---

## HU-03 — Solicitar un check-up Technogym

**Prioridad:** Should
**Requisitos relacionados:** RF-48

### Historia de usuario

> Como cliente,
> quiero solicitar un check-up Technogym de 30 minutos,
> para complementar mi seguimiento con una valoración.

### Criterios de aceptación

- El cliente puede solicitar un check-up desde el módulo de entrenamiento.
- La duración del check-up es de 30 minutos.
- El precio del check-up es configurable por administración, con 12 € como valor inicial.
- El pago del check-up se realiza mediante Stripe en modo de pruebas; la solicitud queda pendiente hasta confirmar el pago y la aceptación del entrenador.
- La solicitud aparece en “Mis reservas” con su estado de pago y de confirmación.
- El cliente puede consultar la evolución de su solicitud y reintentar el pago si falla.

---

## HU-04 — Responder solicitudes de sesiones PT y check-up

**Prioridad:** Should
**Requisitos relacionados:** RF-49

### Historia de usuario

> Como entrenador personal,
> quiero aceptar o rechazar solicitudes de sesiones personales y check-up,
> para gestionar mi disponibilidad y avisar al cliente.

### Criterios de aceptación

- El entrenador ve las solicitudes pendientes en su bandeja de sesiones.
- Puede aceptar o rechazar una solicitud.
- Al rechazar se solicita un motivo.
- El cliente recibe una notificación con el resultado.
- El estado de la solicitud se actualiza en “Mis reservas” y en el panel del entrenador.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Asignación de entrenador | RF-46 | Must |
| HU-02 — Sesión de entrenamiento personal | RF-47 | Should |
| HU-03 — Check-up Technogym | RF-48 | Should |
| HU-04 — Aceptar o rechazar solicitudes | RF-49 | Should |
