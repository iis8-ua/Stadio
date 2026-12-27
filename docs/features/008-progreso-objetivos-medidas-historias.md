# Feature 008 — Progreso, objetivos y medidas

## Descripción

Seguimiento de la evolución del cliente mediante gráficas de entrenamiento, objetivos personales y medidas corporales.

---

## HU-01 — Consultar la evolución y filtrar periodos

**Prioridad:** Must
**Requisitos relacionados:** RF-45

### Historia de usuario

> Como cliente,
> quiero consultar gráficas de mi evolución y filtrar por periodos,
> para comprobar mi progreso en cargas, volumen, frecuencia y peso corporal.

### Criterios de aceptación

- Se muestran métricas de entrenamientos, frecuencia, volumen y evolución de cargas.
- Se muestra evolución del peso corporal.
- Las gráficas permiten filtrar por periodos y comparar con periodos anteriores.
- Se muestran récords personales y distribución por grupos musculares cuando hay datos.
- La información procede de los entrenamientos registrados del cliente.
- Los periodos sin datos muestran un estado vacío claro.

---

## HU-02 — Gestionar objetivos personales

**Prioridad:** Should
**Requisitos relacionados:** RF-45

### Historia de usuario

> Como cliente,
> quiero crear y gestionar objetivos de entrenamiento o peso,
> para medir mi progreso frente a una meta.

### Criterios de aceptación

- El cliente puede crear objetivos de frecuencia, constancia, peso, fuerza, volumen o personalizados.
- Puede editar y eliminar sus objetivos.
- Cada objetivo muestra su progreso calculado a partir de los datos disponibles.
- Si no hay datos suficientes se indica que el objetivo está pendiente de datos.
- Los objetivos se guardan en el perfil del cliente.

---

## HU-03 — Registrar medidas corporales

**Prioridad:** Should
**Requisitos relacionados:** RF-45

### Historia de usuario

> Como cliente,
> quiero registrar mis medidas corporales,
> para consultar su evolución junto a mi progreso.

### Criterios de aceptación

- El cliente puede registrar medidas como peso, perímetros y masa magra.
- Se muestran gráficas y variaciones por periodo.
- Los campos opcionales pueden quedar vacíos sin invalidar el registro.
- Los datos de medidas solo son visibles para el cliente y para los perfiles autorizados.
- El cliente puede eliminar registros propios.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Evolución y filtros | RF-45 | Must |
| HU-02 — Objetivos personales | RF-45 | Should |
| HU-03 — Medidas corporales | RF-45 | Should |
