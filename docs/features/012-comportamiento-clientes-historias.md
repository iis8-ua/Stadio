# Feature 012 — Comportamiento de clientes

## Descripción

Permite valorar el comportamiento de los clientes de pádel/tenis mediante una puntuación compartida entre ambos deportes, calculada a partir de la asistencia y ajustable manualmente por el entrenador.

---

## HU-01 — Calcular y consultar la puntuación de comportamiento

**Prioridad:** Must
**Requisitos relacionados:** RF-57, RF-58

### Historia de usuario

> Como personal del gimnasio,
> quiero consultar la puntuación de comportamiento de un cliente,
> para identificar buenos y malos comportamientos en las actividades deportivas.

### Criterios de aceptación

- La puntuación es compartida entre pádel y tenis.
- La escala es de 1,0 a 10,0 con un decimal y el valor inicial es 5,0.
- Marcar asistencia suma 0,5 y marcar ausencia resta 0,5.
- Corregir la asistencia revierte el efecto anterior.
- La puntuación se limita a los mínimos y máximos de la escala.
- Los umbrales son: Excelente ≥ 9, Buen cliente ≥ 7, Regular ≥ 5 y Mal cliente < 5.
- El historial muestra sesión, asistencia, cambio y autor cuando corresponda.
- La tarjeta de comportamiento aparece en las fichas de cliente del personal autorizado y es de solo lectura.

---

## HU-02 — Ajustar manualmente la puntuación

**Prioridad:** Should
**Requisitos relacionados:** RF-57

### Historia de usuario

> Como entrenador o monitor,
> quiero realizar un ajuste manual de la puntuación,
> para corregir el comportamiento de un cliente en una situación concreta.

### Criterios de aceptación

- El ajuste manual está disponible desde el bloque de participantes de la sesión.
- El ajuste se realiza en pasos de ±0,1.
- Se solicita o registra el motivo del ajuste.
- El historial refleja autor, fecha, motivo, valor anterior y nuevo valor.
- La puntuación resultante respeta los límites 1,0–10,0.
- El ajuste no modifica retroactivamente las asistencias ya registradas.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Puntuación de comportamiento | RF-57, RF-58 | Must |
| HU-02 — Ajuste manual | RF-57 | Should |
