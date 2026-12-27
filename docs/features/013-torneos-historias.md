# Feature 013 — Torneos

## Descripción

Gestión de torneos de pádel y tenis: creación y administración, inscripciones individuales o por parejas, búsqueda de pareja compatible y gestión de bracket y resultados.

---

## HU-01 — Crear y gestionar torneos

**Prioridad:** Must
**Requisitos relacionados:** RF-59

### Historia de usuario

> Como administrador,
> quiero crear y gestionar torneos de pádel y tenis,
> para organizar competiciones en el gimnasio.

### Criterios de aceptación

- Solo administración puede crear, editar y eliminar torneos.
- El torneo define nombre, descripción, deporte, formato, categoría, nivel mínimo, fecha, hora, plazo de inscripción, plazas y pista.
- El torneo no tiene precio de inscripción en el alcance actual.
- Se puede publicar, cerrar inscripciones, finalizar o eliminar según estado y permisos.
- Los clientes solo pueden inscribirse; no ven opciones de creación.
- El monitor deportivo consulta los torneos de sus deportes y puede gestionar resultados sin crear torneos.

---

## HU-02 — Inscribirse en un torneo

**Prioridad:** Must
**Requisitos relacionados:** RF-60

### Historia de usuario

> Como cliente,
> quiero inscribirme en un torneo compatible con mi nivel,
> para participar en la competición.

### Criterios de aceptación

- El torneo puede ser individual o por parejas.
- La inscripción exige cumplir el nivel mínimo y la categoría/género del torneo.
- El cliente debe tener el complemento del deporte correspondiente.
- Se respeta el plazo de inscripción y el máximo de participantes.
- En dobles, la pareja se busca por nombre en tiempo real entre clientes que cumplen los requisitos.
- El cliente puede cancelar su inscripción mientras esté permitido.
- No se permite inscribirse dos veces en el mismo torneo.

---

## HU-03 — Generar y gestionar el bracket y los resultados

**Prioridad:** Must
**Requisitos relacionados:** RF-61

### Historia de usuario

> Como administrador o monitor autorizado,
> quiero generar el bracket y registrar los resultados,
> para obtener el desarrollo y ganador del torneo.

### Criterios de aceptación

- El bracket se genera para un número de participantes potencia de dos con descansos automáticos cuando sea necesario.
- El emparejamiento puede realizarse mediante sorteo aleatorio opcional.
- Cada enfrentamiento se juega al mejor de 1–3 sets, con juegos de 0 a 7 y sin sets empatados.
- El ganador de cada partido se calcula automáticamente y avanza a la ronda siguiente.
- Al modificar un ganador ya registrado se limpian o recalculan las rondas posteriores dependientes.
- Al completar la final se detecta el campeón y el torneo puede marcarse como finalizado.
- Los resultados solo pueden editarlos administración o el monitor del deporte correspondiente.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Crear y gestionar torneos | RF-59 | Must |
| HU-02 — Inscripción en torneo | RF-60 | Must |
| HU-03 — Bracket y resultados | RF-61 | Must |
