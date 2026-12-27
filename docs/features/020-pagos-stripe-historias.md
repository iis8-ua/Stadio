# Feature 020 — Pagos con Stripe

## Descripción

Integra Stripe en modo de pruebas para simular el pago de servicios con precio: bonos y sesiones individuales de entrenamiento personal de pádel/tenis, reservas de pista o instalación y check-up. La reserva o bono queda pendiente mientras se completa el pago y se confirma mediante webhook firmado e idempotente.

---

## HU-01 — Iniciar el pago de un servicio

**Prioridad:** Must
**Requisitos relacionados:** RF-98, RF-99

### Historia de usuario

> Como cliente,
> quiero pagar una reserva, un bono o un check-up con Stripe,
> para completar la contratación del servicio de forma segura.

### Criterios de aceptación

- Los servicios con precio muestran su importe antes de iniciar el pago.
- El cliente es redirigido a Stripe Checkout/PaymentIntent en modo de pruebas.
- El servicio queda en estado pendiente de pago.
- La plaza o hueco queda bloqueado durante 15 minutos.
- Si el pago caduca o falla, la plaza se libera y el servicio no se activa.
- El cliente puede reintentar el pago desde la reserva o bono.

---

## HU-02 — Confirmar el pago mediante webhook

**Prioridad:** Must
**Requisitos relacionados:** RF-101

### Historia de usuario

> Como sistema,
> quiero recibir y validar los eventos de Stripe,
> para confirmar el pago y activar el servicio de forma fiable.

### Criterios de aceptación

- El endpoint de webhook recibe eventos de Stripe sin autenticación de usuario, pero valida la firma secreta.
- Los eventos se procesan de forma idempotente; un evento repetido no duplica reservas, bonos, pagos ni notificaciones.
- Al confirmar el pago se actualiza el estado a pagado y se activa la reserva, bono o check-up.
- Los pagos fallidos, expirados o cancelados actualizan el estado y liberan la plaza.
- Los errores y reintentos quedan registrados para diagnóstico.
- No se almacenan datos de tarjeta; solo identificadores y estados de Stripe.

---

## HU-03 — Cancelación, reembolso y reubicación

**Prioridad:** Should
**Requisitos relacionados:** RF-102

### Historia de usuario

> Como cliente,
> quiero conocer el tratamiento de mi pago si cancelo o me reubican,
> para no sufrir cobros indebidos.

### Criterios de aceptación

- Si un servicio pagado se cancela antes del inicio, se simula un reembolso completo en Stripe Test Mode.
- Si una reserva pagada se reubica por cancelación de sesión, se mantiene el pago y no se realiza un cobro adicional.
- El estado del pago y del reembolso queda visible en “Mis reservas” y en el historial.
- Las acciones de cancelación y reembolso quedan auditadas.

---

## HU-04 — Configurar precios y consultar pagos

**Prioridad:** Should
**Requisitos relacionados:** RF-100, RF-103, RF-104

### Historia de usuario

> Como administrador o recepcionista,
> quiero configurar precios y consultar pagos,
> para gestionar los servicios de pago y resolver incidencias.

### Criterios de aceptación

- Administración puede configurar los precios de bonos, sesiones individuales, pistas y check-up.
- Los valores iniciales coinciden con las tarifas del mockup, incluido el check-up de 12 €.
- Administración y recepción consultan pagos, estados e historial asociados a reservas, bonos y check-ups.
- El cliente consulta sus pagos y puede reintentar los fallidos.
- Las claves de Stripe se configuran en backend y nunca se exponen en el frontend.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Iniciar pago | RF-98, RF-99 | Must |
| HU-02 — Confirmar por webhook | RF-101 | Must |
| HU-03 — Cancelación, reembolso y reubicación | RF-102 | Should |
| HU-04 — Precios y consulta de pagos | RF-100, RF-103, RF-104 | Should |
