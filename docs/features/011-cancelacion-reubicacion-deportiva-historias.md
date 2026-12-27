# Feature 011 — Cancelación y reubicación de clases deportivas

## Descripción

Permite cancelar una sesión de pádel/tenis, reubicar a los clientes inscritos en clases futuras compatibles, notificar la reubicación y liberar la pista para reserva normal.

---

## HU-01 — Cancelar una sesión deportiva con reubicación

**Prioridad:** Must
**Requisitos relacionados:** RF-56

### Historia de usuario

> Como administrador o monitor asignado,
> quiero cancelar una sesión deportiva y reubicar a los inscritos,
> para no perjudicar a los clientes y dejar la pista disponible.

### Criterios de aceptación

- La cancelación está disponible para administración y para el monitor asignado a la sesión.
- Si la sesión tiene clientes inscritos, el sistema exige reubicar a todos antes de completar la cancelación.
- Las alternativas de reubicación son sesiones futuras con plazas, compatibles en nivel y categoría/género.
- La reubicación del cliente genera una notificación con el cambio de clase, fecha y horario.
- Si la reserva original estaba pagada, se mantiene el pago asociado y no se realiza un cobro adicional.
- Cuando todos los inscritos están reubicados, la sesión desaparece de las sesiones publicadas.
- El bloqueo de pista asociado se libera para que pueda reservarse como pista ordinaria.
- Si no hay inscritos, la cancelación puede completarse sin reubicaciones.
- Si no existen alternativas suficientes, se informa y no se deja la sesión en estado inconsistente.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Cancelación con reubicación | RF-56 | Must |
