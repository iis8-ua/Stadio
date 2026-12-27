# Especificaciones del proyecto: *STADIO*

## 1. Descripción y alcance

STADIO es una aplicación web y móvil integral para la gestión de un gimnasio. Centraliza la operativa del centro y el día a día de sus usuarios: clientes, empleados, clases, reservas, actividades de pádel y tenis, torneos, rutinas, entrenamientos, seguimiento del progreso, pagos de servicios con Stripe, instalaciones, ocupación, notificaciones, comunidad, promociones, analítica y funcionalidades inteligentes.

La aplicación se organiza en torno a los siguientes roles y perfiles:

- **Cliente**: consume las actividades del gimnasio (reserva clases y pistas, entrena, consulta su progreso, participa en torneos y comunidad, etc.)
- **Personal**: empleados con uno o varios perfiles:
  - Entrenador personal.
  - Instructor de clases.
  - Instructor de fitness.
  - Monitor deportivo.
- **Administración**: control completo de la operativa, configuración, permisos, promociones y analítica.
- **Recepción**: gestión diaria de clientes, empleados, reservas, notificaciones y consulta operativa, sin acceso a configuración avanzada ni promociones.
- **Mantenimiento**: gestión de incidencias y equipamiento.


## 2. Roles y tipos de usuario

### Cliente

Usuario que consume las actividades del gimnasio. Su acceso a determinadas áreas depende de los complementos activos en su tipo de socio:

- **Stadio**: sala, actividades dirigidas y piscina.
- **SCT**: añade Hyrox y CrossFit a las reservas de clases.
- **Pádel**: clases, entrenamientos personales y reserva de pistas de pádel.
- **Tenis**: clases, entrenamientos personales y reserva de pistas de tenis.
- **Personal Trainer (PT)**: entrenador personal asignado y seguimiento personalizado.

### Personal

Los empleados pueden tener uno o varios de los siguientes perfiles:

- **Entrenador personal**: gestiona clientes asignados, sesiones personales, rutinas, biblioteca de ejercicios, calendario de rutinas, registro de entrenamientos y análisis de coaching.
- **Instructor de clases**: gestiona sus clases colectivas, asistentes, materiales, horarios y gráficas de asistencia y ocupación con filtros por clase, día y franja horaria.
- **Instructor de fitness**: gestiona la sala, equipamiento, ocupación, incidencias y análisis de sala.
- **Monitor deportivo**: gestiona clases y reservas de pádel/tenis, cancelaciones con reubicación, resultados de torneos de sus deportes y análisis deportivo.

### Administración y recepción

- **Administración** controla todos los módulos, configuración, permisos, promociones, instalaciones, torneos, notificaciones, auditoría y analítica.
- **Recepción** comparte el espacio administrativo para clientes, empleados, clases, reservas, deportes, comunidad y notificaciones, pero no puede acceder a configuración, promociones ni gestión completa de instalaciones.

### Mantenimiento

Accede a un portal específico con incidencias, equipamiento, notificaciones y perfil. Puede consultar y actualizar el estado de incidencias y marcarlas como reparadas o cerradas.

## 3. Funcionalidades del frontend

### Comunes

- Inicio de sesión, cierre de sesión, recuperación de contraseña y verificación de correo.
- Autenticación en dos pasos para administración.
- Gestión de perfil, avatar, datos personales, preferencias y cambio de contraseña.
- Modo claro/oscuro.
- Diseño responsive con navegación lateral en escritorio y móvil.
- Aplicación móvil nativa para iOS y Android (React Native + Expo + TypeScript) con experiencia completa por rol, navegación adaptada, autenticación Bearer, pagos y notificaciones push.
- Campana de notificaciones sincronizada con la bandeja correspondiente.
- Estados visuales de carga, vacío, error, éxito, deshabilitado, modal y confirmación.
- Selector de perfil para empleados con varios roles.

### Cliente

