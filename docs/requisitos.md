# Requisitos del sistema

## Convenciones

- Cada requisito tiene un ID correlativo: **RF-xx** (requisito funcional) o **RNF-xx** (requisito no funcional).
- Prioridades según **MoSCoW**: **Must**, **Should** y **Could**.

---

# I. Requisitos funcionales

## 1. Autenticación, cuentas y permisos

| ID | Requisito | Prioridad |
|---|---|---|
| RF-01 | El usuario puede iniciar sesión con email y contraseña. | Must |
| RF-02 | El usuario puede cerrar sesión. | Must |
| RF-03 | Tras iniciar sesión se redirige al espacio correspondiente según el rol y, en su caso, el perfil activo. | Must |
| RF-04 | El usuario puede recuperar su contraseña mediante correo electrónico. | Should |
| RF-05 | El usuario puede cambiar su contraseña desde su perfil. | Should |
| RF-06 | El usuario puede editar sus datos de perfil, avatar y email; el cambio de email requiere re-verificación. | Should |
| RF-07 | La sesión expira tras un periodo de inactividad configurable. | Should |
| RF-08 | El administrador dispone de autenticación en dos pasos (2FA) obligatoria. | Should |
| RF-09 | El cliente puede verificar su correo electrónico desde su perfil y ve su estado de verificación. | Should |
| RF-10 | No existe autorregistro: clientes y empleados son dados de alta por administración o recepción; al crear la cuenta se envía un correo con enlace de activación/restablecimiento para establecer la contraseña. | Must |
| RF-11 | Existen los roles cliente, personal, administración, recepción y mantenimiento; el personal puede tener los perfiles entrenador personal, instructor de clases, instructor de fitness y monitor deportivo. | Must |
| RF-12 | Un empleado con varios perfiles puede cambiar entre ellos y ve las opciones correspondientes al perfil activo. | Must |
| RF-13 | Las rutas, menús y acciones se restringen según el rol, perfil y permisos efectivos. | Must |
| RF-14 | Administración puede consultar y configurar la matriz de roles y permisos. | Should |

## 2. Clientes y tipos de socio

| ID | Requisito | Prioridad |
|---|---|---|
| RF-15 | Administración y recepción pueden crear, editar, desactivar y reactivar clientes. | Must |
| RF-16 | El listado de clientes permite buscar, filtrar por estado, entrenador o tipo de socio, ordenar y exportar. | Must |
| RF-17 | La ficha del cliente muestra datos personales, tipo de socio, entrenador asignado, niveles deportivos, comportamiento, progreso, entrenamientos, reservas y actividad. | Must |
| RF-18 | El tipo de socio base Stadio incluye sala, actividades dirigidas y piscina. | Must |
| RF-19 | Administración y recepción pueden activar o desactivar complementos del tipo de socio: SCT, Pádel, Tenis y Personal Trainer (PT). | Must |
| RF-20 | Los complementos condicionan el acceso a reservas, clases, instalaciones, servicios deportivos y seguimiento PT. | Must |
| RF-21 | El cliente puede consultar su tipo de socio y los complementos activos. | Should |

## 3. Empleados, horarios y vacaciones

| ID | Requisito | Prioridad |
|---|---|---|
| RF-22 | Administración y recepción pueden crear, editar y desactivar empleados indicando roles, horario y clases asignadas. | Must |
| RF-23 | El listado de empleados permite buscar, filtrar por rol y ordenar por nombre o rol. | Must |
| RF-24 | Administración puede asignar horarios/turnos y disponibilidad al personal y planificar sus actividades. | Should |
| RF-25 | Administración puede asignar clases y materiales al personal. | Must |
| RF-26 | Los empleados disponen de un periodo de vacaciones registrado y consultable desde su ficha. | Should |
| RF-27 | El calendario de vacaciones se puede filtrar por rol; el filtro afecta a la cobertura diaria, el listado mensual y los días sin cobertura, excluyendo empleados inactivos. | Must |

## 4. Clases colectivas, materiales y gráficas

