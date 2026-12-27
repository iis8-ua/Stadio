# Análisis de riesgos: *STADIO*

## 1. Objetivo y metodología

El objetivo de este documento es identificar, evaluar y gestionar los principales riesgos que pueden afectar al desarrollo de STADIO. El análisis contempla riesgos relacionados con la planificación, el alcance, la tecnología, las integraciones externas, la seguridad y la calidad del software.

Cada riesgo se valora con:

- **Probabilidad (P):** Baja / Media / Alta.
- **Impacto (I):** Bajo / Medio / Alto.

---

## 2. Registro de riesgos

| ID | Riesgo | Categoría | P | I |
|---|---|---|---|---|
| R-01 | Plazo insuficiente para completar el proyecto con una dedicación aproximada de 20 h/semana | Gestión | Alta | Alto |
| R-02 | Alcance excesivo por la cantidad de módulos e integraciones previstos | Alcance | Alta | Alto |
| R-03 | Deriva o desincronización entre el contrato OpenAPI, el backend y el frontend | Técnico | Media | Alto |
| R-04 | Errores en las reglas de reservas deportivas: niveles, categorías/género, aforo y bonos | Técnico | Media | Alto |
| R-05 | Cancelación y reubicación inconsistentes: inscritos sin plaza, pista bloqueada o notificaciones sin enviar | Técnico | Media | Alto |
| R-06 | Condiciones de concurrencia en reservas, inscripciones, asistencia, comportamiento, torneos o entrenamientos | Técnico | Media | Alto |
| R-07 | Migración del mockup con `localStorage` a la API real: pérdida de estado, comportamientos distintos o datos inconsistentes | Técnico | Media | Medio |
| R-08 | Fallo de autorización por rol, perfil o permisos: accesos indebidos o elevación de privilegios | Seguridad | Media | Alto |
| R-09 | Incumplimiento RGPD o exposición de datos personales, de salud o de medidas corporales | Legal/Seguridad | Baja | Alto |
| R-10 | Fallos de entrega de correo o push, colas atascadas o notificaciones duplicadas | Técnico/Externo | Media | Medio |
| R-11 | Resultados poco útiles o incoherentes de la IA basada en reglas y del chatbot | Técnico | Media | Bajo |
| R-12 | Errores en el bracket de torneos o al recalcular rondas tras cambiar un ganador | Técnico | Media | Medio |
| R-13 | Curva de aprendizaje de Laravel, Docker, OpenAPI y herramientas de CI | Técnico | Media | Medio |
| R-14 | Entorno de ejecución no reproducible o fallos en la integración continua | Técnico | Baja | Medio |
| R-15 | Pérdida de código, documentación o historial de trabajo | Gestión | Baja | Alto |
| R-16 | Cambios en requisitos, calendario o criterios acordados con la tutoría | Gestión | Baja | Medio |
| R-17 | Datos de demostración insuficientes o poco representativos para probar todos los flujos | Calidad | Media | Bajo |
| R-18 | Indisponibilidad o limitaciones de los proveedores de correo o push | Externo | Media | Medio |
| R-19 | Deuda técnica en el contrato API que dificulte la app móvil nativa | Técnico | Baja | Medio |
| R-20 | Cobertura insuficiente de pruebas en reglas complejas y regresiones en entregas | Calidad | Media | Medio |
| R-21 | Webhooks de Stripe perdidos, duplicados o con firma inválida que dejen pagos/servicios inconsistentes | Externo/Técnico | Media | Alto |
| R-22 | Doble cobro, activación duplicada de bonos o liberación incorrecta de plazas pendientes de pago | Técnico | Media | Alto |
| R-23 | Configuración incorrecta de Stripe Test Mode o exposición de claves/secretos | Seguridad | Baja | Alto |

---

## 3. Planes de contingencia

