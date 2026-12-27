# Diseño del sistema: *STADIO*

## 1. Criterios generales

El diseño toma como referencia **GRASP**, **SOLID** y patrones **GoF**, sin aplicarlos de forma obligatoria. Se prioriza una solución sencilla, testeable y coherente con Laravel: si una operación se resuelve bien con Eloquent y un servicio pequeño, no se añaden capas innecesarias.

**Reparto de responsabilidades**:

- Los **controladores** reciben HTTP, validan con Form Requests, autorizan con Policies/Gates y delegan.
- Los **servicios de dominio** concentran reglas de negocio, transacciones y coordinación entre entidades.
- Los **modelos Eloquent** gestionan persistencia, relaciones, casts y scopes sencillos.
- Los **DTO** definen contratos de entrada y salida.
- Los **repositorios** se introducen solo cuando existe una consulta compleja o reutilizada que lo justifique.
- Los **Jobs, eventos y notificaciones** gestionan trabajo asíncrono y efectos secundarios.
- El **frontend** consume la API, presenta estado y validaciones de interfaz, pero no es la autoridad de las reglas de negocio.

## 2. Dominios y servicios

| Dominio | Servicios principales | Responsabilidad |
|---|---|---|
| Cuentas y acceso | `AuthService`, `AccountService`, `PermissionService` | Login, sesión, recuperación, verificación, 2FA, alta de cuentas, roles/perfiles y permisos |
| Personas | `ClientService`, `EmployeeService`, `MembershipService`, `VacationService` | Clientes, empleados, tipos de socio, complementos, horarios y vacaciones |
| Clases | `ClassService`, `ClassBookingService`, `ClassRelocationService` | Tipos, sesiones, materiales, reservas, aforo y reubicaciones |
| Entrenamiento | `ExerciseService`, `RoutineService`, `TrainingService`, `PersonalTrainingService` | Biblioteca local, rutinas, planificación, entrenamientos, PT y check-up |
| Deportes | `SportService`, `SportBookingService`, `BehaviorService`, `TournamentService` | Niveles, perfiles, reservas de pádel/tenis, bonos, asistencia, comportamiento y torneos |
| Instalaciones | `FacilityService`, `OccupancyService`, `IncidentService`, `MaintenanceService` | Espacios, equipamiento, reservas, ocupación, incidencias y mantenimiento |
| Comunicación | `NotificationService`, `BroadcastService`, `NotificationTypeService` | Bandejas, tipos, comunicados, canales y envíos |
| Comunidad | `CommunityService`, `PromotionService`, `AIService`, `ChatbotService` | Logros, retos, promociones, análisis por reglas y asistente |
| Pagos | `PaymentService`, `StripeGateway` | Checkout, bloqueo temporal de plazas, webhooks, reembolsos y conciliación |
| Administración | `SettingsService`, `AuditService` | Configuración, integraciones, seguridad y trazabilidad |

## 3. Autenticación y autorización

### 3.1 Esquema híbrido de Sanctum

- **SPA web**: cookie de sesión `HttpOnly`, `Secure` en producción `SameSite=Lax`, con obtención previa de CSRF (`/sanctum/csrf-cookie`) y envío de `X-XSRF-TOKEN` en escrituras. El frontend no guarda tokens en `localStorage`.
- **App móvil**: **Bearer tokens** de Sanctum con abilities mínimas, caducidad y revocación, almacenados en el almacén seguro del dispositivo.
- **OpenAPI**: documenta `cookieAuth` y `bearerAuth`; las operaciones indican qué esquema admiten para web y app móvil.
- **Backend**: `auth:sanctum` valida ambos tipos; la protección CSRF se aplica a peticiones con cookie de sesión. El token de dispositivo push no se confunde con el token de autenticación de usuario.

### 3.2 Autorización

- **Roles globales**: cliente, personal, administración, recepción y mantenimiento.
- **Perfiles del personal**: entrenador personal, instructor de clases, instructor de fitness y monitor deportivo; un empleado puede tener varios y cambiar el perfil activo.
- **Permisos efectivos**: combinación de rol, perfil activo y matriz de permisos configurable.
- **Policies y Gates** en Laravel para reglas finas: un cliente solo accede a sus datos; un entrenador personal solo a sus clientes PT; un monitor solo a sesiones/torneos de sus deportes; recepción no accede a configuración, promociones ni gestión completa de instalaciones.
- La ocultación de rutas en React es solo UX; el backend siempre autoriza.

## 4. Ejemplos de diseño

### 4.1 Reservar una clase deportiva controlada

```mermaid
sequenceDiagram
  participant C as Cliente
  participant Ctrl as SportBookingController
  participant Svc as SportBookingService
  participant DB as MySQL
  participant Notif as NotificacionService

  C->>Ctrl: POST /api/deportes/reservas
  Ctrl->>Ctrl: FormRequest + Policy
  Ctrl->>Svc: reservarCliente(clienteId, sesionId)
  Svc->>DB: cargar sesión, plazas y perfil deportivo (transacción)
  Svc->>Svc: validar complemento, nivel, categoría/género y aforo
  Svc->>DB: insertar reserva + restricción única (cliente, sesión)
  Svc->>DB: actualizar ocupación
  Svc-->>Notif: evento ReservaCreada
  Notif-->>C: notificación in-app/correo/push según reglas
  Svc-->>Ctrl: ReservaDTO
  Ctrl-->>C: 201 ReservationResource
```

