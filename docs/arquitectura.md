# Arquitectura del sistema: *STADIO*

## 1. Visión general

STADIO es una **aplicación web y móvil** compuesta por un frontend SPA, una app móvil nativa y una **API REST** propia con **MySQL** como base de datos, orquestada con **Docker**. La comunicación entre navegador y API se realiza mediante JSON y el contrato se documenta con **OpenAPI**. En producción debe protegerse mediante HTTPS; en desarrollo local puede utilizarse HTTP.

| Capa | Tecnología |
|---|---|
| Presentación web (SPA) | React 19 + TypeScript + Vite + Tailwind CSS + Recharts |
| Presentación móvil | React Native + Expo + TypeScript (iOS y Android), experiencia completa por rol |
| Aplicación (API REST) | Laravel + PHP |
| Datos | MySQL 8 |
| Contrato de API | OpenAPI 3.1 + generación de tipos TypeScript |
| Autenticación | Laravel Sanctum híbrido: cookie de sesión SPA + Bearer para app móvil nativa + 2FA para administración |
| Pagos | Stripe en modo de pruebas (Checkout/PaymentIntent + webhooks) |
| Infraestructura | Docker Compose (PHP-FPM + Nginx + MySQL + worker de colas) + GitHub Actions |

## 2. Estilo arquitectónico

- **Cliente–servidor**: frontend SPA y API tienen responsabilidades separadas y se comunican mediante una API REST documentada.
- **Spec-first**: el contrato OpenAPI se define y valida antes de implementar frontend y backend; frontend genera tipos desde el contrato.
- **Arquitectura en capas en backend**: `Controller → Service → acceso a datos (Eloquent)`; la lógica de negocio vive en servicios de dominio y los modelos Eloquent se centran en datos, relaciones, casts y scopes sencillos.
- **Multi-rol y multiperfil**: un único backend sirve a cliente, personal, administración, recepción y mantenimiento; el personal puede tener varios perfiles y cambiar el perfil activo.
- **Integraciones encapsuladas**: correo electrónico, push y Stripe se integran mediante adaptadores/servicios de Laravel; la biblioteca de ejercicios es local y no depende de un servicio externo en ejecución.

## 3. Componentes

### 3.1 Frontend (SPA)

- Vistas por rol y perfil con rutas protegidas (`RequireRole`/`RequireProfile`).
- Consumo de la API REST mediante una capa cliente centralizada (`src/api`): cliente HTTP, servicios por dominio y hooks asíncronos con estados de carga/error/refetch.
- **No se almacenan datos de negocio en `localStorage`**. Solo pueden persistirse preferencias visuales como el tema o el idioma.
- Tipos TypeScript derivados del contrato OpenAPI y adaptadores para respuestas del backend si usa formatos internos distintos.
- Estados comunes: carga, vacío, error y éxito; toasts/confirmaciones; modo claro/oscuro; responsive.
- Autenticación mediante Laravel Sanctum con cookie de sesión para la SPA: el navegador obtiene la cookie CSRF (`/sanctum/csrf-cookie`), inicia sesión y envía las peticiones con credenciales. No se almacenan tokens en `localStorage`. Ante `419` se refresca la cookie CSRF y se reintenta una vez; ante `401` se redirige al login.
- La aplicación móvil nativa (React Native + Expo + TypeScript) consume la misma API usando **Bearer tokens** de Sanctum con abilities mínimas, caducidad y revocación, almacenados en el almacén seguro del dispositivo. Ofrece experiencia completa por rol. OpenAPI documenta ambos esquemas de seguridad: `cookieAuth` para la SPA y `bearerAuth` para la app móvil/API.
- Pantallas de cliente, portales de personal, panel administrativo y portal de mantenimiento.
- Módulos destacados: entrenamiento y rutinas, progreso, reservas de clases e instalaciones, pádel/tenis (niveles, torneos, comportamiento), notificaciones, comunidad, promociones, ajustes y analítica.

### 3.2 Backend (API REST Laravel)

Arquitectura en capas: los servicios coordinan la lógica de negocio; Eloquent gestiona persistencia; los repositorios solo se introducen cuando aportan una abstracción útil. Los DTO definen contratos de entrada/salida. No es obligatorio crear un DTO por operación.

