# Feature 004 — Clases, materiales y gráficas

## Descripción

Gestiona las clases colectivas y sus sesiones, tipos de clase, materiales, conflictos de planificación y las gráficas de asistencia y ocupación del instructor.

---

## HU-01 — Gestionar tipos de clase

**Prioridad:** Must
**Requisitos relacionados:** RF-29

### Historia de usuario

> Como administrador,
> quiero crear, editar y activar o desactivar tipos de clase,
> para mantener actualizada la oferta de actividades dirigidas.

### Criterios de aceptación

- Se puede crear un tipo de clase con nombre, descripción, categoría, duración, capacidad y materiales.
- Se puede editar y activar o desactivar.
- No se permiten nombres duplicados.
- Al desactivar un tipo con sesiones futuras se solicita confirmación.
- Los cambios quedan auditados.

---

## HU-02 — Crear, editar y eliminar sesiones de clase

**Prioridad:** Must
**Requisitos relacionados:** RF-28

### Historia de usuario

> Como administrador,
> quiero programar sesiones de clase y editar su alcance,
> para ajustar el calendario sin afectar a sesiones no deseadas.

### Criterios de aceptación

- Se puede crear una sesión indicando tipo, fecha, hora, duración, capacidad, sala, instructor y materiales.
- Se puede editar una sesión individual, desde la sesión en adelante o toda la serie.
- Se puede eliminar una sesión o serie según permisos.
- La duración y la capacidad deben ser valores válidos.
- Las sesiones creadas aparecen en los calendarios correspondientes.

---

## HU-03 — Consultar el calendario de clases

**Prioridad:** Must
**Requisitos relacionados:** RF-30

### Historia de usuario

> Como usuario de STADIO,
> quiero consultar el calendario de clases,
> para conocer la programación disponible según mi rol.

### Criterios de aceptación

- El calendario muestra las sesiones con fecha, hora, clase, sala y ocupación.
- Clientes, personal y administración acceden según sus permisos.
- Las vistas de calendario permiten navegar por días o semanas.
- Las clases canceladas o pasadas no se muestran como disponibles.

---

## HU-04 — Controlar capacidad y conflictos

**Prioridad:** Must
**Requisitos relacionados:** RF-31

### Historia de usuario

> Como administrador,
> quiero que el sistema valide capacidad y conflictos,
> para evitar solapamientos y errores de planificación.

### Criterios de aceptación

- La capacidad de una sesión debe ser positiva y no inferior a las reservas activas.
- No se permite programar dos sesiones incompatibles en la misma sala y horario.
- No se permite asignar un instructor ocupado o de vacaciones.
- Si la clase alcanza el aforo se muestra como completa.
- El sistema informa del conflicto antes de guardar.

---

## HU-05 — Gestionar materiales desde el portal del instructor

**Prioridad:** Should
**Requisitos relacionados:** RF-35

### Historia de usuario

> Como instructor de clases,
> quiero consultar mis clases, asistentes y editar los materiales necesarios,
> para preparar correctamente cada sesión.

### Criterios de aceptación

- El instructor ve sus clases asignadas, con fecha, hora, sala, asistentes y ocupación.
- Puede consultar y editar los materiales de cada clase según permisos.
- Los materiales se eligen del listado de equipamiento disponible.
- Los cambios se guardan y se reflejan en la planificación.
- El instructor no puede modificar clases ajenas.

---

## HU-06 — Analizar asistencia y ocupación con filtros

**Prioridad:** Must
**Requisitos relacionados:** RF-36

### Historia de usuario

> Como instructor de clases,
> quiero filtrar las gráficas y métricas de asistencia y ocupación,
> para analizar una clase, un día o una franja horaria concreta.

### Criterios de aceptación

- El dashboard muestra evolución de asistencia y ocupación por clase.
- Se puede filtrar por clase concreta.
- Se puede filtrar por un día concreto mediante selector de fecha.
- Se puede filtrar por franja horaria usando controles nativos de hora desde/hasta.
- Al seleccionar un día, la gráfica muestra los datos por horas y compara con el mismo día de la semana anterior.
- Las tarjetas y listados de análisis se recalculan con los filtros.
- Las clases de hoy se mantienen como listado operativo sin filtrar.
- Se muestra un aviso si la hora final es anterior a la inicial y se ofrece limpiar filtros.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Tipos de clase | RF-29 | Must |
| HU-02 — Sesiones de clase | RF-28 | Must |
| HU-03 — Calendario | RF-30 | Must |
| HU-04 — Capacidad y conflictos | RF-31 | Must |
| HU-05 — Materiales del instructor | RF-35 | Should |
| HU-06 — Gráficas con filtros | RF-36 | Must |