- **Inicio**: resumen de entrenamiento, próxima clase o reserva y estado de la actividad.
- **Entrenamiento**:
  - Rutina asignada y rutinas propias.
  - Crear, editar, duplicar y eliminar rutinas propias.
  - Rutina activa con ejercicios, series individuales, peso, repeticiones, descanso, RIR y RPE.
  - Entrenamiento activo con temporizador, notas, biblioteca de ejercicios, asistente de entrenamiento y resumen final.
  - Calendario de entrenamientos, estadísticas semanales y detalle de sesiones.
  - El cliente sin complemento PT puede guardar sus propios entrenamientos en su historial.
  - El cliente con PT puede consultar rutinas y realizar la sesión, pero no puede guardar el registro: lo registra su entrenador personal.
- **Servicios personales**:
  - Reserva de sesión de entrenamiento personal de 60 minutos con elección de entrenador disponible.
  - Solicitud de check-up de 30 minutos con precio configurable (12 € por defecto) y pago mediante Stripe.
  - Consulta y gestión de solicitudes en “Mis reservas” con estado de pago.
- **Pagos con Stripe**:
  - Pago en modo de pruebas de bonos y sesiones individuales de entrenamiento personal de pádel/tenis, reservas de pista/instalación con precio y check-up.
  - La reserva o bono queda pendiente y bloquea la plaza 15 minutos mientras se completa el pago.
  - Confirmación por webhook firmado e idempotente; liberación si caduca o falla.
  - Reembolso simulado si se cancela antes del inicio; sin cobro adicional al reubicar.
  - Historial y reintento de pagos fallidos.
- **Progreso**:
  - Gráficas de carga, volumen, frecuencia y peso corporal por periodos.
  - Objetivos personales.
  - Medidas corporales.
  - Resumen de análisis inteligente.
- **Deportes**:
  - Inicio de deportes con acceso a pádel, tenis, Cross Training, Sincro Stadio y torneos.
  - Perfil deportivo, cuestionario inicial y nivel por deporte.
  - Consulta de clases de pádel/tenis con disponibilidad, nivel y categoría.
  - Reserva controlada según nivel y categoría/género.
  - Reserva de pistas y entrenamientos personales de pádel/tenis con tarifas y bonos.
  - Inscripción en torneos y consulta del bracket.
- **Clases y reservas**:
  - Calendario de clases colectivas y reserva/cancelación.
  - Mis reservas de clases, instalaciones y deportes.
  - Estados de clase completa, disponible y plazas.
- **Biblioteca de ejercicios**:
  - Catálogo con búsqueda, filtros, detalle de ejercicio, favoritos y alternativas.
- **Comunidad**:
  - Perfil público, logros, retos, niveles, puntos y actividad.
- **Promociones**:
  - Listado de promociones y acceso a información externa cuando aplique.
- **Notificaciones**:
  - Bandeja personal, comunicados, detalle, marcar como leída, archivar y eliminar.
- **Perfil y configuración**:
  - Datos personales, verificación de correo, preferencias, medidas y calendario.
- **Asistente virtual**: chatbot para dudas sobre clases, reservas, instalaciones y servicios.

### Entrenador personal

- **Dashboard**: resumen de clientes, sesiones próximas y rutinas pendientes.
- **Mis clientes**: listado filtrable por nombre y objetivo; ficha con datos, tipo de socio, nivel deportivo, comportamiento, progreso, coaching, historial y planificación semanal.
- **Sesiones**: solicitudes de sesiones personales y check-up, con aceptación o rechazo y motivo.
- **Registro de entrenamientos**:
  - Acceso desde la ficha del cliente.
  - Uso de la rutina asignada al día actual en el calendario de rutinas.
  - Bloqueo si no hay rutina asignada para hoy.
  - Registro de series, pesos, repeticiones, notas, ejercicios añadidos y duración.
  - Guardado en el historial del cliente e indicación del entrenador que lo registró.
- **Rutinas**: biblioteca propia, creación/edición/duplicado/eliminación y asignación a clientes.
- **Calendario de rutinas**: planificación semanal por cliente y asignación de una rutina a cada día.
- **Biblioteca de ejercicios**: consulta del catálogo.
- **Horarios**: agenda semanal y turnos.
- **IA**: análisis de clientes, adherencia, evolución y recomendaciones.

