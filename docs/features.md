# STADIO — Features del sistema

Documento de organización de las funcionalidades del backend de STADIO a partir de los requisitos funcionales y no funcionales del proyecto.

## Convenciones

- **Must**: imprescindible para la primera versión funcional.
- **Should**: importante, pero puede posponerse tras lo imprescindible.
- **Could**: deseable, se implementa si hay margen.

---

## 001 — Autenticación, cuentas y permisos

**Prioridad:** Must / Should

**Objetivo:** acceso seguro, gestión de cuentas, roles, perfiles y autorización por permisos.

**Requisitos:**
- RF-01 — Inicio de sesión con email y contraseña — **Must**
- RF-02 — Cierre de sesión — **Must**
- RF-03 — Redirección según rol y perfil — **Must**
- RF-04 — Recuperación de contraseña por correo — **Should**
- RF-05 — Cambio de contraseña desde el perfil — **Should**
- RF-06 — Edición de perfil, avatar y email con re-verificación — **Should**
- RF-07 — Expiración de sesión por inactividad — **Should**
- RF-08 — 2FA obligatoria para administración — **Should**
- RF-09 — Verificación de correo del cliente desde el perfil — **Should**
- RF-10 — Alta de clientes/empleados por administración o recepción y correo de acceso — **Must**
- RF-11 — Roles y perfiles — **Must**
- RF-12 — Cambio entre perfiles de un mismo empleado — **Must**
- RF-13 — Restricción de rutas, menús y acciones por rol, perfil y permisos — **Must**
- RF-14 — Matriz configurable de roles y permisos — **Should**

---

## 002 — Clientes y tipos de socio

**Prioridad:** Must / Should

**Objetivo:** gestión de clientes, ficha integral y tipo de socio con complementos activables.

**Requisitos:**
- RF-15 — Crear, editar, desactivar y reactivar clientes — **Must**
- RF-16 — Buscar, filtrar, ordenar y exportar clientes — **Must**
- RF-17 — Ficha integral del cliente — **Must**
- RF-18 — Tipo de socio base Stadio — **Must**
- RF-19 — Complementos activables SCT, Pádel, Tenis y PT — **Must**
- RF-20 — Los complementos condicionan accesos y servicios — **Must**
- RF-21 — El cliente consulta su tipo de socio y complementos — **Should**

---

## 003 — Empleados, horarios y vacaciones

**Prioridad:** Must / Should

**Objetivo:** gestión del personal, asignación, horarios y calendario de vacaciones filtrable por rol.

**Requisitos:**
- RF-22 — Alta, edición y desactivación de empleados con roles, horario y clases — **Must**
- RF-23 — Listado de empleados con búsqueda, filtro por rol y ordenación — **Must**
- RF-24 — Horarios/turnos, disponibilidad y planificación de actividades — **Should**
- RF-25 — Asignación de clases y materiales al personal — **Must**
- RF-26 — Registro y consulta de vacaciones por empleado — **Should**
- RF-27 — Calendario de vacaciones filtrado por rol y análisis de cobertura — **Must**

---

## 004 — Clases, materiales y gráficas

**Prioridad:** Must / Should

**Objetivo:** gestión de clases colectivas, tipos, materiales y análisis visual para instructores.

**Requisitos:**
- RF-28 — Crear, editar y eliminar clases y sesiones con alcance individual/serie — **Must**
- RF-29 — Gestión de tipos de clase y su estado activo — **Must**
- RF-30 — Calendario de clases visible según rol — **Must**
- RF-31 — Control de capacidad y conflictos de aula, instructor y vacaciones — **Must**
- RF-35 — El instructor consulta sus clases, asistentes y edita materiales — **Should**
- RF-36 — Gráficas de asistencia y ocupación con filtros por clase, día y franja horaria — **Must**

---

## 005 — Reservas de clases

**Prioridad:** Must / Should

**Objetivo:** reserva y cancelación de clases colectivas, control de plazas e historial.

**Requisitos:**
- RF-32 — Reservar una clase con plazas y cancelar reserva propia — **Must**
- RF-33 — Estados de clase completa y reservas finalizadas sin lista de espera — **Must**
- RF-34 — Administración y recepción consultan reservas, ocupación e historial — **Should**

---

## 006 — Rutinas, ejercicios y planificación

**Prioridad:** Must / Should

**Objetivo:** biblioteca local de ejercicios, rutinas del entrenador y del cliente, y planificación semanal.

