# Feature 018 — Dashboards y experiencia común

## Descripción

Define las pantallas de inicio de cliente y personal, así como las convenciones transversales de experiencia de usuario: tema, estados, feedback y navegación responsive.

---

## HU-01 — Consultar el dashboard del cliente

**Prioridad:** Must
**Requisitos relacionados:** RF-89

### Historia de usuario

> Como cliente,
> quiero consultar mi pantalla de inicio,
> para ver de un vistazo mi entrenamiento y mi próxima actividad.

### Criterios de aceptación

- El dashboard saluda al cliente y muestra su rutina actual.
- Muestra la próxima clase o reserva si existe.
- Ofrece accesos rápidos a entrenamiento, deportes, reservas y progreso.
- Si no hay próxima actividad se muestra un estado vacío con acciones.
- La información mostrada corresponde al cliente autenticado.

---

## HU-02 — Consultar el dashboard del entrenador según su perfil

**Prioridad:** Must
**Requisitos relacionados:** RF-90

### Historia de usuario

> Como personal,
> quiero disponer de un dashboard adaptado a mi perfil activo,
> para acceder a las tareas e indicadores relevantes de mi rol.

### Criterios de aceptación

- El entrenador personal ve clientes, sesiones próximas y rutinas pendientes.
- El instructor de clases ve clases de hoy, próximo bloque y su resumen de asistencia.
- El instructor de fitness ve el estado de sala, ocupación e incidencias.
- El monitor deportivo ve clases, reservas y torneos de sus deportes.
- Si el empleado cambia de perfil, el dashboard cambia a la vista correspondiente.

---

## HU-03 — Aplicar preferencias visuales y modo claro/oscuro

**Prioridad:** Should
**Requisitos relacionados:** RF-91

### Historia de usuario

> Como usuario,
> quiero elegir el tema visual y mis preferencias,
> para adaptar la interfaz a mis necesidades.

### Criterios de aceptación

- El usuario puede alternar entre modo claro y oscuro.
- El tema se mantiene al navegar por la aplicación.
- Las preferencias de visualización disponibles se aplican de forma coherente.
- Los cambios de tema no afectan a los datos del usuario.

---

## HU-04 — Mostrar estados de carga, vacío, error y éxito

**Prioridad:** Should
**Requisitos relacionados:** RF-92

### Historia de usuario

> Como usuario,
> quiero ver estados claros en cada vista,
> para saber si los datos se están cargando, no existen o han fallado.

### Criterios de aceptación

- Las vistas que cargan datos muestran un estado de carga cuando corresponde.
- Las listas vacías muestran un estado vacío con mensaje explicativo.
- Los errores muestran un mensaje comprensible y, cuando aplica, opción de reintentar.
- Las operaciones correctas muestran confirmación.
- Los estados son accesibles y visualmente coherentes.

---

## HU-05 — Recibir feedback ante acciones de escritura

**Prioridad:** Should
**Requisitos relacionados:** RF-93

### Historia de usuario

> Como usuario,
> quiero recibir confirmación o error al guardar cambios,
> para saber si mi acción se ha completado.

### Criterios de aceptación

- Las acciones de guardar, crear, editar, eliminar o enviar muestran un toast o confirmación.
- Las acciones destructivas solicitan confirmación previa.
- Los errores de validación se muestran junto al campo o en un aviso claro.
- Los botones se deshabilitan mientras la acción está en curso cuando corresponde.
- El resultado final es visible y coherente con el estado real de la interfaz.

---

## HU-06 — Navegar en escritorio y móvil

**Prioridad:** Must
**Requisitos relacionados:** RF-94

### Historia de usuario

> Como usuario,
> quiero poder usar STADIO en escritorio y en móvil,
> para acceder a la aplicación desde distintos dispositivos.

### Criterios de aceptación

- En escritorio se muestra sidebar de navegación.
- En móvil se ofrece menú lateral adaptable.
- El contenido es legible y usable entre 390 px y 1440 px.
- Las tablas y controles se adaptan o permiten desplazamiento cuando es necesario.
- Las rutas y acciones disponibles se mantienen según rol y perfil.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Dashboard del cliente | RF-89 | Must |
| HU-02 — Dashboard del entrenador | RF-90 | Must |
| HU-03 — Preferencias y tema | RF-91 | Should |
| HU-04 — Estados de vistas | RF-92 | Should |
| HU-05 — Feedback de acciones | RF-93 | Should |
| HU-06 — Navegación responsive | RF-94 | Must |
