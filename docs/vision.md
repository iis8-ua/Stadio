# Visión y contexto del proyecto: *STADIO*

## 1. Contexto y problema

La gestión diaria de un gimnasio comprende numerosos procesos relacionados con la administración de clientes, la planificación de clases, las reservas, la gestión de instalaciones y el seguimiento del entrenamiento de los clientes.

En este proyecto he identificado un problema real que he visto. En el gimnasio he visto que las herramientas que tiene están desactualizadas o que parte del trabajo se realiza de forma manualcomo puede ser el conteo de los usuarios que usan un tipo de sala en concreto, o la planificación de entrenamientos personales para el cliente se hacen a papel o en pizarras, es por eso que como usuario de este gimnasio me veo casi en la obligacion de actualizar estas tecnologias muy antiguas de su aplicacion actual y mejorar la experiencia de los clientes, además es solo para los clientes asi que hay otra para la gestion del gimnasio, y de reducir la intervención humana para llevar a cabo una gestion eficiente.

Tras una serie de investigaciones y análisis he llegado a la conclusión de estos problemas por parte del gimnasio al que voy:

- **Fragmentación de la información**: no existe una visión unificada de clientes, empleados, clases, reservas, ocupación y actividad deportiva.
- **Seguimiento insuficiente del entrenamiento**: no hay integrado nada para elaborar las rutinas, registrar las sesiones y analizar la evolución de los clientes.
- **Procesos manuales**: dependencia de tareas repetitivas para gestionar reservas, planificar entrenamientos y controlar determinadas instalaciones.
- **Poco control en los deportes**: pádel y tenis no tienen la manera de como controlar los accesos de sus clientes ya que no sabe quien son los que han reservado, solo saben el nombre
- **Control del aforo**: dificultad para conocer la ocupación en tiempo real y comparar la evolución mensual de salas y clases.
- **Comunicación pobre**: las notificaciones y avisos no llegan a los clientes mediante la aplicación por lo que no saben si hay algún tipo de aviso por parte del centro.
- **Limitaciones en la toma de decisiones**: falta de información consolidada y de herramientas de análisis que ayuden a evaluar la actividad del gimnasio.
- **Experiencia digital mejorable**: herramientas poco integradas para clientes y personal del centro.

Como solución se propone **STADIO**, una aplicación web integral que centraliza la operativa del gimnasio en una única plataforma con interfaces y permisos diferenciados según el rol y el perfil profesional.

La solución combina la gestión administrativa con las funcionalidades destinadas a clientes y personal técnico, incorpora la gestión de pádel y tenis, notificaciones por correo electrónico y push, y herramientas de análisis basadas en reglas y heurísticas. El objetivo no es solo digitalizar los procesos existentes, sino mejorar la coherencia de la información, reducir tareas repetitivas y facilitar el seguimiento de la actividad del gimnasio.

---

## 2. Objetivos

### Objetivo general

Diseñar y desarrollar una **aplicación web y móvil inteligente e integral para la gestión de un gimnasio**, que centralice la operativa del centro y las actividades de sus usuarios.

### Objetivos específicos

1. Identificar, definir y priorizar los requisitos funcionales y no funcionales del sistema.
2. Implementar la autenticación, la gestión de roles y tipos de empleados y permisos para clientes y personal tanto administrativo como trabajadores.
3. Desarrollar los módulos de gestión de clientes, empleados, clases, reservas, cancelaciones y reubicaciones en los diferentes deportes.
4. Implementar la gestión de pádel y tenis: niveles de juego para los clientes, perfiles deportivos, reservas controladas, asistencia, comportamiento de clientes y torneos.
5. Implementar la gestión de rutinas, la biblioteca de ejercicios, el registro de entrenamientos y el seguimiento de la evolución del cliente.
6. Desarrollar mecanismos de cálculo y análisis de la ocupación del centro, salas, pistas y clases.
7. Incorporar funcionalidades inteligentes basadas en reglas y heurísticas para clientes, entrenadores y administración, además de un chatbot de asistencia.
8. Implementar un módulo de notificaciones y comunicados para administración, recepción y el resto de roles con integración con las notificaciones push.
9. Preparar un entorno reproducible de desarrollo y despliegue mediante Docker Compose e incorporar mecanismos de integración continua.
10. Definir el contrato de la API con OpenAPI y verificar el sistema mediante pruebas automatizadas y criterios verificables de aceptación.