### Instructor de clases

- **Dashboard**:
  - Clases de hoy y tarjetas de resumen.
  - Evolución de asistencia semanal/diaria y por horas si se filtra un día.
  - Ocupación por clase.
  - Filtros por clase concreta, día específico y franja horaria mediante selector nativo de hora.
- **Mis clases**: listado filtrable por tipo, sala y próximas/todas; edición de clases y materiales; asistentes.
- **Horario y perfil**.

### Instructor de fitness

- **Sala**: plano, zonas, equipamiento, estado, ocupación e incidencias.
- **Registro de ocupación** por zonas y franjas.
- **Incidencias**: creación y consulta.
- **IA de sala**: análisis de ocupación, equipamiento e incidencias.
- **Horario y perfil**.

### Monitor deportivo

- **Clases deportivas**: sesiones, reservas, ocupación y reubicación entre clases compatibles.
- **Cancelación de sesión**: cancelación de clase con reubicación de inscritos cuando corresponda y liberación de pista.
- **Torneos**: consulta de torneos de sus deportes y gestión de resultados/bracket, sin creación de torneos.
- **Horario y perfil**.
- **IA deportiva**: análisis de ocupación, plazas, conflictos y recomendaciones.

### Administración

- **Dashboard**: KPIs operativos, clases del día, actividad reciente y ocupación actual.
- **Notificaciones**: bandeja unificada de administración/recepción, tipos configurables, comunicación a uno o varios roles, lectura, archivo y eliminación.
- **Clientes**:
  - Alta, edición, desactivación y consulta.
  - Activación/desactivación de complementos del tipo de socio.
  - Asignación, cambio o retirada de entrenador personal.
  - Gestión de cuenta de acceso y vista previa del correo de alta.
  - Ficha con perfil, niveles deportivos, comportamiento, progreso, historial y reservas.
- **Empleados**:
  - Alta, edición, baja, roles, horarios y clases asignadas.
  - Cuenta de acceso y correo de alta.
  - Calendario de vacaciones con filtro por rol y análisis de cobertura.
- **Clases**: tipos de clase, sesiones, calendario, creación/edición/eliminación, materiales, salas, instructores y conflictos.
- **Reservas**: gestión y consulta de reservas de clases, deportes e instalaciones, con estado de pago cuando corresponda.
- **Deportes**:
  - Sesiones de pádel/tenis, clases, niveles, monitor, pista, aforo y precios cuando aplique.
  - Asistencia y comportamiento de clientes.
  - Gestión de niveles configurable por deporte.
  - Torneos: creación, edición, publicación, cierre, bracket y resultados.
- **Comunidad**: gestión de retos, logros, niveles y contenido comunitario.
- **Instalaciones**:
  - Salas, pistas, categorías, plano y equipamiento.
  - Ocupación y gráficas mensuales.
  - Mantenimiento e incidencias.
- **Promociones**: creación y gestión de promociones y categorías.
- **Configuración**:
  - Datos del gimnasio.
  - Precios configurables de bonos, sesiones, pistas y check-up.
  - Preferencias y apariencia.
  - Roles y permisos.
  - Notificaciones y canales.
  - Integraciones de correo, push y Stripe (claves solo en backend).
  - Seguridad, sesiones activas y auditoría.
- **Perfil**.

### Recepción

- Acceso al panel administrativo con las secciones permitidas.
- Gestión de clientes, empleados, clases, reservas, deportes, comunidad y notificaciones.
- Sin acceso a configuraciones avanzadas, promociones ni gestión completa de instalaciones.

### Mantenimiento

- **Incidencias**: listado, detalle y cambio de estado hasta resolver/cerrar.
- **Equipos**: consulta y actualización del estado del equipamiento.
- **Notificaciones** y perfil.

## 4. Tipo de backend y arquitectura de integración

