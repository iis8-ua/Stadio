# Feature 006 — Rutinas, ejercicios y planificación

## Descripción

Incluye la biblioteca local de ejercicios, la creación y gestión de rutinas del entrenador y del cliente, y la planificación de rutinas en el calendario semanal.

---

## HU-01 — Consultar la biblioteca de ejercicios

**Prioridad:** Must
**Requisitos relacionados:** RF-37

### Historia de usuario

> Como cliente o entrenador,
> quiero consultar la biblioteca de ejercicios,
> para encontrar ejercicios adecuados al crear o revisar rutinas.

### Criterios de aceptación

- La biblioteca está disponible como catálogo local de la aplicación.
- Los ejercicios se organizan por grupo muscular.
- Se puede buscar por nombre y filtrar por grupo muscular.
- Se muestra la ficha del ejercicio con descripción, instrucciones, equipamiento e imagen/GIF.
- Se ofrecen alternativas del mismo grupo muscular.
- El usuario puede marcar y desmarcar ejercicios favoritos.

---

## HU-02 — Crear y editar rutinas de entrenador

**Prioridad:** Must
**Requisitos relacionados:** RF-38

### Historia de usuario

> Como entrenador personal,
> quiero crear y editar rutinas con series individuales,
> para planificar el entrenamiento de mis clientes.

### Criterios de aceptación

- El entrenador puede crear una rutina indicando nombre, objetivo, frecuencia y ejercicios.
- Cada ejercicio contiene series individuales con peso, repeticiones, descanso, RIR y RPE.
- Se pueden añadir, editar y eliminar ejercicios y series.
- Se puede duplicar una rutina.
- Se puede eliminar una rutina con confirmación.
- La rutina queda disponible en la biblioteca del entrenador.

---

## HU-03 — Planificar rutinas en un calendario semanal

**Prioridad:** Must
**Requisitos relacionados:** RF-39

### Historia de usuario

> Como entrenador personal,
> quiero asignar rutinas a días concretos de un cliente,
> para organizar su planificación semanal.

### Criterios de aceptación

- El entrenador dispone de un calendario semanal por cliente.
- Puede asignar una rutina de su biblioteca a un día concreto.
- Puede cambiar o quitar la rutina asignada a un día.
- Las asignaciones se reflejan en la ficha del cliente y en su portal.
- La rutina asignada a **hoy** se usa como base para el registro de entrenamientos del entrenador.

---

## HU-04 — Consultar y crear rutinas propias del cliente

**Prioridad:** Should
**Requisitos relacionados:** RF-40

### Historia de usuario

> Como cliente,
> quiero consultar mi rutina asignada y crear mis propias rutinas,
> para adaptar mi entrenamiento a mis necesidades.

### Criterios de aceptación

- El cliente ve su rutina asignada y sus rutinas propias.
- Puede crear y editar rutinas propias seleccionando ejercicios de la biblioteca.
- Puede duplicar y eliminar rutinas propias.
- La rutina asignada se marca como tal.
- El cliente puede consultar el detalle de cada rutina y sus ejercicios.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Biblioteca de ejercicios | RF-37 | Must |
| HU-02 — Rutinas del entrenador | RF-38 | Must |
| HU-03 — Calendario semanal | RF-39 | Must |
| HU-04 — Rutinas del cliente | RF-40 | Should |