---

## 3. Alcance de la solución

### Dentro del alcance

- **Usuarios y seguridad**: autenticación, recuperación de contraseña, verificación de correo, gestión de perfiles, roles, permisos, sesiones y segundo factor de autenticación.
- **Aplicación móvil nativa**: app móvil para iOS y Android dentro del alcance y disponible para todos los roles, con experiencia completa por rol, autenticación Bearer, API compartida, pagos y notificaciones push.
- **Pagos de servicios con Stripe**: pagos en modo de pruebas para bonos y sesiones individuales de entrenamiento personal de pádel/tenis, reservas de pista/instalación con precio y check-up; precios configurables.
- **Gestión de personas**: clientes y empleados; perfiles de entrenador personal, instructor de clases, instructor de fitness y monitor deportivo; personal de administración, recepción y mantenimiento.
- **Tipos de socio y complementos**: tipo de socio base Stadio y activación de complementos como SCT, Pádel, Tenis o Personal Trainer (PT) desde la ficha del cliente.
- **Clases y reservas**: planificación de clases colectivas y sesiones deportivas, calendario, plazas, materiales, reservas, cancelaciones y reubicaciones.
- **Pádel y tenis**: niveles de juego, perfiles deportivos, reservas controladas por nivel y categoría, asistencia, bloqueo de pistas, comportamiento de clientes y torneos.
- **Servicios personales**: reserva de sesiones de entrenamiento personal y check-up con elección de entrenador personal disponible.
- **Entrenamiento**: creación y asignación de rutinas, calendario de rutinas por días, biblioteca de ejercicios, registro de entrenamientos y seguimiento del progreso.
- **Instalaciones**: gestión de salas, pistas y equipamiento, mantenimiento, incidencias con niveles de gravedad y cierre por el personal de mantenimiento.
- **Notificaciones**: avisos en la app, correo electrónico y push según configuración; bandejas para administración, recepción y resto de roles,
- **Comunidad y promociones**: logros, retos, niveles, puntos, actividad interna y promociones con categorías configurables.
- **Análisis inteligente**: indicadores, comparativas mensuales de ocupación, filtros de gráficas de clases por clase, día y franja horaria, detección de situaciones relevantes y recomendaciones basadas en reglas.
- **Asistencia conversacional**: chatbot orientado a resolver dudas sobre horarios, clases, reservas, instalaciones y servicios del gimnasio.
- **Administración y analítica**: configuración del gimnasio, paneles de indicadores, permisos, auditoría y herramientas de seguimiento.
- **Calendario laboral**: gestión de vacaciones de empleados con filtrado por rol y análisis de cobertura diaria.

### Alcance técnico

- **Frontend web**: aplicación web SPA desarrollada con React, TypeScript, Vite y Tailwind CSS.
- **Frontend móvil**: aplicación móvil nativa para iOS y Android (React Native + Expo + TypeScript) que consume la misma API REST/OpenAPI, usa autenticación Bearer, pagos y notificaciones push, con experiencia completa por rol.
- **Backend**: API REST desarrollada con Laravel y PHP
- **Base de datos**: MySQL.
- **Contrato de API**: OpenAPI definido con enfoque spec-first.
- **Autenticación**: Laravel Sanctum con cookie de sesión para la aplicación web y Bearer token para la aplicación móvil nativa.
- **Entorno de ejecución**: contenedores Docker y orquestación mediante Docker Compose.
- **Integraciones externas**: servicios de correo electrónico, notificaciones push y Stripe en modo de pruebas para simular pagos de bonos, reservas de pista y check-up. La biblioteca de ejercicios se incluye como catálogo local de la aplicación.
- **Calidad y automatización**: pruebas automatizadas, validación del contrato OpenAPI e integración continua mediante GitHub Actions.