- **Frontend web**: SPA con React, TypeScript, Vite, Tailwind CSS y Recharts.
- **App móvil nativa**: iOS y Android con React Native + Expo + TypeScript, consumiendo la misma API OpenAPI, autenticación Bearer, pagos y push, con experiencia completa por rol.
- **Backend**: Laravel y PHP con API REST.
- **Pagos**: Stripe en modo de pruebas (Checkout/PaymentIntent, webhooks firmados e idempotentes).
- **Base de datos**: MySQL 8.
- **Contrato de API**: OpenAPI 3.1 con enfoque spec-first.
- **Autenticación**: Laravel Sanctum.
- **Autenticación en dos pasos** para administración.
- **Verificación de correo** del cliente.
- **Clientes de API**: la web usa cookie de sesión; la app móvil usará tokens Bearer de Sanctum con abilities mínimas, caducidad y revocación.
- **Despliegue**: Docker / Docker Compose y CI.
- **Comunicación**: JSON sobre HTTPS.

## 5. Responsabilidades del backend

- Autenticación, sesiones, recuperación de contraseña, 2FA, verificación de correo y autorización por rol/perfil/permiso.
- Almacenar y servir todos los datos del dominio: clientes, empleados, vacaciones, membresías, clases, reservas, deportes, niveles, perfiles, comportamiento, torneos, rutinas, entrenamientos, medidas, objetivos, instalaciones, ocupación, equipamiento, incidencias, notificaciones, comunidad, promociones y auditoría.
- Aplicar reglas de negocio:
  - Validación de aforo, duplicados y ventanas de reserva.
  - Niveles y categorías en reservas deportivas.
  - Categorías/género y compatibilidad en reubicaciones.
  - Cancelación de sesiones y liberación de pista.
  - Puntuación de comportamiento y ajustes manuales.
  - Inscripción, emparejamiento, bracket y resultados de torneos.
  - Asignación PT y validación de entrenamientos registrados por entrenador.
  - Gestión de vacaciones y permisos.
  - Envío y estado de notificaciones.
  - Creación de sesiones de pago Stripe, bloqueo de plazas 15 minutos, confirmación por webhook, liberación por caducidad/fallo, reembolso simulado y prevención de dobles cobros.
- Validar todas las peticiones y devolver errores coherentes (401, 403, 404, 409, 422, 500).
- Exponer paginación y filtros en listados.
- Generar y enviar notificaciones por correo y push de forma asíncrona.
- Mantener la auditoría de acciones relevantes.
- Servir los datos necesarios para analítica, gráficas e IA basada en reglas.

## 6. Integraciones externas

- **Correo electrónico**: envío real de correos de cuenta, recuperación de contraseña y notificaciones mediante proveedor transaccional o SMTP.
- **Notificaciones push**: envío real mediante servicio push (FCM/APNs) para los canales configurados; en desarrollo puede simularse.
- **Stripe**: pasarela de pago en modo de pruebas para bonos, pistas y check-up, con webhook validado por firma. No se almacenan datos de tarjeta.
- **Biblioteca de ejercicios**: catálogo local incluido en la aplicación, sin dependencia de una API externa.
- **Enlaces externos del club**: promociones y páginas informativas pueden enlazar a recursos externos del club.

## 7. Inteligencia artificial y chatbot

Las funcionalidades inteligentes se basan en reglas y heurísticas sobre los datos registrados, sin depender de modelos generativos externos:

- **Cliente**:
  - Análisis de evolución, estancamientos, equilibrio muscular, adherencia, recuperación y recomendaciones.
  - Resumen inteligente en la pantalla de progreso.
- **Entrenador personal**:
  - Priorización de clientes, adherencia, evolución y acciones recomendadas.
- **Instructor de fitness**:
  - Análisis de ocupación, equipamiento e incidencias.
- **Monitor deportivo**:
  - Análisis de ocupación, conflictos de pistas, plazas y recomendaciones.
- **Chatbot**:
  - Asistente virtual del cliente para resolver dudas sobre horarios, clases, reservas y servicios a partir de la información del centro.