**Requisitos:**
- RF-37 — Biblioteca local de ejercicios con búsqueda, filtros, detalle, alternativas y favoritos — **Must**
- RF-38 — Entrenador personal crea, edita, duplica y elimina rutinas con series individuales — **Must**
- RF-39 — Asignación de rutinas a días concretos mediante calendario semanal — **Must**
- RF-40 — El cliente consulta rutinas asignadas y crea/edita sus propias rutinas — **Should**

---

## 007 — Entrenamiento activo y registro del entrenador

**Prioridad:** Must / Should

**Objetivo:** ejecución de entrenamientos y registro de sesiones personales por el entrenador asignado.

**Requisitos:**
- RF-41 — Entrenamiento activo con series, notas, temporizador, ejercicios añadidos y resumen — **Must**
- RF-42 — Historial de entrenamientos integrado en progreso, calendario y estadísticas — **Must**
- RF-43 — El entrenador registra el entrenamiento usando la rutina asignada a hoy — **Must**
- RF-44 — Guardado de series/pesos/notas, validación de entrenador asignado y bloqueo al cliente PT — **Must**
- RF-105 — Los clientes no PT pueden guardar sus propios entrenamientos; los clientes PT no se autorregistran — **Must**

---

## 008 — Progreso, objetivos y medidas

**Prioridad:** Must / Should

**Objetivo:** seguimiento de la evolución del cliente mediante gráficas, objetivos y medidas.

**Requisitos:**
- RF-45 — Progreso de cargas, volumen, frecuencia y peso corporal con filtros, objetivos y medidas — **Must**

---

## 009 — Servicios de entrenador personal

**Prioridad:** Must / Should

**Objetivo:** asignación de entrenador personal y reserva de sesiones personales y check-up.

**Requisitos:**
- RF-46 — Asignación, cambio y retirada de entrenador personal; visibilidad de clientes asignados — **Must**
- RF-47 — Reserva de sesiones personales de 60 minutos según disponibilidad — **Should**
- RF-48 — Solicitud de check-up Technogym de 30 minutos con precio configurable y pago por Stripe — **Should**
- RF-49 — Aceptación o rechazo de solicitudes de sesiones y check-up — **Should**

---

## 010 — Deportes: pádel y tenis

**Prioridad:** Must / Should

**Objetivo:** niveles configurables, reservas controladas de clases, pistas y entrenamientos, y bonos.

**Requisitos:**
- RF-50 — Niveles configurables por deporte y perfil/cuestionario deportivo del cliente — **Must**
- RF-51 — Ajuste manual del nivel por el entrenador en incrementos de 0,1 — **Should**
- RF-52 — Validación de aforo, nivel (no superar el máximo de la sesión) y categoría/género en reservas — **Must**
- RF-53 — Reserva de clases, pistas y entrenamientos personales según complemento — **Must**
- RF-54 — Bonos de sesiones de entrenamiento personal y saldo disponible — **Should**
- RF-55 — Gestión de clases y reservas deportivas por el monitor — **Must**

---

## 011 — Cancelación y reubicación de clases deportivas

**Prioridad:** Must

**Objetivo:** cancelar sesiones deportivas reubicando a los inscritos y liberando la pista.

**Requisitos:**
- RF-56 — Cancelación por administración o monitor asignado, reubicación compatible, notificación y liberación de pista; el pago se mantiene sin cobro adicional — **Must**

---

## 012 — Comportamiento de clientes

**Prioridad:** Must / Should

**Objetivo:** valorar el comportamiento de clientes de pádel/tenis mediante una puntuación compartida e histórica.

**Requisitos:**
- RF-57 — Asistencia y ajuste manual del entrenador actualizan el comportamiento — **Must**
- RF-58 — Puntuación compartida pádel/tenis, escala 1,0–10,0, reglas de asistencia y umbrales — **Must**

---

## 013 — Torneos

**Prioridad:** Must / Should

**Objetivo:** gestión de torneos de pádel/tenis con inscripciones, parejas y bracket eliminatorio.

**Requisitos:**
- RF-59 — Administración crea y gestiona torneos; cliente se inscribe; monitor gestiona resultados — **Must**
- RF-60 — Individuales o parejas, nivel mínimo, plazo, plazas y búsqueda de pareja compatible — **Must**
- RF-61 — Bracket con descansos, sets 0–7 sin empates, avance de ganador y recálculo posterior — **Must**