### Fuera del alcance

- Redes sociales externas, marketplace o venta de productos. 
- Facturación completa, cuotas mensuales y control de accesos físicos o NFC.

---

## 4. Actores interesados

| Actor | Interés |
|-------|---------|
| **Gimnasio** | Centralizar la gestión, reducir tareas manuales y disponer de información para mejorar la operativa y la toma de decisiones |
| **Cliente** | Consultar y realizar entrenamientos, reservar clases y pistas, inscribirse en torneos, consultar su progreso y notificaciones |
| **Entrenador personal** | Gestionar clientes, diseñar rutinas, registrar entrenamientos y hacer seguimiento de su evolución |
| **Instructor de clases** | Gestionar sus clases, asistentes, materiales, gráficas de asistencia y filtros de análisis |
| **Instructor de fitness** | Gestionar la sala, equipamiento e incidencias |
| **Monitor deportivo** | Gestionar clases y reservas de pádel/tenis, cancelaciones con reubicación y resultados de torneos de sus deportes |
| **Administración** | Gestionar personas, clases, instalaciones, torneos, promociones, notificaciones, configuración e indicadores del negocio |
| **Recepción** | Atender la operativa diaria de clientes, empleados, reservas y notificaciones sin acceso a configuraciones avanzadas |
| **Mantenimiento** | Recibir notificaciones de incidencias y marcarlas como resueltas |

---

## 5. Perfiles de usuario y propuesta de valor

STADIO se organiza en torno a los siguientes roles y perfiles, con interfaces y permisos diferenciados:

### Cliente

- Consultar su actividad, rutinas y entrenamientos.
- Consultar su nivel deportivo, perfil y cuestionario.
- Reservar clases colectivas y clases de pádel/tenis según nivel y categoría.
- Reservar sesiones con entrenador personal o check-up.
- Inscribirse en torneos y consultar el bracket.
- Consultar su progreso, hábitos, logros y recomendaciones.
- Gestionar su información personal, preferencias y notificaciones.
- Consultar la ocupación disponible y sus avisos.
- Utilizar el asistente virtual.

### Personal

Un empleado puede tener uno o varios de los siguientes perfiles:

- **Entrenador personal**: gestiona sus clientes, crea y asigna rutinas, inicia y registra entrenamientos y consulta su evolución.
- **Instructor de clases**: gestiona la información de sus clases, asistentes, materiales, asistencia y gráficas por clase, día y franja horaria.
- **Instructor de fitness**: gestiona la sala, equipamiento e incidencias.
- **Monitor deportivo**: gestiona clases y reservas de pádel/tenis, cancelaciones con reubicación y resultados de torneos de sus deportes.

### Administración

- Gestionar clientes, empleados, roles, permisos y tipos de socio.
- Configurar clases, reservas, instalaciones, promociones y torneos.
- Supervisar la ocupación, las incidencias y el mantenimiento.
- Gestionar notificaciones y comunicados.
- Consultar indicadores operativos y análisis inteligente.
- Gestionar la configuración general y la auditoría.

### Recepción

- Atender clientes, altas, reservas y operativa diaria.
- Consultar y gestionar notificaciones.
- Gestionar empleados y complementos según permisos.
- Sin acceso a configuración avanzada, promociones ni gestión completa de instalaciones.

### Mantenimiento

- Recibir avisos de incidencias relevantes.
- Gestionar el estado de las incidencias y marcarlas como reparadas o cerradas.

**Propuesta de valor**: *una única plataforma* que cubre la operativa completa del gimnasio, incorpora gestión deportiva avanzada de pádel y tenis, seguimiento real del cliente, comunicación segmentada y toma de decisiones basada en datos.