| ID | Requisito | Prioridad |
|---|---|---|
| RF-28 | Administración puede crear, editar y eliminar clases y sesiones indicando tipo, fecha/hora, duración, capacidad, sala, instructor y materiales, con alcance individual, desde la sesión o serie completa. | Must |
| RF-29 | Administración puede gestionar tipos de clase, su estado activo/inactivo y su información asociada. | Must |
| RF-30 | El calendario de clases es visible para clientes, personal y administración según sus permisos. | Must |
| RF-31 | Las clases respetan capacidad máxima y conflictos de sala, instructor, vacaciones y reservas. | Must |
| RF-32 | Un cliente puede reservar una clase con plazas disponibles y cancelar su propia reserva; no puede duplicar reservas activas. | Must |
| RF-33 | Una clase completa se muestra como completa sin lista de espera; las reservas pasadas se muestran como finalizadas. | Must |
| RF-34 | Administración y recepción pueden consultar reservas de clases, ocupación por sesión e historial. | Should |
| RF-35 | El instructor puede ver sus clases, asistentes, capacidad y editar los materiales de sus clases según permisos. | Should |
| RF-36 | El instructor dispone de gráficas de asistencia y ocupación con filtros por clase concreta, día específico y franja horaria; al filtrar por día se muestra la evolución por horas frente al mismo día de la semana anterior. | Must |

## 5. Rutinas, ejercicios y entrenamientos

| ID | Requisito | Prioridad |
|---|---|---|
| RF-37 | La aplicación dispone de una biblioteca local de ejercicios con búsqueda, filtro por grupo muscular, detalle, imágenes, alternativas y favoritos. | Must |
| RF-38 | El entrenador personal puede crear, editar, duplicar y eliminar rutinas con ejercicios y series individuales (peso, repeticiones, descanso, RIR y RPE). | Must |
| RF-39 | El entrenador personal puede asignar rutinas a días concretos de un cliente mediante un calendario semanal. | Must |
| RF-40 | El cliente puede consultar sus rutinas asignadas y crear, editar, duplicar y eliminar rutinas propias seleccionando ejercicios de la biblioteca. | Should |
| RF-41 | El cliente puede ejecutar un entrenamiento activo desde una rutina con navegación por ejercicios, registro por serie, notas, temporizador de descanso, ejercicios añadidos y resumen final. | Must |
| RF-42 | El historial de entrenamientos del cliente muestra rutinas, fechas, duración, volumen, ejercicios, series y notas, y se integra en progreso, calendario y estadísticas. | Must |
| RF-43 | El entrenador personal asignado puede registrar un entrenamiento del cliente PT usando la rutina asignada a hoy; si no hay rutina para hoy debe asignarla antes de iniciar. | Must |
| RF-44 | El registro del entrenador guarda series, pesos, repeticiones, notas y duración, queda vinculado al cliente y muestra el entrenador que lo realizó; solo el entrenador asignado puede registrarlo y el cliente PT no se autorregistra. | Must |
| RF-45 | El cliente dispone de progreso con evolución de cargas, volumen, frecuencia y peso corporal, filtros por periodos, objetivos personales y medidas corporales. | Must |

## 6. Servicios de entrenador personal

| ID | Requisito | Prioridad |
|---|---|---|
| RF-46 | Administración asigna, cambia o retira el entrenador personal de un cliente; el entrenador solo ve los clientes PT que tiene asignados. | Must |
| RF-47 | El cliente puede reservar sesiones de entrenamiento personal de 60 minutos eligiendo entrenador disponible; la reserva queda incluida en su servicio de socio. | Should |
| RF-48 | El cliente puede solicitar un check-up Technogym de 30 minutos, consultar su estado y pagar su precio configurable (12 € por defecto) mediante Stripe. | Should |
| RF-49 | El entrenador personal puede aceptar o rechazar solicitudes de sesiones personales y check-up, indicando motivo cuando proceda. | Should |

## 7. Pádel y tenis