Reglas clave:

- La transacción y la restricción única impiden sobreventa y duplicados.
- La validación de nivel/categoría se realiza en servidor consultando el perfil y la configuración del deporte.
- Los cambios de disponibilidad se reflejan inmediatamente en consultas posteriores.

### 4.2 Cancelar una sesión deportiva y reubicar inscritos

1. El controlador autoriza a administración o al monitor asignado.
2. `SportBookingService` abre transacción y obtiene inscripciones activas.
3. Si hay inscritos, exige reubicar cada uno en sesiones futuras compatibles en deporte, nivel, categoría, capacidad y horario.
4. Se crean las reservas nuevas, se liberan las antiguas y se registran eventos de reubicación.
5. Se marca la sesión como cancelada, se eliminan bloqueos de pista y se envían notificaciones de reubicación.
6. Si la transacción falla, no se libera la pista ni se cancelan reservas parcialmente.

### 4.3 Registrar un entrenamiento como entrenador personal

- `TrainingService.registrarEntrenamiento(input)` valida:
  - Cliente activo y con complemento PT.
  - Entrenador autenticado igual al asignado.
  - Rutina asignada al día actual en el calendario del cliente.
  - Ejercicios y series con pesos/repeticiones válidos.
- Calcula volumen y duración, guarda el registro con `trainer_id`, devuelve `TrainingLogResource`.
- Emite evento para actualizar progreso/estadísticas y auditoría.
- El cliente PT no puede invocar el endpoint de registro persistente. Los clientes sin PT sí pueden guardar sus propios entrenamientos mediante `POST /me/training-logs`.

### 4.4 Torneos y bracket

- `TournamentService`:
  - Valida creación solo por administración y reglas de formato/plazas/nivel/plazo.
  - Inscripción con búsqueda de pareja compatible y control de duplicados.
  - Genera bracket de potencia de dos con descansos automáticos y emparejamiento opcional aleatorio.
  - Registra sets y calcula ganador; al modificar un ganador invalida/recáclula rondas dependientes.
  - Al completar la final marca estado finalizado y campeón.
- Las operaciones de modificación de resultados usan transacciones para no dejar el bracket inconsistente.

### 4.5 Pagos con Stripe

- `PaymentService` orquesta el ciclo de pago:
  1. Valida el servicio, el precio configurable y la disponibilidad.
  2. Crea el pago local en estado `pending` y reserva/bloquea el hueco o plaza 15 minutos.
  3. Crea la sesión de Stripe Checkout/PaymentIntent mediante `StripeGateway` en modo de pruebas.
  4. Devuelve la URL de pago; el cliente completa el pago con tarjeta de prueba.
  5. El webhook de Stripe valida la firma, registra el evento (`stripe_event_id` único) y actualiza de forma idempotente el pago y el servicio (reserva/bono/check-up).
  6. Si caduca o falla, se liberan las plazas y se marca el pago como fallido/caducado; el cliente puede reintentar.
  7. Si se cancela antes del inicio, se simula el reembolso completo; si se reubica una reserva pagada, se conserva el pago sin nuevo cobro.
- `StripeGateway` es un adaptador sustituible en pruebas; los tests usan Stripe Test Mode o un gateway simulado.
- Los precios de servicios se leen de configuración (check-up 12 € por defecto y tarifas del mockup como valores iniciales).

### 4.6 Notificaciones y comunicaciones

- Los casos de uso emiten **eventos de dominio** (`ReservaCancelada`, `ReubicacionCreada`, `IncidenciaCreada`, `SesionPTRespondida`, `CuentaCreada`, etc.).
- Los listeners deciden destinatarios según rol/perfil/regla y crean notificaciones in-app.
- Los canales externos (correo y push) se envían mediante **Jobs en cola** con reintentos y registro de fallos.
- Los comunicados de administración/recepción se persisten como envíos y generan notificaciones individuales por destinatario.
- Las notificaciones tienen estado de lectura/archivo y se eliminan o restauran según permisos.

## 5. Diseño de API y frontend

- **OpenAPI 3.1 spec-first**: schemas, errores, paginación, autenticación y ejemplos.
- **Convenciones**:
  - Rutas REST por recurso (`/api/clients`, `/api/classes`, `/api/sports/levels`, `/api/tournaments`...).
  - Respuestas con `data` y metadatos de paginación.
  - Errores Laravel normalizados (`message`, `errors`, `code`).
  - Fechas ISO 8601 y horas `HH:mm`; zona horaria del centro gestionada en backend.
- **Frontend**:
  - Capa cliente centralizada (`apiClient`) con manejo de 401/419/422/403.
  - Servicios por dominio y hooks asíncronos con estados de carga/error/refetch.
  - Tipos generados desde OpenAPI.
  - Sin datos de dominio en `localStorage`; solo preferencias visuales si se mantienen.