---

## 014 — Instalaciones, ocupación y mantenimiento

**Prioridad:** Must / Should

**Objetivo:** gestión de espacios, equipamiento, reservas de instalaciones, ocupación, incidencias y mantenimiento.

**Requisitos:**
- RF-62 — Gestión de salas, pistas, categorías, plano y espacios — **Should**
- RF-63 — Gestión de equipamiento y sus estados — **Should**
- RF-64 — Registro de mantenimientos e incidencias con severidad y estado — **Must**
- RF-65 — Notificaciones de incidencias según gravedad/rol y cierre por mantenimiento — **Must**
- RF-66 — Registro de ocupación por zonas/franjas y gráficas mensuales — **Must**
- RF-67 — Consulta y reserva de instalaciones/pistas con bloqueos por clase y pago con Stripe cuando tengan precio — **Should**
- RF-68 — Consulta de ocupación actual del centro y salas — **Should**

---

## 015 — Notificaciones y comunicaciones

**Prioridad:** Must / Should

**Objetivo:** bandejas por rol, campana sincronizada, tipos configurables, comunicados y envío real por correo y push.

**Requisitos:**
- RF-69 — Bandeja unificada para administración y recepción con filtros y gestión — **Must**
- RF-70 — Bandejas por rol y campana sincronizada — **Must**
- RF-71 — Tipos configurables con nombre, estilo, categoría y estado — **Should**
- RF-72 — Comunicados a uno, varios o todos los roles e histórico — **Should**
- RF-73 — Canales in-app, correo y push configurables con envío real — **Should**
- RF-74 — Avisos automáticos por cuentas, cambios, reubicaciones, incidencias, sesiones, pagos y reembolsos — **Should**

---

## 016 — Comunidad, promociones, IA y chatbot

**Prioridad:** Should

**Objetivo:** fidelización, información comercial, análisis inteligente por reglas y asistente virtual.

**Requisitos:**
- RF-75 — Comunidad con perfil público, logros, retos, niveles, puntos y ranking — **Should**
- RF-76 — Promociones y categorías gestionables; consulta por el cliente — **Should**
- RF-77 — Análisis inteligente del cliente con recomendaciones y resumen en progreso — **Should**
- RF-78 — Análisis y recomendaciones para perfiles con IA — **Should**
- RF-79 — Chatbot del cliente sobre horarios, clases, reservas, instalaciones y servicios — **Should**

---

## 017 — Administración, configuración y auditoría

**Prioridad:** Must / Should

**Objetivo:** panel administrativo, configuración del gimnasio, integraciones, seguridad y trazabilidad.

**Requisitos:**
- RF-80 — Dashboard de administración con KPIs, ocupación, clases y actividad reciente — **Must**
- RF-81 — Acceso de recepción limitado a secciones permitidas — **Must**
- RF-82 — Portal específico de mantenimiento — **Must**
- RF-83 — Edición de datos generales y configuración operativa del gimnasio — **Must**
- RF-84 — Gestión de integraciones de correo, push y aplicación sin exponer secretos — **Should**
- RF-85 — Configuración de reglas, canales y antelación de notificaciones — **Should**
- RF-86 — Gestión de sesiones activas, seguridad, preferencias y 2FA — **Should**
- RF-87 — Auditoría de acciones relevantes consultable y filtrable — **Should**
- RF-88 — Reenvío y consulta del correo de acceso de cuentas — **Should**

---

## 018 — Dashboards y experiencia común

**Prioridad:** Must / Should

**Objetivo:** experiencias de inicio por rol y comportamiento consistente de la interfaz.

**Requisitos:**
- RF-89 — Dashboard del cliente con rutina, próxima clase/reserva y accesos rápidos — **Must**
- RF-90 — Dashboard del entrenador adaptado a su perfil activo — **Must**
- RF-91 — Modo claro/oscuro y preferencias visuales — **Should**
- RF-92 — Estados de carga, vacío, error y éxito en todas las vistas — **Should**
- RF-93 — Feedback de acciones de escritura mediante toast, modal o confirmación — **Should**
- RF-94 — Navegación responsive con sidebar y menú móvil — **Must**

## 019 — Aplicación móvil nativa

**Prioridad:** Must / Should

**Objetivo:** aplicación móvil nativa para iOS y Android dentro del alcance, conectada a la misma API OpenAPI.