**Responsabilidades por capa**

| Capa | Responsabilidad | No debe contener |
|---|---|---|
| **Controller** | Recibir HTTP, validar con Form Requests, autorizar con Policies/Gates, delegar en el servicio y responder con Resource y código HTTP adecuado | Lógica de negocio, consultas, transacciones |
| **Service** | Lógica de negocio, orquestación y transacciones del dominio | Detalles HTTP |
| **Acceso a datos** | Consultas y persistencia con Eloquent o repositorios justificados | Reglas de negocio |
| **Model** | Datos, relaciones, casts y scopes sencillos | Orquestación compleja de casos de uso |
| **DTO** | Transporte tipado y contrato de API | Lógica de negocio |

**Dominios de servicio recomendados**:

- `AuthService` / `AccountService`: login, sesiones, recuperación, verificación, 2FA, creación de cuentas y correo de acceso.
- `ClientService`, `EmployeeService`, `MembershipService`, `VacationService`.
- `ClassService`, `ClassBookingService`, `ClassRelocationService`.
- `RoutineService`, `ExerciseService`, `TrainingService`.
- `PersonalTrainingService`: asignación PT, sesiones personales y check-up.
- `SportService`: niveles, perfiles, reservas de clases/pistas/entrenamientos, bonos y asistencia.
- `BehaviorService`: puntuación compartida pádel/tenis, asistencia y ajustes.
- `TournamentService`: inscripciones, emparejamientos, bracket y resultados.
- `FacilityService`, `OccupancyService`, `IncidentService`, `MaintenanceService`.
- `NotificationService`, `BroadcastService`, `NotificationTypeService`.
- `PaymentService`, `StripeGateway`: checkout, estados, webhooks, reembolsos y conciliación.
- `CommunityService`, `PromotionService`, `AIService`, `ChatbotService`.
- `SettingsService`, `AuditService`.

Flujo habitual: `Request → FormRequest/Policy → Controller → Service → Eloquent/BD → Resource → JSON`.

El backend incorpora además: migraciones versionadas, Factories/Seeders, Form Requests, API Resources, Policies/Gates, Jobs y colas, Scheduler, notificaciones, logs y auditoría.

### 3.3 Datos y almacenamiento

- **MySQL 8** como base de datos relacional principal.
- Tablas principales: usuarios/cuentas, roles/permisos, clientes y tipos de socio, empleados y vacaciones, clases/sesiones/reservas, niveles/perfiles deportivos, reservas deportivas/asistencia/bonos, comportamiento, torneos/inscripciones/partidos, rutinas/ejercicios/asignaciones, entrenamientos y series, medidas/objetivos, **pagos/eventos Stripe/precios de servicios**, instalaciones/ocupación/equipamiento/incidencias/mantenimiento, notificaciones/tipos/comunicados, comunidad, promociones, configuración y auditoría.
- **Storage** (Laravel Storage) para avatares y recursos subidos; las imágenes/GIF del catálogo de ejercicios se sirven como recursos locales de la aplicación.
- Colas y sesiones en BD o Redis según despliegue; almacenamiento de trabajos para envíos asíncronos de correo/push.
- La biblioteca de ejercicios es local (seeder/importación controlada) y no requiere API externa en tiempo de ejecución.

### 3.4 Infraestructura

- **Docker Compose**: PHP-FPM + Nginx + MySQL + worker de colas/scheduler.
- **Nginx**: servidor web y cabeceras de seguridad.
- **GitHub Actions**: lint, tests, validación de OpenAPI y build.
- Variables de entorno para credenciales de BD, correo y push.

## 4. Seguridad y autorización

