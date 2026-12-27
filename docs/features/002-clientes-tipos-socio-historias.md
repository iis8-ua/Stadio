# Feature 002 — Clientes y tipos de socio

## Descripción

Comprende la gestión de clientes por parte de administración y recepción, su ficha integral y el modelo de tipo de socio con complementos activables que controlan el acceso a las distintas áreas de la aplicación.

---

## HU-01 — Gestionar clientes

**Prioridad:** Must
**Requisitos relacionados:** RF-15

### Historia de usuario

> Como administrador o recepcionista,
> quiero crear, editar, desactivar y reactivar clientes,
> para mantener actualizada la cartera de socios del gimnasio.

### Criterios de aceptación

- Administración y recepción pueden crear clientes con sus datos personales y contacto.
- Se valida que el email sea válido y no esté duplicado entre clientes y empleados.
- Se puede editar la información de un cliente existente.
- Se puede desactivar y reactivar un cliente.
- Las acciones relevantes quedan reflejadas en la ficha y en auditoría.

---

## HU-02 — Buscar, filtrar, ordenar y exportar clientes

**Prioridad:** Must
**Requisitos relacionados:** RF-16

### Historia de usuario

> Como administrador o recepcionista,
> quiero buscar y filtrar el listado de clientes,
> para localizar rápidamente a un socio y consultar su estado.

### Criterios de aceptación

- El listado permite buscar por nombre o email.
- Permite filtrar por estado, entrenador personal asignado y tipo de socio.
- Permite ordenar por nombre u otros criterios disponibles.
- Muestra el número de resultados y permite limpiar filtros.
- Permite exportar el listado en formato CSV.

---

## HU-03 — Consultar la ficha integral del cliente

**Prioridad:** Must
**Requisitos relacionados:** RF-17

### Historia de usuario

> Como administrador, recepcionista o entrenador autorizado,
> quiero consultar una ficha completa del cliente,
> para conocer su situación y su actividad en el gimnasio.

### Criterios de aceptación

- La ficha muestra datos personales, contacto, tipo de socio y complementos.
- Muestra entrenador personal asignado, si existe.
- Muestra nivel deportivo cuando el cliente tiene Pádel o Tenis.
- Muestra tarjeta de comportamiento cuando corresponde.
- Incluye progreso, historial de entrenamientos, reservas y actividad reciente.
- Los datos visibles respetan los permisos del rol que consulta.

---

## HU-04 — Gestionar el tipo de socio y sus complementos

**Prioridad:** Must
**Requisitos relacionados:** RF-18, RF-19

### Historia de usuario

> Como administrador o recepcionista,
> quiero activar o desactivar los complementos del tipo de socio de un cliente,
> para reflejar los servicios que tiene contratados.

### Criterios de aceptación

- Todo cliente parte del tipo de socio base **Stadio**: sala, actividades dirigidas y piscina.
- Se pueden activar o desactivar los complementos **SCT**, **Pádel**, **Tenis** y **Personal Trainer (PT)**.
- La etiqueta del tipo de socio se compone como `Stadio + complemento(s)`.
- Los cambios se guardan y se muestran de inmediato en la ficha y en el listado.
- Los complementos activos determinan las opciones y permisos funcionales del cliente.

---

## HU-05 — Consultar el tipo de socio desde el cliente

**Prioridad:** Should
**Requisitos relacionados:** RF-20, RF-21

### Historia de usuario

> Como cliente,
> quiero consultar mi tipo de socio y los complementos activos,
> para saber qué servicios y áreas tengo disponibles.

### Criterios de aceptación

- El cliente ve su tipo de socio y complementos en su perfil.
- Las áreas no incluidas en su tipo de socio muestran un aviso de acceso no disponible.
- SCT habilita reservas de Hyrox y CrossFit.
- Pádel y Tenis habilitan las áreas deportivas correspondientes.
- PT habilita el seguimiento con entrenador personal asignado.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Gestionar clientes | RF-15 | Must |
| HU-02 — Buscar, filtrar, ordenar y exportar | RF-16 | Must |
| HU-03 — Ficha integral del cliente | RF-17 | Must |
| HU-04 — Tipo de socio y complementos | RF-18, RF-19 | Must |
| HU-05 — Consulta por el cliente | RF-20, RF-21 | Should |