| ID | Requisito | Prioridad |
|---|---|---|
| RF-50 | Administración puede configurar niveles por deporte y su orden; el cliente dispone de perfil deportivo y cuestionario inicial. | Must |
| RF-51 | El entrenador puede ajustar manualmente el nivel de un cliente en incrementos de 0,1 y consultar su historial de nivel. | Should |
| RF-52 | Las reservas de clases y sesiones de pádel/tenis validan aforo, nivel y categoría/género: el nivel del cliente no puede superar el nivel máximo de la sesión; Femenino aplica a mujeres, Masculino a hombres y Adultos/Mixto a ambos. | Must |
| RF-53 | El cliente con complemento Pádel o Tenis puede reservar clases, pistas y entrenamientos personales de su deporte, así como consultar su disponibilidad, ocupación y precios. | Must |
| RF-54 | El cliente puede consultar y gestionar bonos de sesiones de entrenamiento personal de pádel/tenis y ver su saldo disponible. | Should |
| RF-55 | El monitor deportivo puede gestionar sus clases y reservas de pádel/tenis, consultar asistentes y ocupación. | Must |
| RF-56 | Administración o el monitor asignado pueden cancelar una sesión deportiva; si hay inscritos deben reubicarse en clases futuras compatibles en capacidad, nivel y categoría, notificando al cliente y liberando la pista para reserva normal. Si la reserva estaba pagada, mantiene el pago sin cobro adicional al reubicarse. | Must |
| RF-57 | La asistencia a clases de pádel/tenis actualiza la puntuación de comportamiento; el entrenador puede ajustarla manualmente en ±0,1 y consultar su historial. | Must |
| RF-58 | La puntuación de comportamiento es compartida entre pádel y tenis, se inicializa en 5,0, escala de 1,0 a 10,0 con un decimal y aplica +0,5 por asistencia y −0,5 por ausencia; se muestran los umbrales Excelente, Buen cliente, Regular y Mal cliente. | Must |
| RF-59 | Administración puede crear, editar, publicar, cerrar y eliminar torneos de pádel/tenis; los clientes solo se inscriben y el monitor consulta/gestiona resultados de torneos de sus deportes. | Must |
| RF-60 | Los torneos son individuales o de parejas, con nivel mínimo, fecha límite, plazas y sin precio; en dobles la búsqueda de pareja filtra clientes con el complemento deportivo correspondiente. | Must |
| RF-61 | El bracket eliminatorio admite número de participantes potencia de dos con descansos automáticos, partidos de 1 a 3 sets de juegos 0–7 sin empates, avance automático del ganador, recálculo posterior al modificar un ganador y estado finalizado al terminar. | Must |

## 8. Instalaciones, ocupación y mantenimiento

| ID | Requisito | Prioridad |
|---|---|---|
| RF-62 | Administración puede gestionar salas, pistas, categorías de instalación, plano del gimnasio y espacios. | Should |
| RF-63 | Administración puede gestionar equipamiento y su estado: disponible, mantenimiento, fuera de servicio o no disponible. | Should |
| RF-64 | Se pueden registrar mantenimientos e incidencias con descripción, ubicación, área, severidad, estado y responsable. | Must |
| RF-65 | En incidencias, las notificaciones a clientes se reservan para niveles graves; el resto se dirigen al personal correspondiente y administración recibe todas; mantenimiento puede marcar la incidencia como reparada/cerrada y fitness puede crear y borrar incidencias. | Must |
| RF-66 | El personal de sala puede registrar ocupación por zonas y franjas; administración y sala consultan gráficas y comparativas mensuales de ocupación. | Must |
| RF-67 | Los clientes pueden consultar y reservar instalaciones o pistas disponibles según su complemento, con bloqueos por clases y control de solapamientos. | Should |
| RF-68 | Administración puede consultar la ocupación actual del centro y de sus salas. | Should |

## 9. Notificaciones y comunicaciones

| ID | Requisito | Prioridad |
|---|---|---|
| RF-69 | Administración y recepción disponen de una bandeja unificada de notificaciones con búsqueda, filtros, detalle, lectura, archivo y eliminación. | Must |
| RF-70 | Clientes, personal y mantenimiento disponen de bandejas de notificaciones por rol, sincronizadas con la campana de la aplicación. | Must |
| RF-71 | Administración puede gestionar tipos de notificación configurables con nombre, estilo visual, categoría y estado activo. | Should |
| RF-72 | Administración puede enviar comunicados a un rol concreto, varios roles o todos, y consultar el histórico de envíos. | Should |
| RF-73 | El sistema soporta notificaciones en la app, correo electrónico y push según reglas y canales configurados. | Should |
| RF-74 | El sistema genera avisos automáticos por alta de cuenta, cambios/cancelaciones y reubicaciones de clases, incidencias graves, sesiones PT y eventos relevantes del cliente. | Should |

## 10. Comunidad, promociones, IA y chatbot

| ID | Requisito | Prioridad |
|---|---|---|
| RF-75 | El cliente dispone de comunidad con perfil público, logros, retos, niveles, puntos, ranking y actividad; administración puede gestionar retos, logros y niveles. | Should |
| RF-76 | Administración puede gestionar promociones y sus categorías; el cliente consulta promociones con filtros y detalle. | Should |
| RF-77 | El cliente dispone de análisis inteligente de su evolución con recomendaciones y resumen en progreso. | Should |
| RF-78 | El personal con IA (entrenador personal, instructor de fitness y monitor deportivo) dispone de análisis y recomendaciones específicos de su ámbito. | Should |
| RF-79 | El cliente dispone de un chatbot para resolver dudas sobre horarios, clases, reservas, instalaciones y servicios del gimnasio. | Should |

## 11. Administración, configuración y auditoría