| ID | Plan de contingencia |
|---|---|
| R-01 | Priorizar requisitos Must, posponer Should/Could no esenciales y revisar el alcance con la tutoría. |
| R-02 | Congelar nuevas funcionalidades y concentrar el esfuerzo en completar y verificar lo imprescindible. |
| R-03 | Mantener OpenAPI como fuente de verdad, validarlo en CI, generar tipos desde el contrato y añadir pruebas de contrato entre frontend y backend. |
| R-04 | Centralizar las reglas en servicios backend, cubrirlas con pruebas unitarias y de integración y hacer configurables los niveles. |
| R-05 | Ejecutar cancelación y reubicación en una transacción, validar todas las alternativas antes de confirmar, enviar notificaciones tras el commit y probar el flujo completo. |
| R-06 | Usar transacciones, restricciones únicas y bloqueos cuando corresponda; añadir pruebas de concurrencia en los flujos críticos. |
| R-07 | Migrar por módulos, mantener temporalmente un adaptador de datos de demostración si hace falta, usar seeders equivalentes y eliminar `localStorage` de negocio al completar cada módulo. |
| R-08 | Aplicar mínimo privilegio, Policies y middleware en backend, pruebas de autorización por rol/perfil y auditoría de acciones sensibles. |
| R-09 | Minimizar datos, cifrar información sensible, restringir accesos, definir retention/backups y documentar cumplimiento RGPD. |
| R-10 | Usar colas con reintentos y registro de fallos, idempotencia, canal in-app como respaldo y supervisión de envíos. |
| R-11 | Basar las respuestas en reglas explícitas y datos reales, cubrirlas con pruebas, indicar cuando no hay datos suficientes y mantener el criterio humano del entrenador. |
| R-12 | Probar el bracket con casos de descansos, cambios de ganador y diferentes tamaños; recalcular rondas posteriores de forma transaccional. |
| R-13 | Empezar con una implementación sencilla, documentar el stack y dedicar tiempo a formación o spikes técnicos. |
| R-14 | Documentar el arranque con Docker, automatizar comprobaciones en CI y bloquear cambios que rompan el entorno. |
| R-15 | Usar Git con ramas, commits frecuentes, copias remotas y documentación versionada en el repositorio. |
| R-16 | Revisar periódicamente alcance y calendario con la tutoría y renegociar prioridades MoSCoW. |
| R-17 | Crear seeders y datos de ejemplo realistas para cada módulo y rol, incluyendo casos límite. |
| R-18 | Configurar proveedores alternativos, reintentos y monitorización; degradar a notificaciones in-app si falla el canal externo. |
| R-19 | Diseñar la API desacoplada, con versionado, autenticación Bearer documentada y recursos reutilizables por la app móvil nativa. |
| R-20 | Priorizar pruebas en reglas de negocio complejas y flujos críticos, y ejecutar la suite completa en CI antes de cada entrega. |
| R-21 | Validar firma, guardar eventos con identificador único y procesarlos de forma idempotente con reintentos, logs y conciliación periódica. |
| R-22 | Usar transacciones, restricciones únicas por pago/evento, bloqueo temporal con caducidad a 15 minutos y pruebas de doble webhook/doble clic. |
| R-23 | Usar solo claves de prueba en desarrollo, secretos en backend, rotación de claves y pruebas de configuración antes de desplegar. |

## 4. Mecanismos de seguimiento y control

Para el seguimiento y control del proyecto se utilizarán **GitHub, Trello y GanttProject**, asignando a cada herramienta una función concreta.

**GanttProject** se empleará para mantener la planificación temporal del proyecto, organizar tareas e hitos, establecer dependencias y detectar desviaciones respecto al calendario. Se tendrá en cuenta que la duración se expresa en días de proyecto ajustados según la dedicación disponible.

**Trello** se usará como tablero visual de tareas pendientes, en curso, bloqueadas y completadas, facilitando la priorización y el control del trabajo por iteraciones.

**GitHub** será la herramienta principal de control de versiones y seguimiento técnico:

- GitHub Flow con ramas por funcionalidad y pull requests.
- GitHub Issues para tareas, errores e incidencias.
- GitHub Projects para organización y visualización del trabajo.
- GitHub Actions para lint, tests, build, validación OpenAPI y despliegue.

La combinación de estas herramientas permitirá mantener trazabilidad entre planificación, tareas, cambios de código y documentación, facilitando la detección temprana de problemas y la adaptación del proyecto.