- **Formularios**: validación de UX en cliente y errores 422 del backend mapeados a campos.

## 6. GRASP

| Patrón | Aplicación en STADIO |
|---|---|
| **Information Expert** | Cada servicio de dominio concentra las reglas que usan sus datos: `SportBookingService` conoce aforo/nivel/categoría; `TournamentService`, el bracket; `BehaviorService`, la puntuación; `TrainingService`, las reglas de PT. |
| **Creator** | Factories de Laravel para datos de prueba y creación de entidades cuando hay configuración; los servicios crean agregados a través de métodos claros. |
| **Controller** | Controladores HTTP finos: validan, autorizan y delegan en servicios. |
| **Polymorphism** | Contratos de canal de notificación (`MailChannel`, `PushChannel`, `DatabaseChannel`), `PaymentGateway`, proveedor de correo/push, catálogo de ejercicios y estrategias de análisis. |
| **Protected Variations** | Los proveedores externos (SMTP/Resend, FCM/APNs, Stripe) quedan detrás de interfaces/adaptadores; las reglas de negocio no dependen del proveedor. |
| **Low Coupling / High Cohesion** | Servicios por dominio, eventos para efectos secundarios y controladores sin lógica de negocio. |
| **Pure Fabrication / Indirection** | Jobs, listeners, notificaciones, resources, policies y adaptadores aíslan infraestructura y comunicación. |

## 7. SOLID

| Principio | Aplicación |
|---|---|
| **S** — Single Responsibility | Un controlador por recurso, un servicio por dominio/caso de uso, un Job por tarea asíncrona. |
| **O** — Open/Closed | Añadir un canal de notificación o proveedor de correo/push no obliga a cambiar los servicios de dominio. |
| **L** — Liskov Substitution | Las implementaciones de canales/adaptadores respetan sus contratos y pueden sustituirse en pruebas. |
| **I** — Interface Segregation | Interfaces pequeñas y específicas: `NotificationChannel`, `ExerciseCatalog`, `AISectionStrategy`. |
| **D** — Dependency Inversion | Los servicios dependen de contratos para infraestructura externa; Laravel resuelve implementaciones en el contenedor. |

## 8. Patrones GoF aplicados

| Patrón | Dónde | Para qué |
|---|---|---|
| **Repository** | Consultas complejas de reservas, torneos, ocupación y analítica | Encapsular consultas reutilizadas sin crear repositorios innecesarios. |
| **Strategy** | Canales de notificación, pasarela de pago y estrategias de análisis/chatbot | Intercambiar implementaciones según canal, entorno (test/producción) o configuración. |
| **Adapter** | Adaptadores de correo (SMTP/Resend), push (FCM/APNs) y Stripe | Aislar SDK/API externos de los servicios de dominio. |
| **Command / Job** | `SendEmailNotification`, `SendPushNotification`, `RecalculateTournamentBracket`, `ExpirePendingPayment` | Ejecutar operaciones asíncronas o pesadas mediante colas. |
| **Observer** | Eventos y listeners de Laravel | Reaccionar a eventos como reserva cancelada, incidencia creada, sesión PT respondida, cuenta creada o pago confirmado/fallido. |
| **Chain of Responsibility** | Middleware de Laravel | Cadena autenticación → rol → perfil → permiso/CSRF. |
| **Factory** | Factories de Eloquent y de DTOs | Crear datos y objetos complejos de forma controlada. |
| **State** | Estados de torneo, reserva, incidencia y sesión PT | Validar transiciones permitidas y evitar estados inconsistentes. |

## 9. Transacciones, integridad y errores

- **Transacciones** en operaciones sensibles: reservas de clases/deportes, cancelación y reubicación, inscripción y resultados de torneos, asistencia y comportamiento, registro de entrenamiento PT, comunicados masivos.
- **Restricciones únicas** para evitar duplicados: cliente+sesión, cliente+periodo, inscripción+torneo, empleado+perfil, asistencia+sesión.
- **Bloqueos/transacciones** para evitar sobreventa de plazas y carreras en cancelaciones.
- **Errores**: 401 no autenticado, 403 sin permiso, 404 inexistente, 409 conflicto de estado/aforo/duplicado, 422 validación, 500 error interno.
- **Idempotencia** en operaciones de notificación/eventos, webhooks de Stripe y reintentos de colas; restricción única por `stripe_event_id` y liberación automática de reservas pendientes a los 15 minutos.
- **Auditoría** de acciones relevantes con usuario, rol/perfil, entidad, acción y timestamp.

## 10. Pruebas y calidad

- **Backend**: tests unitarios de servicios/reglas de dominio; tests de features/API con base de datos de pruebas; factories y seeders.
- **Contrato**: validación de OpenAPI en CI y pruebas de respuesta contra esquemas.
- **Frontend**: tests de componentes, lógica de filtros y estados; Vitest.
- **Integración**: pruebas de flujos críticos (reserva con nivel, cancelación con reubicación, registro PT, torneo, notificaciones, pagos Stripe test y webhooks).
- **Cobertura funcional**: trazabilidad requisitos → features → endpoints → pruebas.
