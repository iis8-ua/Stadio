# Feature 016 — Comunidad, promociones, IA y chatbot

## Descripción

Reúne las funcionalidades de fidelización y asistencia: comunidad interna, promociones, análisis inteligente basado en reglas para clientes y personal, y chatbot del cliente.

---

## HU-01 — Participar en la comunidad

**Prioridad:** Should
**Requisitos relacionados:** RF-75

### Historia de usuario

> Como cliente,
> quiero participar en la comunidad interna,
> para consultar logros, retos, niveles y actividad de otros miembros.

### Criterios de aceptación

- El cliente dispone de un perfil público de comunidad con nivel, puntos, logros y actividad.
- Se muestran rankings, retos y logros activos.
- El cliente puede unirse a retos y completar logros.
- Los puntos y niveles se actualizan según la actividad del cliente.
- El cliente controla la visibilidad de su actividad comunitaria cuando aplique.

---

## HU-02 — Gestionar comunidad desde administración

**Prioridad:** Should
**Requisitos relacionados:** RF-75

### Historia de usuario

> Como administrador,
> quiero gestionar los retos, logros y niveles de la comunidad,
> para mantener dinámica la participación de los clientes.

### Criterios de aceptación

- Administración puede crear, editar, activar y desactivar retos.
- Puede gestionar logros y su visibilidad.
- Puede configurar niveles y recompensas.
- Puede revisar la actividad de la comunidad.
- Los cambios se reflejan en la experiencia del cliente.

---

## HU-03 — Consultar y gestionar promociones

**Prioridad:** Should
**Requisitos relacionados:** RF-76

### Historia de usuario

> Como administrador,
> quiero crear y gestionar promociones y categorías,
> para comunicar ofertas y actividades a los clientes.

### Criterios de aceptación

- Administración puede crear, editar, activar, desactivar y eliminar promociones.
- Las promociones tienen título, descripción, categoría, condiciones, vigencia y enlace o acción.
- Se pueden configurar categorías de promoción.
- El cliente consulta promociones con filtros por categoría y detalle.
- Los clientes no pueden acceder a la gestión de promociones.

---

## HU-04 — Consultar el análisis inteligente del cliente

**Prioridad:** Should
**Requisitos relacionados:** RF-77

### Historia de usuario

> Como cliente,
> quiero consultar un análisis inteligente de mi evolución,
> para recibir recomendaciones de mejora.

### Criterios de aceptación

- El análisis usa reglas y heurísticas sobre los datos registrados.
- Detecta estancamientos, adherencia, equilibrio muscular y riesgos de recuperación.
- Muestra recomendaciones priorizadas y un resumen en la pantalla de progreso.
- Si no hay datos suficientes lo indica claramente.
- Las recomendaciones no sustituyen el criterio del entrenador.

---

## HU-05 — Consultar el análisis inteligente del personal

**Prioridad:** Should
**Requisitos relacionados:** RF-78

### Historia de usuario

> Como entrenador personal, instructor de fitness o monitor deportivo,
> quiero consultar análisis y recomendaciones de mi ámbito,
> para priorizar mi trabajo y mejorar la gestión.

### Criterios de aceptación

- El entrenador personal ve adherencia, evolución y prioridades de sus clientes.
- El instructor de fitness ve análisis de ocupación, equipamiento e incidencias.
- El monitor deportivo ve análisis de ocupación, solapamientos, plazas y recomendaciones.
- Los análisis se basan en datos reales del módulo correspondiente.
- Las conclusiones indican claramente cuándo no hay datos suficientes.

---

## HU-06 — Usar el chatbot del cliente

**Prioridad:** Should
**Requisitos relacionados:** RF-79

### Historia de usuario

> Como cliente,
> quiero hacer preguntas al chatbot sobre el gimnasio,
> para resolver dudas sobre horarios, clases, reservas e instalaciones.

### Criterios de aceptación

- El chatbot está disponible para el cliente desde la interfaz.
- Responde usando la información configurada y los datos disponibles del gimnasio.
- Cubre horarios, clases, reservas, instalaciones y servicios del centro.
- Ofrece sugerencias de preguntas frecuentes.
- Si no dispone de información suficiente, lo indica de forma clara.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Comunidad del cliente | RF-75 | Should |
| HU-02 — Gestión de comunidad | RF-75 | Should |
| HU-03 — Promociones | RF-76 | Should |
| HU-04 — IA del cliente | RF-77 | Should |
| HU-05 — IA del personal | RF-78 | Should |
| HU-06 — Chatbot del cliente | RF-79 | Should |
