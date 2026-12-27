# Feature 003 — Empleados, horarios y vacaciones

## Descripción

Gestión del personal del gimnasio: alta y edición de empleados, asignación de roles y perfiles, horarios, planificación de actividades, clases y calendario de vacaciones con filtrado por rol.

---

## HU-01 — Gestionar empleados

**Prioridad:** Must
**Requisitos relacionados:** RF-22

### Historia de usuario

> Como administrador o recepcionista,
> quiero crear, editar y desactivar empleados,
> para mantener actualizada la plantilla y sus roles.

### Criterios de aceptación

- Se pueden crear empleados con datos personales, contacto y roles.
- Los roles disponibles incluyen los perfiles, recepción y mantenimiento.
- Se puede editar y desactivar un empleado.
- Al crear un empleado se registra su correo de acceso.
- Los emails no se duplican con clientes ni con otros empleados.

---

## HU-02 — Consultar y filtrar empleados

**Prioridad:** Must
**Requisitos relacionados:** RF-23

### Historia de usuario

> Como administrador o recepcionista,
> quiero buscar, filtrar y ordenar el listado de empleados,
> para localizar al personal por rol o nombre.

### Criterios de aceptación

- Se puede buscar por nombre o email.
- Se puede filtrar por rol.
- Se puede ordenar por nombre o por rol.
- El listado muestra rol, horario, estado y clases asignadas.
- Se puede cambiar entre vista de tabla y vista de calendario de vacaciones.

---

## HU-03 — Gestionar horarios, disponibilidad y planificación

**Prioridad:** Should
**Requisitos relacionados:** RF-24

### Historia de usuario

> Como administrador,
> quiero asignar horarios y disponibilidad al personal,
> para planificar su actividad y evitar conflictos.

### Criterios de aceptación

- El administrador puede definir turnos y disponibilidad.
- La planificación muestra las actividades del empleado por día.
- El personal consulta su agenda semanal con turno y actividades.
- Se detectan conflictos con clases, vacaciones o actividades planificadas.

---

## HU-04 — Asignar clases y materiales al personal

**Prioridad:** Must
**Requisitos relacionados:** RF-25

### Historia de usuario

> Como administrador,
> quiero asignar clases y materiales al personal,
> para que cada instructor tenga configurada su actividad.

### Criterios de aceptación

- El administrador puede asignar tipos de clase al personal.
- Los instructores solo ven las clases correspondientes a su perfil.
- Los materiales se asocian a las clases y al equipamiento del gimnasio.
- Los cambios se reflejan en el portal del instructor.

---

## HU-05 — Gestionar las vacaciones de un empleado

**Prioridad:** Should
**Requisitos relacionados:** RF-26

### Historia de usuario

> Como administrador,
> quiero registrar y consultar los periodos de vacaciones de un empleado,
> para conocer su disponibilidad.

### Criterios de aceptación

- Cada empleado puede tener uno o varios periodos de vacaciones con inicio y fin.
- Las vacaciones se consultan desde la ficha del empleado.
- La planificación del personal tiene en cuenta las vacaciones.
- Los periodos se muestran en el calendario de vacaciones.

---

## HU-06 — Filtrar el calendario de vacaciones por rol

**Prioridad:** Must
**Requisitos relacionados:** RF-27

### Historia de usuario

> Como administrador o recepcionista,
> quiero filtrar el calendario de vacaciones por rol,
> para consultar la disponibilidad de cada colectivo y detectar días sin cobertura.

### Criterios de aceptación

- El calendario permite seleccionar **Todos los roles** o un rol concreto.
- El filtro actualiza los vacacionistas mostrados en cada día.
- El contador de personal disponible y los días sin cobertura se calculan solo con los empleados filtrados.
- El listado mensual de vacaciones y la tarjeta de cobertura muestran el rol seleccionado.
- Los empleados con varios roles aparecen en cada rol que tienen.
- Los empleados inactivos no aparecen en el calendario ni en los roles disponibles.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Gestionar empleados | RF-22 | Must |
| HU-02 — Consultar y filtrar empleados | RF-23 | Must |
| HU-03 — Horarios y planificación | RF-24 | Should |
| HU-04 — Asignar clases y materiales | RF-25 | Must |
| HU-05 — Vacaciones por empleado | RF-26 | Should |
| HU-06 — Filtro de vacaciones por rol | RF-27 | Must |
