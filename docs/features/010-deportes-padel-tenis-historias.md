# Feature 010 — Deportes: pádel y tenis

## Descripción

Gestiona los niveles deportivos, el perfil deportivo del cliente, las reservas controladas de clases, pistas y entrenamientos personales de pádel/tenis, los bonos y la operativa del monitor deportivo.

---

## HU-01 — Configurar niveles y perfil deportivo

**Prioridad:** Must
**Requisitos relacionados:** RF-50

### Historia de usuario

> Como administrador o cliente,
> quiero disponer de niveles configurables por deporte y de un perfil deportivo,
> para adecuar las reservas al nivel real del jugador.

### Criterios de aceptación

- Administración puede configurar las categorías de nivel de pádel y tenis, su orden y estado.
- El cliente puede completar un cuestionario inicial que calcula o propone su nivel.
- El perfil deportivo muestra el nivel del cliente por deporte.
- Los niveles se utilizan como criterio en las reservas de clases y torneos.
- El cliente solo ve las áreas de los deportes incluidos en su tipo de socio.

---

## HU-02 — Ajustar manualmente el nivel deportivo

**Prioridad:** Should
**Requisitos relacionados:** RF-51

### Historia de usuario

> Como entrenador o monitor,
> quiero ajustar el nivel de un cliente en incrementos de 0,1,
> para corregir su clasificación según su evolución.

### Criterios de aceptación

- El ajuste manual está disponible desde el contexto de asistencia al cliente.
- Los incrementos se realizan en pasos de 0,1 dentro de los límites del nivel.
- Se registra el motivo, el autor y la fecha del ajuste.
- El historial de cambios de nivel es consultable.
- El nuevo nivel se aplica en las siguientes reservas y torneos.

---

## HU-03 — Reservar clases, pistas y entrenamientos deportivos

**Prioridad:** Must
**Requisitos relacionados:** RF-52, RF-53

### Historia de usuario

> Como cliente con complemento de pádel o tenis,
> quiero reservar clases, pistas y entrenamientos personales válidos para mi nivel,
> para practicar mi deporte según mis condiciones.

### Criterios de aceptación

- Las clases de pádel/tenis muestran nivel, categoría, horario, plazas y estado.
- Las reservas validan aforo, nivel y categoría/género; el cliente puede reservar siempre que su nivel no supere el nivel máximo de la sesión.
- La categoría **Femenino** admite mujeres, **Masculino** hombres y **Adultos/Mixto** ambos.
- Si el nivel o categoría no es compatible, la clase se muestra como no compatible y no se puede reservar.
- El complemento Pádel o Tenis es obligatorio para reservar en el deporte correspondiente.
- Se muestran estados de disponible, completa y no compatible.
- Las reservas de pistas y entrenamientos respetan disponibilidad y solapamientos.

---

## HU-04 — Gestionar bonos de entrenamiento personal

**Prioridad:** Should
**Requisitos relacionados:** RF-54

### Historia de usuario

> Como cliente con complemento deportivo,
> quiero comprar o disponer de bonos de sesiones y consultar su saldo,
> para organizar mis entrenamientos personales.

### Criterios de aceptación

- La modalidad de entrenamiento personal permite sesión individual o bonos de 4 y 8 sesiones; las sesiones individuales y bonos con precio se pagan con Stripe en modo de pruebas.
- El bono queda activo cuando el pago se confirma; si caduca o falla el pago, la plaza no queda consumida.
- Al reservar un bono se registra el total de sesiones disponibles.
- Las reservas consumen sesiones del bono cuando corresponde.
- El cliente ve sus bonos y saldo disponible.
- Las tarifas y condiciones se muestran en la pantalla de reserva.

---

## HU-05 — Gestionar clases y reservas como monitor deportivo

**Prioridad:** Must
**Requisitos relacionados:** RF-55

### Historia de usuario

> Como monitor deportivo,
> quiero gestionar mis clases y reservas de pádel/tenis,
> para controlar plazas, asistentes y ocupación.

### Criterios de aceptación

- El monitor ve sus sesiones deportivas y el listado de reservas.
- Puede consultar asistentes y ocupación de cada sesión.
- Puede editar las sesiones y plazas según permisos.
- Las acciones respetan el deporte asignado al monitor.
- Los cambios se reflejan en la disponibilidad del cliente.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Niveles y perfil deportivo | RF-50 | Must |
| HU-02 — Ajuste manual de nivel | RF-51 | Should |
| HU-03 — Reservas deportivas | RF-52, RF-53 | Must |
| HU-04 — Bonos de entrenamiento | RF-54 | Should |
| HU-05 — Gestión del monitor | RF-55 | Must |
