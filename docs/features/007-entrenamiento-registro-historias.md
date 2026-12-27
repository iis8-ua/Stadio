# Feature 007 — Entrenamiento activo y registro del entrenador

## Descripción

Comprende la ejecución de un entrenamiento por parte del cliente y el registro persistente de entrenamientos personales por parte del entrenador asignado, incluidos pesos, series y notas.

---

## HU-01 — Ejecutar un entrenamiento activo

**Prioridad:** Must
**Requisitos relacionados:** RF-41

### Historia de usuario

> Como cliente,
> quiero ejecutar mi rutina registrando cada serie,
> para seguir mi sesión de entrenamiento.

### Criterios de aceptación

- El cliente inicia el entrenamiento desde una rutina.
- Puede marcar series como completadas y editar peso, repeticiones, descanso, RIR y RPE.
- Puede añadir notas por ejercicio y añadir ejercicios de la biblioteca.
- Dispone de temporizador de descanso y cronómetro de sesión.
- Al finalizar ve un resumen con ejercicios, series, duración y volumen.
- El cliente con PT ve un aviso de que su entrenador registra las sesiones.

---

## HU-02 — Consultar el historial de entrenamientos

**Prioridad:** Must
**Requisitos relacionados:** RF-42

### Historia de usuario

> Como cliente,
> quiero consultar mi historial de entrenamientos,
> para revisar mis sesiones y su evolución.

### Criterios de aceptación

- El historial muestra rutina, fecha, duración, volumen, ejercicios y series.
- Los entrenamientos registrados por el entrenador incluyen su nombre.
- El historial se integra en el perfil, progreso, calendario y estadísticas.
- Se pueden consultar los detalles de series y notas de cada sesión.
- Los datos de un cliente no son visibles para otros clientes.

---

## HU-03 — Iniciar el registro de un entrenamiento como entrenador

**Prioridad:** Must
**Requisitos relacionados:** RF-43

### Historia de usuario

> Como entrenador personal,
> quiero iniciar el entrenamiento de mi cliente usando la rutina asignada a hoy,
> para registrar la sesión real sin que el cliente tenga que hacerlo.

### Criterios de aceptación

- Solo el entrenador personal asignado y con cliente PT puede iniciar el registro.
- El entrenador accede desde la ficha del cliente.
- Se utiliza la rutina asignada al día actual en el calendario del cliente.
- Si no hay rutina asignada a hoy, el botón queda deshabilitado y se indica que debe asignarla en el calendario.
- Si se accede por URL sin rutina para hoy, se muestra un aviso y no se inicia el entrenamiento.
- No existe selector intermedio de rutinas.

---

## HU-04 — Guardar el entrenamiento y sus pesos

**Prioridad:** Must
**Requisitos relacionados:** RF-44

### Historia de usuario

> Como entrenador personal,
> quiero guardar las series, pesos, repeticiones, notas y duración de la sesión,
> para que queden en el historial del cliente.

### Criterios de aceptación

- El entrenador puede editar series, pesos, repeticiones y notas durante la sesión.
- Al finalizar se guarda el entrenamiento con fecha, duración y volumen calculado.
- El registro se vincula al cliente y al entrenador que lo realiza.
- Solo el entrenador asignado puede registrar; otro entrenador recibe un error.
- Un cliente PT no puede autorregistrar el entrenamiento persistente.
- El entrenamiento guardado aparece en el historial y muestra quién lo registró.
- Las series sin repeticiones válidas se rechazan con un mensaje claro.

---

## HU-05 — Guardar entrenamientos propios de clientes no PT

**Prioridad:** Must
**Requisitos relacionados:** RF-105

### Historia de usuario

> Como cliente sin complemento PT,
> quiero guardar mis propios entrenamientos,
> para conservar mi historial y consultar mi progreso.

### Criterios de aceptación

- Un cliente sin complemento PT puede finalizar y guardar su entrenamiento en su historial.
- El registro incluye rutina, fecha, duración, volumen, ejercicios y series realizadas.
- Un cliente con complemento PT no puede guardar el entrenamiento por su cuenta; el aviso indica que lo registra su entrenador personal.
- Los entrenamientos guardados se integran en progreso y estadísticas del cliente.
- Los datos de un cliente no son visibles para otros clientes.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Ejecutar entrenamiento activo | RF-41 | Must |
| HU-02 — Historial de entrenamientos | RF-42 | Must |
| HU-03 — Iniciar registro como entrenador | RF-43 | Must |
| HU-04 — Guardar entrenamiento | RF-44 | Must |
| HU-05 — Entrenamientos propios de clientes no PT | RF-105 | Must |