- **Autenticación web (SPA)**: Laravel Sanctum con cookie de sesión, CSRF y cookies `HttpOnly`, `Secure` en producción y `SameSite=Lax`. El frontend nunca guarda tokens en `localStorage`.
- **Autenticación móvil**: **Bearer tokens** de Sanctum con abilities mínimas, caducidad y revocación; la app móvil los guarda en almacenamiento seguro.
- **Contrato OpenAPI**: define los esquemas `cookieAuth` (SPA) y `bearerAuth` (app móvil/API). El backend puede validar ambos con `auth:sanctum` manteniendo la protección CSRF solo para peticiones con cookie de sesión.
- **Roles**: cliente, personal (con perfiles entrenador personal, instructor de clases, instructor de fitness y monitor deportivo), administración, recepción y mantenimiento.
- **Autorización en dos niveles**: rol global + perfil/permisos efectivos; Policies y middleware en backend. La protección de rutas en React es solo de navegación.
- **Multiperfil**: un empleado puede tener varios perfiles y cambiar el activo; las peticiones se autorizan contra los permisos derivados del perfil activo y roles.
- **2FA**: obligatoria para administración (TOTP, Laravel Fortify o equivalente) con códigos de recuperación y procedimiento de emergencia en servidor.
- **Verificación de correo**: cliente puede verificar su email desde su perfil; el estado se registra y se avisa cuando está pendiente.
- **Validación y saneado** en todas las entradas; consultas parametrizadas/Eloquent; escape de salida para mitigar XSS.
- **CSRF** obligatorio en rutas con sesión mediante cookie y cabecera `X-XSRF-TOKEN`.
- **Contraseñas** con hash robusto; HTTPS obligatorio en producción.
- **Secretos** de correo, push, Stripe, BD y servicios externos solo en backend/variables de entorno; nunca en el frontend ni en respuestas.
- **Pagos**: no se almacenan datos de tarjeta; solo referencias de Stripe, importes y estados. Webhooks con verificación de firma e idempotencia; bloqueo de plaza 15 minutos; reembolso simulado antes del inicio y sin doble cobro al reubicar.
- **Rate limiting** en login, recuperación de contraseña y endpoints sensibles.
- **RGPD**: minimización de datos, control de acceso, especial protección de datos de salud/mediciones y auditoría de accesos a datos sensibles.
- **Cabeceras de seguridad HTTP** en Nginx: CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin` y HSTS en producción (ajustar CSP para desarrollo con Vite HMR).
- **Auditoría**: registro de acciones relevantes con usuario, acción, entidad, detalle y fecha.

## 5. Integraciones externas

| Integración | Mecanismo |
|---|---|
| **Correo electrónico** | Laravel Notifications/Mail con proveedor transaccional tipo Resend o SMTP; envío asíncrono por colas para correos de cuenta, recuperación y avisos. |
| **Notificaciones push** | Laravel Notifications con canal push (FCM/APNs) y colas; tokens de dispositivo asociados al usuario, con baja y renovación. |
| **Biblioteca de ejercicios** | Catálogo local incluido en la aplicación; sin API externa en ejecución. |
| **Enlaces externos del club** | Promociones y páginas informativas pueden abrir recursos externos del gimnasio. |
| **App móvil nativa** | Consume la API OpenAPI, usa Bearer tokens, pagos y servicios push, con experiencia completa por rol. |
| **Stripe** | Modo de pruebas para bonos, reservas de pista y check-up; Checkout/PaymentIntent, webhooks firmados, reembolsos simulados y conciliación por `payment_id`/`checkout_session_id`. |


## 6. Requisitos no funcionales

| RNF | Cómo se aborda |
|---|---|
| Rendimiento (RNF-01..04) | Índices en BD, paginación/filtros en servidor, cache cuando aplique, transacciones y colas para trabajos asíncronos de comunicación. |
| Seguridad (RNF-05..12) | Sanctum, HTTPS, CSRF, 2FA, permisos por rol/perfil, validación/saneado, RGPD, secretos en backend, auditoría y validación del contrato OpenAPI. |
| Pagos y Stripe (RNF-35..37) | Stripe Test Mode, sin datos de tarjeta, webhooks firmados e idempotentes, transacciones, bloqueo temporal 15 min y conciliación de eventos. |
| Compatibilidad (RNF-13..15) | Responsive de 390 a 1440 px, navegadores actuales y modo claro/oscuro coherente. |
| Accesibilidad (RNF-16..18) | WCAG 2.1 AA, teclado/foco visible y objetivos táctiles adecuados. |
| Disponibilidad (RNF-19..21) | Contenedores reanudables, backups de BD y configuración de producción. |
| Despliegue (RNF-22..26) | Docker Compose, CI, logs, migraciones versionadas y seeders de demostración. |
| Usabilidad y frontend (RNF-27..31) | Estados de carga/vacío/error/éxito, feedback de acciones, consistencia visual, datos solo vía API y tipos derivados de OpenAPI. |
| Portabilidad y app móvil (RNF-32..34) | Ejecución con Docker, exportación de datos y API desacoplada compartida con la app móvil. |

## 7. Decisiones de arquitectura

| ID | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| 01 | **SPA + API REST** desacopladas | Monolito con vistas renderizadas | Separación front/back, reutilización y despliegue independiente. |
| 02 | **Laravel** como backend | Node/Express, Django | Ecosistema maduro y stack definido. |
| 03 | **MySQL 8** como BD | SQLite en producción | Soporte, relaciones y despliegue previsto. |
| 04 | **Sanctum híbrido: cookie de sesión para la SPA y Bearer tokens para la app móvil nativa** | JWT propio o tokens en `localStorage` | Integración nativa, CSRF para web, menor exposición a XSS en navegador y tokens revocables/abilities para la app móvil. OpenAPI documenta `cookieAuth` + `bearerAuth`. |
| 05 | **Policies + roles/perfiles/permisos** | Solo middleware por rol | Permite autorización fina y multiperfil. |
| 06 | **Notificaciones multicanal con colas** | Envío SMTP síncrono | Email/push/in-app asíncronos y reintentables. |
| 07 | **OpenAPI 3.1 spec-first** y generación de tipos TypeScript | Documentación manual desactualizada | Contrato único para web, backend y app móvil nativa. |
| 08 | **Biblioteca de ejercicios local** | API externa de ejercicios en ejecución | Sin dependencia externa ni límites de terceros. |
| 09 | **Storage de Laravel** para avatares y recursos | Guardar imágenes en BD o base64 | Buen rendimiento y gestión de archivos. |
| 10 | **Docker Compose + GitHub Actions** | Despliegue manual | Reproducibilidad y automatización. |
| 11 | **PHPUnit/Pest + Vitest + validación de contrato** | Pruebas manuales | Regresión automatizada en CI. |
| 12 | **IA y chatbot con reglas/heurísticas en backend** | LLM externo obligatorio | Determinismo, coste cero y protección de datos. |
| 13 | **Stripe en modo de pruebas con PaymentService/StripeGateway** | Gestión propia de tarjetas | PCI mínimo, pagos simulados seguros, webhooks idempotentes y fácil paso a producción. |

## 8. Criterios de implementación

- **Transacciones y concurrencia**: reservas de clases, reservas deportivas, cancelaciones/reubicaciones, inscripciones y resultados de torneos, asistencia/comportamiento, registro de entrenamientos y envíos de notificaciones deben usar transacciones y restricciones únicas cuando corresponda.
- **Autorización en servidor**: proteger una ruta en React mejora la navegación, pero no sustituye la validación de permisos en Laravel.
- **Secretos y configuración**: credenciales de BD, correo y push viven en variables de entorno; nunca en el repositorio ni en respuestas.
- **Integraciones externas**: las llamadas a correo y push deben ser asíncronas, con reintentos, cola de fallos y logs; los tokens push deben poder revocarse o renovarse. Los pagos con Stripe deben usar transacciones locales, webhooks firmados e idempotencia para evitar dobles cobros/activaciones.
- **Sesión y dominios**: SPA y API comparten dominio de nivel superior o se sirven desde el mismo origen vía proxy/Nginx. Configurar `SESSION_DOMAIN`, CORS con credenciales y `SANCTUM_STATEFUL_DOMAINS`, incluyendo hosts/puertos de desarrollo (Vite).
- **Cabeceras y CSP**: aplicar CSP estricta en producción; en desarrollo permitir HMR de Vite.
- **Servicios y duplicación**: separar servicios por dominio y evitar duplicar reglas entre frontend y backend; el backend es la autoridad.
- **Persistencia**: no guardar datos de dominio en `localStorage`; las preferencias de tema/idioma pueden permanecer locales.
- **Versiones**: fijar versiones compatibles en `composer.json`, `package.json` e imágenes Docker.
- **OpenAPI**: mantener el YAML actualizado, validarlo en CI y regenerar tipos del frontend cuando cambie el contrato. Incluir los esquemas de seguridad `cookieAuth` y `bearerAuth` y documentar en cada operación protegida el esquema admitido.
