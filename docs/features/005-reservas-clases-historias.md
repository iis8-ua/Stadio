# Feature 005 — Reservas de clases

## Descripción

Permite a los clientes reservar y cancelar clases colectivas con control de plazas, y a administración o recepción consultar reservas, ocupación e historial.

---

## HU-01 — Reservar y cancelar una clase

**Prioridad:** Must
**Requisitos relacionados:** RF-32

### Historia de usuario

> Como cliente,
> quiero reservar una clase con plazas disponibles y poder cancelar mi reserva,
> para organizar mi asistencia al gimnasio.

### Criterios de aceptación

- El cliente puede reservar una sesión que tenga plazas disponibles.
- La reserva comprueba que el cliente cumple los requisitos de tipo de socio y clase.
- El cliente no puede mantener dos reservas activas para la misma sesión.
- El cliente puede cancelar su propia reserva antes de la clase.
- Tras reservar o cancelar se actualiza la ocupación de la sesión.

---

## HU-02 — Estados de disponibilidad e historial

**Prioridad:** Must
**Requisitos relacionados:** RF-33

### Historia de usuario

> Como cliente,
> quiero distinguir clases completas y reservas pasadas,
> para saber qué puedo reservar y qué ya ha finalizado.

### Criterios de aceptación

- Una clase sin plazas se muestra como **Clase completa**.
- No existe lista de espera.
- Las reservas de clases pasadas se muestran como **Finalizada**.
- El cliente consulta próximas reservas e historial.
- La leyenda y los colores del calendario reflejan los estados.

---

## HU-03 — Consultar reservas y ocupación desde administración

**Prioridad:** Should
**Requisitos relacionados:** RF-34

### Historia de usuario

> Como administrador o recepcionista,
> quiero consultar las reservas y la ocupación de las clases,
> para supervisar la actividad y atender incidencias.

### Criterios de aceptación

- Se puede consultar el listado de reservas por clase y periodo.
- Se muestra la ocupación y las plazas disponibles por sesión.
- Se puede consultar el historial y el estado de cada reserva.
- Se pueden filtrar y paginar los resultados.
- Los datos visibles respetan los permisos de recepción y administración.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Reservar y cancelar | RF-32 | Must |
| HU-02 — Estados e historial | RF-33 | Must |
| HU-03 — Administración de reservas | RF-34 | Should |