**Requisitos:**
- RF-95 — App móvil nativa para todos los roles, con API compartida y autenticación Bearer de Sanctum — **Must**
- RF-96 — Experiencia completa por rol en la app móvil — **Must**
- RF-97 — Notificaciones push y preferencias en la app móvil — **Should**

---

## 020 — Pagos con Stripe

**Prioridad:** Must / Should

**Objetivo:** integrar Stripe en modo de pruebas para pagar servicios con precio, confirmar el pago por webhook y liberar o confirmar la plaza de forma segura.

**Requisitos:**
- RF-98 — Stripe Test Mode para bonos/sesiones de entrenamiento personal deportivo, reservas de pista/instalación con precio y check-up — **Must**
- RF-99 — Servicio pendiente con bloqueo de plaza de 15 minutos y liberación al caducar o fallar — **Must**
- RF-100 — Precios configurables por administración (check-up 12 € inicial) — **Should**
- RF-101 — Sesión de pago y webhook firmado e idempotente — **Must**
- RF-102 — Reembolso simulado antes del inicio y mantenimiento del pago al reubicar — **Should**
- RF-103 — Cliente consulta pagos y reintenta pagos fallidos — **Should**
- RF-104 — Administración y recepción consultan pagos y estados — **Should**

---

---

# Requisitos no funcionales transversales

Estos requisitos afectan a varias o todas las features y no se asignan a una única feature.

## Rendimiento

- RNF-01 — Respuestas de API inferiores a 2 s — **Must**
- RNF-02 — Listados y analíticas paginados o filtrados en backend — **Should**
- RNF-03 — Uso concurrente sin degradación apreciable — **Should**
- RNF-04 — Envío asíncrono de correo y push mediante colas — **Should**

## Seguridad

- RNF-05 — Contraseñas con hash y tráfico HTTPS — **Must**
- RNF-06 — Autenticación, rol, perfil y permiso validados en cada endpoint — **Must**
- RNF-07 — Validación, saneado y protección frente a inyección, CSRF y XSS — **Must**
- RNF-08 — Cumplimiento RGPD y protección especial de datos de salud — **Must**
- RNF-09 — Secretos de integraciones solo en backend — **Must**
- RNF-10 — Auditoría de acciones relevantes — **Should**
- RNF-11 — OpenAPI 3.1 actualizado y validado en CI — **Must**
- RNF-12 — Errores coherentes 401/403/404/409/422/500 — **Must**

## Compatibilidad y responsive

- RNF-13 — Responsive de 390×844 px a 1440 px — **Must**
- RNF-14 — Compatibilidad con navegadores actuales — **Must**
- RNF-15 — Coherencia de modo claro/oscuro — **Should**

## Accesibilidad

- RNF-16 — WCAG 2.1 nivel AA — **Should**
- RNF-17 — Navegación completa por teclado y foco visible — **Should**
- RNF-18 — Objetivos táctiles adecuados en móvil — **Should**

## Disponibilidad y mantenimiento

- RNF-19 — Disponibilidad ≥ 95 % en horario de uso — **Should**
- RNF-20 — Recuperación automática de contenedores — **Should**
- RNF-21 — Copias de seguridad periódicas — **Should**
- RNF-22 — Despliegue reproducible con Docker Compose — **Must**
- RNF-23 — CI con lint, tests y validación de contrato — **Should**
- RNF-24 — Logs consultables — **Should**
- RNF-25 — Migraciones versionadas — **Should**
- RNF-26 — Seeders de datos de prueba — **Should**

## Usabilidad y arquitectura frontend

- RNF-27 — Estados de carga, vacío, error y éxito — **Must**
- RNF-28 — Feedback inmediato de acciones — **Must**
- RNF-29 — Consistencia visual y de navegación entre roles — **Should**
- RNF-30 — Datos de negocio solo mediante API — **Must**
- RNF-31 — Tipos y capa API derivados del contrato OpenAPI — **Should**

## Portabilidad y app móvil

- RNF-32 — Ejecución en sistemas con Docker — **Should**
- RNF-33 — Exportación de datos principales a CSV/JSON — **Could**
- RNF-34 — API desacoplada y compartida por web y app móvil nativa — **Must**
- RNF-35 — Sin datos de tarjeta; solo referencias y estados de Stripe; secretos en backend — **Must**
- RNF-36 — Webhooks Stripe firmados e idempotentes — **Must**
- RNF-37 — Stripe Test Mode en desarrollo y pruebas — **Must**

---