| ID | Requisito | Prioridad |
|---|---|---|
| RF-80 | El dashboard de administración muestra KPIs de clientes, clases de hoy, reservas de hoy, empleados, incidencias abiertas, ocupación actual, clases del día y actividad reciente. | Must |
| RF-81 | Recepción comparte el panel administrativo con las secciones permitidas y sin acceso a configuración, promociones ni gestión completa de instalaciones. | Must |
| RF-82 | Mantenimiento dispone de un portal propio con incidencias, equipos, notificaciones y perfil. | Must |
| RF-83 | Administración puede editar los datos generales del gimnasio, capacidad y configuración operativa. | Must |
| RF-84 | Administración puede gestionar integraciones de correo, push, aplicación y Stripe desde configuración, sin exponer credenciales sensibles en el frontend. | Should |
| RF-85 | Administración puede configurar reglas de notificación, canales y antelación. | Should |
| RF-86 | Administración puede consultar y gestionar sesiones activas, seguridad, preferencias y 2FA. | Should |
| RF-87 | El sistema registra un log de auditoría de acciones relevantes con usuario, acción, entidad, detalle y fecha, consultable y filtrable. | Should |
| RF-88 | Administración y recepción pueden reenviar o consultar el correo de acceso de una cuenta. | Should |
| RF-89 | El cliente dispone de dashboard con saludo, rutina actual, próxima clase o reserva y accesos rápidos a sus módulos. | Must |
| RF-90 | El entrenador dispone de dashboard específico según su perfil activo. | Must |

## 12. Experiencia común

| ID | Requisito | Prioridad |
|---|---|---|
| RF-91 | La aplicación aplica modo claro/oscuro y preferencias de visualización. | Should |
| RF-92 | Todas las vistas muestran estados de carga, vacío, error y éxito cuando corresponda. | Should |
| RF-93 | Las acciones de escritura muestran confirmación o error mediante toast, modal o confirmación. | Should |
| RF-94 | La navegación mantiene sidebar en escritorio, menú móvil y diseño responsive de 390 px a 1440 px. | Must |

## 13. Aplicación móvil nativa

| ID | Requisito | Prioridad |
|---|---|---|
| RF-95 | La aplicación móvil nativa para iOS y Android forma parte del alcance, está disponible para todos los roles, consume la misma API REST/OpenAPI y se autentica mediante Bearer tokens de Sanctum. | Must |
| RF-96 | La app móvil ofrece una experiencia completa por rol: el cliente dispone de todas las funcionalidades de su portal; el personal, administración, recepción y mantenimiento disponen de sus funciones de gestión, agenda, incidencias y perfil. | Must |
| RF-97 | La app móvil recibe notificaciones push, permite gestionar sus preferencias de comunicación y respeta los permisos y la seguridad del dispositivo. | Should |


## 14. Pagos con Stripe

| ID | Requisito | Prioridad |
|---|---|---|
| RF-98 | La aplicación integra Stripe en modo de pruebas para pagar bonos y sesiones individuales de entrenamiento personal de pádel/tenis, reservas de pista o instalación con precio y check-up. | Must |
| RF-99 | Al iniciar un pago, el servicio queda pendiente y su plaza se bloquea durante 15 minutos; si el pago caduca o falla, la plaza se libera y el servicio no se activa. | Must |
| RF-100 | Los precios de bonos, sesiones, pistas y check-up son configurables por administración, usando las tarifas del mockup como valores iniciales (12 € para el check-up). | Should |
| RF-101 | El backend crea la sesión de pago en Stripe, valida los webhooks con firma y actualiza de forma idempotente el estado del pago y del servicio asociado. | Must |
| RF-102 | Si un servicio pagado se cancela antes del inicio, se simula el reembolso completo; si se reubica una reserva pagada, se mantiene el pago sin cobro adicional. | Should |
| RF-103 | El cliente puede consultar el estado y el historial de sus pagos y reintentar un pago fallido o caducado. | Should |
| RF-104 | Administración y recepción pueden consultar el estado y el historial de pagos asociados a reservas, bonos y check-ups. | Should |
| RF-105 | Los clientes sin complemento PT pueden guardar sus propios entrenamientos en su historial; los clientes PT no se autorregistran y sus entrenamientos los registra el entrenador asignado. | Must |

---

# II. Requisitos no funcionales

## Rendimiento

| ID | Requisito | Prioridad |
|---|---|---|
| RNF-01 | Las respuestas de la API se sirven en menos de 2 s en condiciones normales de uso. | Must |
| RNF-02 | Los listados y analíticas grandes se sirven paginados o filtrados desde backend. | Should |
| RNF-03 | El sistema soporta el uso concurrente de clientes, personal, administración, recepción y mantenimiento sin degradación apreciable. | Should |
| RNF-04 | El envío de correo y push se procesa de forma asíncrona mediante colas cuando el volumen lo requiera. | Should |

## Seguridad

| ID | Requisito | Prioridad |
|---|---|---|
| RNF-05 | Las contraseñas se almacenan con hash y todo el tráfico viaja por HTTPS. | Must |
| RNF-06 | Cada endpoint valida autenticación, rol, perfil y permiso efectivo. | Must |
| RNF-07 | Se validan y sanean todas las entradas y se protege frente a inyección, CSRF y XSS. | Must |
| RNF-08 | Se cumple el RGPD: minimización, control de acceso, derechos de acceso, rectificación y supresión, y especial protección de datos de salud. | Must |
| RNF-09 | Las credenciales y secretos de integración viven en el backend y nunca en el frontend. | Must |
| RNF-10 | Las acciones relevantes quedan registradas en auditoría con trazabilidad suficiente. | Should |
| RNF-11 | El contrato OpenAPI se mantiene actualizado y validado en CI. | Must |
| RNF-12 | La API devuelve errores coherentes (401, 403, 404, 409, 422, 500) y el frontend los presenta al usuario. | Must |

## Compatibilidad y responsive

| ID | Requisito | Prioridad |
|---|---|---|
| RNF-13 | Diseño responsive desde 390×844 px hasta escritorio de 1440 px. | Must |
| RNF-14 | Funciona en navegadores actuales de escritorio y móvil (Chrome, Firefox, Edge, Safari). | Must |
| RNF-15 | Los modos claro y oscuro son visualmente coherentes en todas las pantallas. | Should |

## Accesibilidad

| ID | Requisito | Prioridad |
|---|---|---|
| RNF-16 | Cumplimiento de WCAG 2.1 nivel AA en contraste y etiquetado de campos. | Should |
| RNF-17 | Navegación completa por teclado con estados de foco visibles. | Should |
| RNF-18 | Objetivos táctiles de tamaño adecuado en la interfaz móvil. | Should |

## Disponibilidad y mantenimiento

| ID | Requisito | Prioridad |
|---|---|---|
| RNF-19 | El servicio mantiene una disponibilidad ≥ 95 % en horario de uso. | Should |
| RNF-20 | Los servicios se recuperan automáticamente ante fallos mediante reinicio de contenedores. | Should |
| RNF-21 | Se realizan copias de seguridad periódicas de la base de datos. | Should |
| RNF-22 | El sistema se despliega de forma reproducible con Docker Compose. | Must |
| RNF-23 | Un proceso de CI ejecuta lint, tests y validación del contrato en cada integración. | Should |
| RNF-24 | Los errores quedan registrados en logs consultables. | Should |
| RNF-25 | El esquema de base de datos es migrable mediante migraciones versionadas. | Should |
| RNF-26 | Existen datos de prueba (seeders) para demostrar la aplicación. | Should |

## Usabilidad y arquitectura frontend

| ID | Requisito | Prioridad |
|---|---|---|
| RNF-27 | Toda vista de datos incluye estados de carga, vacío, error y éxito identificables. | Must |
| RNF-28 | Toda acción del usuario recibe feedback inmediato. | Must |
| RNF-29 | La interfaz mantiene consistencia visual y de navegación entre todos los roles. | Should |
| RNF-30 | Los datos de negocio se obtienen y persisten mediante la API | Must |
| RNF-31 | El frontend usa tipos derivados del contrato OpenAPI y una capa API centralizada. | Should |

## Portabilidad y app móvil

| ID | Requisito | Prioridad |
|---|---|---|
| RNF-32 | El sistema se ejecuta en cualquier sistema operativo con Docker instalado. | Should |
| RNF-33 | Los datos principales (clientes, reservas, ocupación) se pueden exportar en CSV/JSON. | Could |
| RNF-34 | La API está desacoplada y es compartida por la aplicación web y la app móvil nativa. | Must |
| RNF-35 | No se almacenan datos de tarjeta; solo referencias de Stripe y estados de pago. Las claves y secretos de Stripe viven en backend. | Must |
| RNF-36 | Los webhooks de Stripe se validan por firma, son idempotentes y quedan registrados para evitar dobles cobros o activaciones duplicadas. | Must |
| RNF-37 | El entorno de desarrollo y pruebas usa Stripe en modo test con tarjetas de prueba; producción usará claves seguras y webhooks verificados. | Must |

---