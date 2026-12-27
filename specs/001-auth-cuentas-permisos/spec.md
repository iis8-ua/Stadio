# Feature Specification: Autenticación, cuentas y permisos (STADIO)

**Feature Branch**: `001-auth-cuentas-permisos`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Genera la spec 001-auth-cuentas-permisos para STADIO usando docs/features/001-autenticacion-historias.md, RF-01..RF-14 y los endpoints Auth/me de docs/api/openapi.yaml. Implementa backend y web; no la app móvil completa (spec 020). Respeta la constitución y la autenticación híbrida Sanctum."

## Clarifications

### Session 2026-12-27

- Q: ¿Qué nivel de fidelidad debe tener el frontend web final respecto a `mockup/v4`? → A: El frontend web MUST reproducir fielmente `mockup/v4` (rutas, layouts, componentes, estilos, textos, estados e interacciones) conectado al backend real; los datos mock, almacenes locales de dominio y accesos demo del mockup se sustituyen o eliminan, sin rediseñar la interfaz.
- Q: ¿Debe la spec 001 implementar también los endpoints y pantallas de alta de clientes y empleados, o solo la lógica de cuenta de acceso y activación dejando las fichas completas para las specs 003 y 004? (FR-017 a FR-020) → A: La 001 implementa el servicio de cuentas, asignación de rol/perfiles, correo de acceso, reenvío, activación y su lógica testeable; los endpoints y pantallas de ficha completa de cliente/empleado quedan en las specs 003 y 004, que consumen ese servicio.
- Q: ¿Cómo debe completarse el desafío de segundo factor en el inicio de sesión, teniendo en cuenta que el contrato OpenAPI actual no define un endpoint de verificación 2FA? (FR-034) → A: Ampliar primero `docs/api/openapi.yaml` con un flujo en dos pasos: el login indica que se requiere 2FA y devuelve un desafío temporal, y una operación de verificación recibe el código; validar con Redocly antes de implementar.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Iniciar sesión y acceder al espacio correspondiente (Priority: P1)

Un usuario de STADIO introduce su correo electrónico y contraseña en la pantalla de inicio de sesión. Si las credenciales son válidas, se inicia una sesión segura y se le dirige a su portal según su rol y, en el caso del personal, según su perfil activo. Si las credenciales no son válidas, recibe un mensaje genérico que no revela si el correo existe. Un usuario sin sesión no puede acceder a rutas protegidas.

**Why this priority**: sin un acceso fiable y seguro no se puede utilizar ninguna otra funcionalidad de la aplicación. Es la base del control de acceso de todos los roles del sistema (RF-01 y RF-03).

**Independent Test**: Abrir la aplicación web sin sesión, intentar acceder a una ruta protegida y comprobar que redirige al inicio de sesión. Introducir credenciales válidas de cada rol y comprobar que se accede al espacio correcto; introducir credenciales incorrectas y comprobar que no se inicia sesión y que el mensaje no distingue entre correo inexistente y contraseña incorrecta.

**Acceptance Scenarios**:

1. **Given** un visitante sin sesión, **When** intenta abrir directamente una ruta protegida, **Then** se le impide el acceso y se le redirige al inicio de sesión sin mostrar datos de la aplicación.
2. **Given** un usuario con credenciales válidas de cliente, **When** inicia sesión, **Then** se crea una sesión segura y se le dirige al portal de cliente.
3. **Given** un empleado con credenciales válidas y perfil de personal asignado, **When** inicia sesión, **Then** se identifica su perfil activo y se le dirige al portal de personal correspondiente.
4. **Given** un usuario de administración o recepción con credenciales válidas, **When** inicia sesión y ha completado los factores requeridos, **Then** se le dirige al panel administrativo según sus permisos.
5. **Given** un usuario de mantenimiento con credenciales válidas, **When** inicia sesión, **Then** se le dirige a su portal específico y no puede acceder a los paneles de otros roles.
6. **Given** un correo inexistente o una contraseña incorrecta, **When** se intenta iniciar sesión, **Then** no se crea sesión y se muestra un mensaje genérico en español que no revela si el correo está registrado.
7. **Given** una cuenta desactivada, **When** intenta iniciar sesión con credenciales correctas, **Then** no puede acceder y se le informa mediante un mensaje adecuado sin comprometer datos de la cuenta.

---

### User Story 2 - Cerrar sesión y controlar la expiración por inactividad (Priority: P1)

Un usuario autenticado puede cerrar su sesión desde la interfaz. Al hacerlo, la sesión activa queda invalidada y deja de poder acceder a funcionalidades protegidas hasta volver a autenticarse. Si permanece inactivo durante el periodo configurado, la sesión deja de ser válida y se le solicita de nuevo la autenticación sin perder los cambios ya guardados.

**Why this priority**: cerrar sesión es obligatorio para impedir el acceso no autorizado desde un dispositivo compartido (RF-02); la expiración por inactividad protege la cuenta cuando se deja de usar la aplicación (RF-07).

**Independent Test**: Iniciar sesión, navegar a una ruta protegida, cerrar sesión y comprobar que la ruta protegida vuelve a exigir autenticación y que las peticiones posteriores son rechazadas. Repetir con una sesión dejada inactiva más allá del límite configurado y comprobar que se solicita autenticación de nuevo sin pérdida de datos guardados.

**Acceptance Scenarios**:

1. **Given** una sesión autenticada, **When** el usuario pulsa cerrar sesión, **Then** la sesión activa se invalida y se vuelve a la pantalla de inicio de sesión.
2. **Given** una sesión cerrada, **When** el usuario intenta acceder a una ruta protegida o realizar una petición autenticada, **Then** se rechaza el acceso como no autenticado.
3. **Given** una sesión autenticada sin actividad durante el periodo configurado, **When** intenta continuar usando la aplicación, **Then** la sesión se considera expirada y se solicita autenticación de nuevo.
4. **Given** una sesión expirada por inactividad, **When** el usuario vuelve a autenticarse, **Then** los datos y cambios que ya había guardado permanecen intactos.
5. **Given** una sesión con actividad reciente, **When** el usuario sigue utilizando la aplicación dentro del periodo configurado, **Then** la sesión continúa siendo válida.

---

### User Story 3 - Gestionar roles, perfiles y autorización por permisos (Priority: P1)

Un usuario de STADIO dispone de un rol global y, en el caso del personal, de uno o varios perfiles. El sistema muestra únicamente las rutas, menús y acciones que le corresponden y el backend rechaza cualquier acceso no autorizado aunque se intente por URL directa. El personal con varios perfiles puede cambiar de perfil activo desde la cabecera y las opciones disponibles se actualizan según el perfil elegido.

**Why this priority**: los roles, perfiles y permisos definen qué puede hacer cada persona en STADIO y protegen toda la operativa del gimnasio (RF-11, RF-12 y RF-13).

**Independent Test**: Iniciar sesión con cada rol y con un empleado provisto de varios perfiles; comprobar que el menú y las rutas visibles coinciden con su rol y perfil activo, que el cambio de perfil actualiza la navegación y que el acceso directo por URL o las acciones no permitidas son rechazadas por el backend.

**Acceptance Scenarios**:

1. **Given** un usuario autenticado con un único perfil, **When** accede a la aplicación, **Then** ve su perfil activo y solo las rutas y acciones permitidas para su rol y perfil.
2. **Given** un empleado con varios perfiles asignados, **When** cambia de perfil activo desde la cabecera, **Then** el perfil activo cambia, se actualizan el menú y las rutas disponibles y el sistema mantiene el acceso únicamente a lo permitido.
3. **Given** un empleado con varios perfiles, **When** intenta activar un perfil que no tiene asignado, **Then** el sistema lo rechaza y mantiene el perfil activo anterior.
4. **Given** un cliente autenticado, **When** intenta abrir directamente una ruta de personal, administración o mantenimiento, **Then** se le impide el acceso y se le redirige a su espacio permitido.
5. **Given** un usuario de recepción, **When** intenta acceder a configuración, promociones o gestión completa de instalaciones, **Then** el acceso le es denegado tanto en la interfaz como en el backend.
6. **Given** un usuario de mantenimiento, **When** navega fuera de su portal, **Then** no puede acceder a áreas de otros roles.
7. **Given** una acción no autorizada para el rol, perfil o permiso efectivo del usuario, **When** intenta ejecutarla directamente contra la API, **Then** el backend la rechaza con un error de permiso adecuado.

---

### User Story 4 - Dar de alta cuentas y activar el acceso mediante correo (Priority: P1)

No existe autorregistro público. El sistema dispone de la capacidad de cuenta de acceso para clientes y empleados: administración o recepción, según sus permisos, solicitan el alta a través del servicio de cuentas (que consumirán los flujos de cliente y empleado de las specs 003 y 004), asignan el rol y los perfiles que correspondan y generan un correo de acceso con un enlace de activación o establecimiento de contraseña. El correo no contiene contraseñas en claro, queda registrado y puede reenviarse. La persona invitada activa su cuenta desde el enlace, establece su contraseña y ya puede iniciar sesión.

**Why this priority**: el acceso a STADIO está controlado por el gimnasio y no existe alta pública; sin la capacidad de alta y activación no se pueden incorporar clientes ni empleados (RF-10).

**Independent Test**: Invocar el servicio de cuentas con un usuario de administración o recepción con permiso para crear una cuenta de cliente y una de empleado con perfiles, comprobar que se genera y registra el correo de acceso sin contraseña en claro, reenviar el correo, abrir el enlace de activación, establecer la contraseña e iniciar sesión con la cuenta activada. Comprobar que un usuario sin permiso no puede crear cuentas y que no existe pantalla pública de registro. Los endpoints y pantallas de ficha completa de cliente/empleado corresponden a las specs 003 y 004.

**Acceptance Scenarios**:

1. **Given** un usuario autenticado sin permiso para gestionar cuentas, **When** intenta solicitar el alta de una cuenta o reenviar un correo de acceso, **Then** el backend rechaza la acción.
2. **Given** administración o recepción con permiso, **When** el flujo de alta de cliente o empleado (specs 003/004) solicita crear la cuenta con sus roles y perfiles, **Then** se crea la cuenta de acceso, se genera el correo de acceso con enlace de activación/establecimiento de contraseña y el correo queda registrado y consultable para reenvío.
3. **Given** un correo de acceso generado, **When** se revisa su contenido, **Then** no incluye ninguna contraseña en claro y el enlace permite activar la cuenta una sola vez.
4. **Given** un enlace de activación válido, **When** la persona activa su cuenta y establece una contraseña que cumple la política, **Then** la cuenta queda activa y puede iniciar sesión con esa contraseña.
5. **Given** un enlace de activación caducado, ya utilizado o manipulado, **When** se intenta activar la cuenta, **Then** la activación se rechaza con un mensaje comprensible y no se modifica la contraseña.
6. **Given** una cuenta recién creada pendiente de activación, **When** intenta iniciar sesión antes de activarla, **Then** no se le permite el acceso.
7. **Given** un correo de acceso existente para una cuenta pendiente, **When** un usuario autorizado solicita reenviarlo, **Then** se registra y se envía un nuevo correo de acceso siguiendo las reglas de seguridad.

---

### User Story 5 - Recuperar la contraseña olvidada y cambiarla desde el perfil (Priority: P2)

Un usuario que ha olvidado su contraseña solicita la recuperación indicando su correo. El sistema responde de forma genérica y envía un enlace o proceso de restablecimiento al correo asociado. El usuario establece una nueva contraseña y puede iniciar sesión con ella. Un usuario autenticado puede cambiar su contraseña desde su perfil indicando la actual y la nueva con confirmación.

**Why this priority**: la recuperación y el cambio de contraseña permiten mantener el acceso y la seguridad de las cuentas sin intervención manual del gimnasio (RF-04 y RF-05).

**Independent Test**: Solicitar recuperación para un correo existente y para uno inexistente y comprobar que la respuesta no revela si existe; completar el restablecimiento con el enlace y verificar que la nueva contraseña permite iniciar sesión y la anterior no. Iniciar sesión, cambiar la contraseña desde el perfil y comprobar validaciones, confirmación y acceso posterior con la nueva contraseña.

**Acceptance Scenarios**:

1. **Given** un usuario que indica un correo registrado, **When** solicita la recuperación de contraseña, **Then** se envía un enlace o proceso de restablecimiento al correo y la respuesta no revela información sensible.
2. **Given** un correo no registrado, **When** solicita la recuperación, **Then** la respuesta es equivalente en apariencia a la de un correo existente y no se revela la existencia de la cuenta.
3. **Given** un enlace de restablecimiento válido y una nueva contraseña que cumple la política, **When** el usuario completa el proceso, **Then** la contraseña se actualiza y puede iniciar sesión con ella.
4. **Given** un enlace de restablecimiento caducado o ya utilizado, **When** se intenta reutilizar, **Then** el sistema lo rechaza.
5. **Given** un usuario autenticado en su perfil, **When** introduce la contraseña actual correcta y una nueva contraseña válida con confirmación, **Then** la contraseña se actualiza y recibe confirmación.
6. **Given** un usuario autenticado en su perfil, **When** la contraseña actual es incorrecta, la nueva no cumple la política o la confirmación no coincide, **Then** no se modifica la contraseña y se muestra el error correspondiente.
7. **Given** cualquier proceso de recuperación o cambio de contraseña, **When** se revisan mensajes y correos, **Then** nunca se muestra, envía ni registra la contraseña actual ni la nueva en claro.

---

### User Story 6 - Editar perfil, avatar, preferencias y verificar correo (Priority: P2)

Un usuario autenticado puede consultar y editar sus datos personales permitidos, gestionar su foto de perfil (subir, cambiar o quitar), configurar sus preferencias de visualización y comunicación y consultar el estado de verificación de su correo. El cliente puede solicitar la verificación de su correo y, si cambia su dirección, el correo vuelve a marcarse como no verificado y se solicita una nueva verificación.

**Why this priority**: mantener actualizados los datos de perfil, el avatar y las preferencias mejora la utilidad de la aplicación y la verificación del correo del cliente permite al centro confirmar la validez del contacto (RF-06 y RF-09).

**Independent Test**: Iniciar sesión, editar nombre, datos de contacto y preferencias, subir y quitar un avatar y cambiar el correo; comprobar que los cambios se guardan y se reflejan al recargar, que sin avatar se muestran iniciales, que el cambio de correo pasa a no verificado y que el cliente puede solicitar y completar la verificación desde su perfil.

**Acceptance Scenarios**:

1. **Given** un usuario autenticado, **When** consulta su perfil, **Then** ve sus datos personales, rol, perfiles, estado de verificación de correo y estado de 2FA según corresponda.
2. **Given** un usuario autenticado, **When** edita su nombre, datos de contacto o preferencias con valores válidos, **Then** los cambios se guardan y se reflejan en la interfaz.
3. **Given** un usuario con foto de perfil, **When** sube una imagen válida, la cambia o la quita, **Then** el avatar se actualiza o se muestran sus iniciales si no hay foto.
4. **Given** una imagen de avatar con formato o tamaño no permitido, **When** se intenta subir, **Then** se rechaza con un mensaje claro y no se modifica el avatar actual.
5. **Given** un cliente con correo no verificado, **When** solicita la verificación, **Then** se envía el mecanismo de verificación y su perfil muestra el estado pendiente hasta completar el proceso.
6. **Given** un cliente que completa la verificación con un token válido, **When** vuelve a su perfil, **Then** su correo aparece como verificado.
7. **Given** un usuario que cambia su correo electrónico, **When** guarda el cambio, **Then** el correo queda marcado como no verificado y se solicita una nueva verificación en la nueva dirección.
8. **Given** un cliente con correo no verificado, **When** solicita reenviar la verificación, **Then** el reenvío se registra y respeta los límites de seguridad.

---

### User Story 7 - Autenticación en dos pasos obligatoria para administración (Priority: P2)

Administración dispone de autenticación en dos pasos obligatoria. Tras validar correo y contraseña, el administrador debe completar un segundo factor válido antes de acceder al panel administrativo. Puede configurar, confirmar y, cuando la política lo permita, desactivar su segundo factor, así como disponer de códigos de recuperación de un solo uso. Sin un segundo factor válido no se accede al panel.

**Why this priority**: protege el acceso a la gestión completa del gimnasio frente a robo de credenciales (RF-08).

**Independent Test**: Con una cuenta de administración, iniciar sesión con credenciales correctas y comprobar que no se accede al panel hasta completar el código 2FA válido; configurar 2FA desde seguridad, confirmar el código, guardar los códigos de recuperación, comprobar que un código inválido no permite el acceso y que un código de recuperación válido se acepta una sola vez.

**Acceptance Scenarios**:

1. **Given** una cuenta de administración con 2FA activa, **When** introduce credenciales correctas sin segundo factor válido, **Then** no accede al panel administrativo y se le solicita el segundo factor.
2. **Given** una cuenta de administración con 2FA activa, **When** introduce un código de verificación válido o un código de recuperación válido, **Then** completa el acceso y se le dirige al panel administrativo.
3. **Given** una cuenta de administración, **When** introduce un código 2FA incorrecto o caducado, **Then** el acceso se rechaza sin permitir saltar la verificación.
4. **Given** un administrador autenticado en la sección de seguridad, **When** inicia la configuración de 2FA y confirma un código válido, **Then** el segundo factor queda activado y se muestran los códigos de recuperación.
5. **Given** un administrador con 2FA activa, **When** utiliza un código de recuperación, **Then** ese código deja de ser válido para usos posteriores.
6. **Given** una política de seguridad que exige 2FA para administración, **When** un administrador intenta desactivarlo, **Then** el sistema no lo permite; solo podrá desactivarse si la política vigente lo autoriza y con confirmación.
7. **Given** una cuenta de administración sin 2FA configurada cuando la política lo exige, **When** intenta acceder al panel administrativo, **Then** se le obliga a configurar el segundo factor antes de continuar.

---

### User Story 8 - Configurar la matriz de roles y permisos (Priority: P2)

Administración puede consultar los roles y sus permisos y modificar los permisos configurables de la matriz. Los cambios se guardan, afectan a los usuarios de los roles correspondientes y quedan registrados en auditoría. Los permisos críticos de administración no pueden quedar sin control.

**Why this priority**: permite adaptar las capacidades del sistema al funcionamiento del gimnasio sin comprometer el control administrativo (RF-14).

**Independent Test**: Acceder como administración a la gestión de roles y permisos, consultar la matriz, activar o desactivar un permiso configurable y comprobar que un usuario afectado ve actualizadas sus opciones; intentar dejar un permiso crítico de administración sin control y comprobar que el sistema lo impide y que el cambio queda registrado en auditoría.

**Acceptance Scenarios**:

1. **Given** un administrador autenticado con 2FA completada, **When** consulta roles y permisos, **Then** visualiza los roles del sistema y sus permisos efectivos.
2. **Given** un administrador autenticado, **When** activa o desactiva un permiso configurable y guarda, **Then** la configuración se persiste, se aplica a los usuarios afectados y queda registrada en auditoría.
3. **Given** un administrador autenticado, **When** intenta dejar un permiso crítico de administración sin control, **Then** el sistema rechaza el cambio y mantiene la protección.
4. **Given** un usuario sin rol de administración, **When** intenta consultar o modificar la matriz de roles y permisos, **Then** el backend rechaza la acción.
5. **Given** un cambio de permisos guardado, **When** un usuario afectado inicia sesión o recarga su sesión, **Then** sus rutas, menús y acciones reflejan los permisos actualizados.

---

### User Story 9 - Autenticar la app móvil/API mediante tokens Bearer (Priority: P3)

La app móvil nativa y los clientes de API pueden autenticarse contra la misma API mediante un token Bearer de acceso con abilities mínimas, caducidad y revocación. El backend emite y revoca estos tokens; la interfaz completa de la app móvil se completará en la spec 020.

**Why this priority**: la constitución y la arquitectura exigen un único backend con autenticación híbrida para web y móvil, aunque la UI móvil completa pertenezca a otra spec (RNF-34 y esquemas `cookieAuth`/`bearerAuth`).

**Independent Test**: Solicitar un token con credenciales válidas y nombre de dispositivo, usarlo para consultar el usuario autenticado y cerrar sesión revocándolo; comprobar que un token revocado o caducado es rechazado y que no tiene permisos superiores a su cuenta. Comprobar que la web no almacena ni utiliza estos tokens en el navegador.

**Acceptance Scenarios**:

1. **Given** credenciales válidas y un nombre de dispositivo, **When** se solicita un token a la API, **Then** se devuelve un token asociado al usuario y al dispositivo con abilities mínimas y caducidad.
2. **Given** un token Bearer válido, **When** se usa en una petición a un endpoint protegido permitido para el usuario, **Then** la petición se autoriza según su rol, perfil y permisos.
3. **Given** un token revocado, caducado o manipulado, **When** se usa en una petición protegida, **Then** el backend responde como no autenticado.
4. **Given** un usuario autenticado con token Bearer, **When** cierra sesión, **Then** el token actual se revoca y deja de ser válido.
5. **Given** la aplicación web, **When** un usuario inicia sesión, **Then** la sesión usa cookie y no se guardan tokens Bearer en `localStorage`.

---

### Edge Cases

- **Credenciales inválidas o correo inexistente**: misma respuesta genérica y tiempos razonablemente equivalentes; nunca se revela si el correo está registrado.
- **Cuenta desactivada o pendiente de activación**: no puede iniciar sesión ni usar tokens o sesiones existentes.
- **Sesión expirada durante el uso**: se solicita autenticación de nuevo sin perder cambios ya guardados; si había una petición en curso, se informa del error sin datos corruptos.
- **Petición sin sesión, token inválido o sin permisos**: respuesta clara de no autenticado o prohibido según corresponda.
- **CSRF caducado o petición de escritura sin token CSRF**: la operación se rechaza y el cliente web refresca la protección y reintenta una vez antes de mostrar error.
- **Empleado con varios perfiles**: puede cambiar entre los asignados; no puede activar perfiles ajenos; el acceso se recalcula con el perfil activo.
- **Cuenta con rol y perfil incompatibles o perfil retirado**: no se permite activar un perfil no asignado y se conserva un estado de acceso seguro.
- **Enlace de recuperación, verificación o activación caducado, reutilizado o manipulado**: se rechaza sin modificar la cuenta.
- **Solicitud repetida de correos de recuperación o activación**: límites de frecuencia y envío controlado; no se filtran datos de la cuenta.
- **Cambio de correo a una dirección ya registrada**: se rechaza con error de validación sin filtrar datos sensibles de terceros.
- **Avatar demasiado grande o con formato no permitido**: se rechaza manteniendo el avatar anterior.
- **2FA: código incorrecto, caducado o reutilizado; desafío temporal caducado o reutilizado; pérdida de códigos de recuperación**: sin bypass automático; el desafío caducado exige reiniciar el inicio de sesión y el procedimiento de emergencia queda controlado en servidor.
- **Administrador al que se intenta quitar 2FA o dejar sin permisos críticos**: el sistema lo impide cuando la política de seguridad lo exige.
- **Cambio de matriz de roles con usuarios activos**: los permisos efectivos se actualizan y los cambios quedan auditablemente registrados.
- **Peticiones concurrentes de activación, recuperación o cambio de perfil**: solo una operación válida surte efecto y las demás reciben conflicto o rechazo coherente.
- **Token Bearer con abilities insuficientes**: se rechaza la operación aunque el usuario tenga el rol; la web nunca usa tokens en `localStorage`.
- **Fallo de envío de correo**: el alta o la solicitud queda registrada para reintento/reenvío sin exponer errores internos ni bloquear la seguridad de la cuenta.
- **Cambio de tema o preferencias en varios dispositivos**: las preferencias del usuario se conservan en el perfil y no se mezclan con datos de dominio en el almacenamiento local del navegador.

## Requirements *(mandatory)*

### Restricciones obligatorias

Estas condiciones están fijadas por la constitución y el contrato del proyecto y no pueden sustituirse por alternativas:

- **Autenticación híbrida**: la SPA web usa cookie de sesión `HttpOnly`, `SameSite=Lax` y `Secure` en producción con protección CSRF y sin tokens en `localStorage`; la app móvil/API usa Bearer tokens de Laravel Sanctum con abilities mínimas, caducidad y revocación.
- **Contrato**: `docs/api/openapi.yaml` es la fuente de verdad; las operaciones deben respetar su esquema de seguridad (`cookieAuth` y `bearerAuth`), peticiones, respuestas y forma de error. Para el inicio de sesión con 2FA se ampliará primero `docs/api/openapi.yaml` con un flujo en dos pasos (respuesta de desafío temporal en login y operación de verificación del código) y se validará con Redocly antes de implementar; cualquier otra ampliación del contrato seguirá el mismo orden spec-first.
- **Seguridad y privacidad**: contraseñas con hash robusto, HTTPS en producción, protección CSRF en sesiones con cookie, limitación de intentos en login y recuperación, validación y saneado de entradas, secretos solo en backend y fuera del repositorio, minimización de datos y especial protección de datos de salud/medidas conforme al RGPD.
- **Arquitectura**: backend Laravel 13 / PHP 8.3 / MySQL 8, frontend React 19 + TypeScript + Vite + Tailwind + React Router, pruebas con PHPUnit/Pest y Vitest, Docker Compose y sin comentarios en el código.
- **Alcance**: backend y web de autenticación, cuentas, perfil y permisos; la app móvil completa (UI) es de la spec 020. No se implementan módulos funcionales de otras specs ni se modifica el contrato fuera de lo necesario y documentado.
- **Paridad con `mockup/v4`**: el frontend web final MUST ser la misma aplicación de `mockup/v4` (mismas rutas, layouts, componentes, estilos, textos, estados e interacciones), sustituyendo exclusivamente la fuente de datos y acciones simuladas por el backend real. Los datos de `mockup/v4/src/data`, los almacenes locales de dominio y los accesos demo MUST NOT utilizarse; solo se admite `localStorage` para preferencias visuales permitidas.
- **Idioma**: toda la interfaz y mensajes visibles en español de España; formatos de fecha/hora y moneda según convención española.

### Functional Requirements

#### Sesión, inicio y cierre

- **FR-001**: El sistema MUST permitir iniciar sesión en la web con correo electrónico y contraseña, crear una sesión segura y devolver el resumen del usuario autenticado con su rol, perfiles y perfil activo.
- **FR-002**: El inicio de sesión web MUST usar cookie de sesión `HttpOnly`, `SameSite=Lax` y `Secure` en producción, con protección CSRF; el navegador MUST NOT guardar tokens de acceso ni datos de dominio en `localStorage`.
- **FR-003**: Ante credenciales incorrectas o un correo inexistente, el sistema MUST responder con un mensaje genérico en español que no revele si el correo está registrado, y MUST aplicar limitación de intentos.
- **FR-004**: Tras un inicio de sesión válido, el sistema MUST dirigir al usuario a su espacio según su rol: cliente, personal, administración, recepción o mantenimiento; el personal accede con su perfil activo y nunca a un espacio de otro rol.
- **FR-005**: Las cuentas desactivadas o pendientes de activación MUST NOT poder iniciar sesión ni utilizar sesiones o tokens existentes.
- **FR-006**: Un usuario autenticado MUST poder cerrar sesión desde la interfaz; al hacerlo se invalida la sesión web activa o se revoca el token Bearer actual, y las peticiones posteriores a rutas protegidas MUST ser rechazadas como no autenticadas.
- **FR-007**: Las rutas y operaciones protegidas MUST requerir autenticación y responder con error coherente de no autenticado, prohibido o no encontrado según el caso, usando la estructura de error común del contrato en español.
- **FR-008**: La sesión web MUST expirar tras un periodo de inactividad configurable (30 minutos por defecto); superado el límite la sesión deja de ser válida y se solicita autenticación de nuevo sin eliminar cambios ya guardados.
- **FR-009**: El sistema MUST emitir y revocar tokens Bearer de Sanctum para la app móvil/API con abilities mínimas, caducidad y nombre de dispositivo; un token revocado, caducado o manipulado MUST ser rechazado.
- **FR-010**: El sistema MUST aplicar autenticación híbrida sobre la misma API: las peticiones con cookie de sesión web usan protección CSRF y las peticiones con Bearer token no dependen de cookie de sesión, sin mezclar credenciales ni elevar privilegios.

#### Contraseñas, recuperación y activación

- **FR-011**: Las contraseñas MUST almacenarse siempre con hash robusto, nunca en claro, y MUST NOT mostrarse, enviarse ni registrarse en logs, respuestas o correos.
- **FR-012**: Un usuario MUST poder solicitar la recuperación de contraseña indicando su correo; la respuesta MUST ser genérica exista o no la cuenta y, si existe, el sistema envía un enlace o proceso de restablecimiento con token de un solo uso y caducidad.
- **FR-013**: Un usuario MUST poder restablecer su contraseña mediante un token válido; la nueva contraseña debe cumplir la política de seguridad y confirmarse, el token no puede reutilizarse y tras completar el proceso el usuario puede iniciar sesión con la nueva contraseña.
- **FR-014**: Un usuario autenticado MUST poder cambiar su contraseña desde su perfil solicitando la contraseña actual, la nueva y su confirmación; si la actual es incorrecta o la nueva no cumple la política, no se modifica y se muestran errores de validación.
- **FR-015**: La política de contraseñas MUST exigir como mínimo 8 caracteres, mayúsculas y minúsculas y al menos un número por defecto, y MUST ser aplicable de forma configurable a los cambios, restablecimientos y activaciones de cuenta.
- **FR-016**: El sistema MUST limitar la frecuencia de intentos en inicio de sesión, recuperación, restablecimiento, verificación, activación, 2FA y emisión de tokens Bearer, y registrar los eventos sensibles de seguridad sin incluir secretos.

#### Cuentas y activación

- **FR-017**: MUST NOT existir autorregistro público; el sistema MUST disponer de la lógica de cuentas de acceso (creación, rol y perfiles iniciales, estado pendiente/activo) que solo administración o recepción con permiso pueden invocar, dejando los endpoints y pantallas de alta de las fichas completas de cliente/empleado para las specs 003 y 004.
- **FR-018**: El correo de acceso MUST NOT contener contraseñas en claro, MUST quedar registrado/consultable y MUST poder reenviarse por un usuario con permiso respetando límites de frecuencia.
- **FR-019**: La persona invitada MUST poder activar su cuenta mediante un token de activación válido de un solo uso y caducidad, estableciendo una contraseña conforme a la política; tokens caducados, reutilizados o inválidos MUST ser rechazados sin modificar la cuenta.
- **FR-020**: Los endpoints y pantallas de creación/gestión de las fichas completas de cliente y empleado (`/clients`, `/employees` y sus formularios) pertenecen a las specs 003 y 004; esta spec define el servicio de cuenta de acceso, rol/perfil inicial, correo de acceso, activación y reenvío, y esas specs lo consumen sin duplicar reglas.

#### Perfil, avatar, preferencias y verificación de correo

- **FR-021**: El usuario autenticado MUST poder consultar su perfil con sus datos personales, correo, rol, perfiles, perfil activo, estado de verificación de correo y estado de 2FA.
- **FR-022**: El usuario MUST poder editar los datos personales permitidos por el contrato —nombre, apellidos, correo, teléfono, sexo, fecha de nacimiento, dirección, ciudad, código postal, objetivo, peso, peso objetivo y frecuencia, además de competencias, certificaciones, idiomas y biografía cuando correspondan a su perfil— con validación y mensajes de error en español; `GET /me` devuelve además el avatar y la fecha de incorporación cuando existan.
- **FR-023**: Si el usuario cambia su correo electrónico, el sistema MUST marcarlo como no verificado y solicitar una nueva verificación en la nueva dirección; un correo ya registrado por otra cuenta MUST rechazarse con error de validación.
- **FR-024**: El usuario MUST poder subir, cambiar o quitar su avatar con validación de formato y tamaño; si no tiene avatar, la interfaz MUST mostrar sus iniciales. El almacenamiento del avatar será gestionado por el backend y su acceso debe respetar permisos.
- **FR-025**: El usuario MUST poder consultar y actualizar sus preferencias (tema, idioma, unidad de peso y canales de notificación) persistidas en su perfil; las preferencias visuales permitidas pueden mantenerse en el navegador sin almacenar datos de dominio.
- **FR-026**: El cliente MUST poder consultar el estado de verificación de su correo, solicitar la verificación y reenviarla; un aviso visible debe indicar cuando el correo está pendiente de verificación.
- **FR-027**: La verificación de correo MUST usar un token válido de un solo uso y caducidad; al completarse el correo queda marcado como verificado, y los tokens caducados o inválidos se rechazan sin modificar el estado.

#### Roles, perfiles, permisos y seguridad

- **FR-028**: El sistema MUST soportar los roles globales cliente, personal, administración, recepción y mantenimiento; el personal MUST disponer de uno o varios perfiles entre entrenador personal, instructor de clases, instructor de fitness y monitor deportivo.
- **FR-029**: Un empleado con varios perfiles MUST poder cambiar su perfil activo; solo puede activar perfiles asignados a su cuenta, el cambio actualiza el perfil activo, las rutas, los menús y los permisos efectivos, y se rechaza cualquier perfil no asignado.
- **FR-030**: La autorización MUST aplicarse en el backend según rol, perfil activo y permisos efectivos; la ocultación de rutas y menús en la web es solo apoyo de navegación y nunca sustituye la validación del backend.
- **FR-031**: Cliente, personal, administración, recepción y mantenimiento MUST acceder únicamente a los portales, rutas y acciones permitidos; recepción no accede a configuración, promociones ni gestión completa de instalaciones, mantenimiento solo a su portal y el cliente solo a su propio ámbito.
- **FR-032**: Administración MUST poder consultar la matriz de roles y permisos y activar o desactivar permisos configurables; los cambios se guardan, se aplican a los usuarios afectados y quedan registrados en auditoría.
- **FR-033**: Los permisos críticos de administración MUST NOT poder quedar sin control; cualquier intento de dejar la administración sin permisos esenciales MUST ser rechazado.
- **FR-034**: La autenticación en dos pasos MUST ser obligatoria para administración; tras validar correo y contraseña, el sistema MUST devolver un desafío temporal de 2FA y exigir, mediante la operación de verificación definida en el contrato, un segundo factor válido (código temporal o código de recuperación de un solo uso) antes de crear la sesión o el token completo; sin verificación válida no se accede al panel administrativo y no se permite saltar el paso.
- **FR-035**: Administración MUST poder iniciar la configuración de 2FA obteniendo secreto y códigos de recuperación, confirmarla con un código válido y desactivarla solo cuando la política de seguridad vigente lo permita; los códigos de recuperación son de un solo uso y su regeneración invalida los anteriores.
- **FR-036**: El sistema MUST registrar en auditoría los eventos sensibles de seguridad: altas de cuenta, envíos/reenvíos de correo de acceso, inicios y cierres de sesión relevantes, cambios de contraseña, recuperaciones, verificaciones de correo, configuración/desactivación de 2FA, cambios de perfil activo y cambios de roles/permisos, con usuario, acción, entidad y fecha, sin secretos.
- **FR-037**: Los datos y preferencias de usuario MUST gestionarse con minimización y control de acceso; los datos de salud o medidas corporales expuestos en el perfil MUST recibir protección especial conforme al RGPD y no se recogerán datos innecesarios.

#### Interfaz web

- **FR-038**: La aplicación web MUST ofrecer pantallas en español para inicio de sesión, recuperación y restablecimiento de contraseña, activación de cuenta, verificación de correo, perfil (datos, avatar, preferencias y cambio de contraseña), seguridad 2FA para administración, cambio de perfil del personal y gestión de roles y permisos para administración.
- **FR-039**: La interfaz web MUST mostrar estados de carga, vacío, error y éxito, feedback inmediato en acciones, mensajes de validación por campo y avisos de sesión expirada o acceso denegado; debe ser responsive de 390 a 1440 px, accesible por teclado, con foco visible y contraste adecuado.
- **FR-040**: La navegación web MUST filtrar rutas, menús y acciones por rol, perfil activo y permisos efectivos, bloquear el acceso directo por URL a rutas no permitidas y reproducir la estructura, etiquetas y comportamiento de navegación de `mockup/v4` para las pantallas disponibles, sin enlazar a módulos aún no implementados fuera de su spec.
- **FR-041**: El frontend web MUST consumir la API mediante la capa cliente centralizada y tipos derivados del contrato OpenAPI; ante 401 redirigirá al inicio de sesión, ante 419 refrescará CSRF y reintentará una vez, ante 422 mostrará errores por campo y ante 403 mostrará acceso denegado.
- **FR-042**: La interfaz web MUST NOT almacenar tokens en `localStorage` ni presentar datos de dominio locales; solo podrá conservar preferencias visuales permitidas cuando corresponda y el estado de sesión se obtendrá siempre de la API.
- **FR-043**: La app móvil completa (pantallas y navegación por rol) MUST quedar fuera de esta spec; el backend MUST dejar disponible el acceso Bearer descrito en FR-009/FR-010 para que la spec 020 lo consuma.
- **FR-044**: El frontend web de esta spec MUST portar y reutilizar los componentes, layouts, páginas, estilos, textos, estados e interacciones de `mockup/v4` para autenticación, perfil, seguridad 2FA y matriz de roles/permisos, sin rediseñarlos ni sustituirlos por primitivas genéricas. Toda pantalla MUST obtener y enviar datos reales mediante la API; los datos mock de `mockup/v4/src/data`, los stores locales de dominio y los accesos rápidos demo MUST eliminarse. Si el mockup necesita un dato o endpoint inexistente, se actualizará primero `docs/api/openapi.yaml` y se validará antes de implementar.

### Key Entities *(include if feature involves data)*

- **Cuenta de usuario**: identidad de acceso asociada a un correo electrónico único; almacena nombre, hash de contraseña, estado de verificación de correo, estado de la cuenta, rol global, perfiles asignados, perfil activo, preferencias y factores de seguridad.
- **Rol**: rol global del usuario (cliente, personal, administración, recepción o mantenimiento) con su conjunto de permisos efectivos.
- **Perfil de personal**: perfil docente asignado a un empleado (entrenador personal, instructor de clases, instructor de fitness o monitor deportivo); un empleado puede tener varios y uno activo.
- **Permiso y matriz de permisos**: capacidades asociadas a roles/perfiles; la matriz es consultable y configurable por administración, con permisos críticos protegidos y trazabilidad de cambios.
- **Sesión web**: sesión autenticada asociada a la cookie HttpOnly, con actividad y expiración por inactividad.
- **Token de acceso API**: credencial Bearer de Sanctum asociada a usuario y dispositivo, con abilities mínimas, caducidad y revocación.
- **Token de un solo uso**: enlaces o códigos temporales para activación de cuenta, restablecimiento de contraseña y verificación de correo, con caducidad y consumo único.
- **Factor 2FA y códigos de recuperación**: secreto TOTP y códigos de recuperación de un solo uso asociados a la cuenta de administración.
- **Preferencias de usuario**: tema, idioma, unidad de peso y preferencias de notificación (correo, push, in-app) vinculadas a la cuenta.
- **Avatar**: imagen de perfil almacenada por el backend y asociada a la cuenta, sustituible o eliminable.
- **Registro de auditoría de seguridad**: traza de eventos sensibles con usuario, acción, entidad y fecha, sin secretos.
- **Correo de acceso**: comunicación generada y registrada para invitar a una cuenta nueva o reenviar el acceso, sin contraseñas en claro.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un usuario con credenciales válidas completa el inicio de sesión web y llega a su espacio correspondiente en 10 segundos o menos en condiciones normales, sin pasos adicionales no previstos.
- **SC-002**: El 100% de los intentos con credenciales incorrectas o correo inexistente muestra el mismo mensaje genérico y no permite distinguir si el correo está registrado.
- **SC-003**: El 100% de los usuarios de cada rol y perfil es dirigido a su espacio correcto tras iniciar sesión, y el 100% de los accesos directos a rutas de otro rol o perfil son bloqueados.
- **SC-004**: Tras cerrar sesión, el 100% de los intentos de acceder de nuevo a rutas o peticiones protegidas con la sesión anterior es rechazado.
- **SC-005**: Una sesión inactiva durante el periodo configurado deja de ser válida y exige autenticación de nuevo; los datos ya guardados permanecen intactos en el 100% de los casos comprobados.
- **SC-006**: El 100% de los procesos de recuperación completados con un enlace válido permiten iniciar sesión con la nueva contraseña y rechazan la anterior; los enlaces caducados o reutilizados son rechazados.
- **SC-007**: Un usuario autenticado puede cambiar su contraseña, editar su perfil, gestionar su avatar y actualizar sus preferencias; los cambios persisten al recargar en el 100% de los casos válidos y las entradas inválidas muestran errores claros.
- **SC-008**: El cliente puede consultar y completar la verificación de su correo, y un cambio de correo pasa a estado no verificado en el 100% de los casos, solicitando nueva verificación.
- **SC-009**: Con 2FA obligatoria en administración, el 100% de los intentos de acceder al panel administrativo sin un segundo factor válido es rechazado; los códigos de recuperación válidos funcionan una sola vez.
- **SC-010**: El 100% de los cambios de perfil activo permitidos actualizan el menú y las rutas del empleado; el 100% de los intentos de activar un perfil no asignado es rechazado.
- **SC-011**: El 100% de los cambios en la matriz de roles y permisos aplicados por administración se reflejan para los usuarios afectados y quedan registrados en auditoría; los intentos de dejar permisos críticos de administración sin control son rechazados.
- **SC-012**: No existe ninguna pantalla ni flujo público de autorregistro en la aplicación web; una persona invitada puede activar su cuenta desde un enlace válido de un solo uso estableciendo su contraseña y acceder después, y los enlaces caducados o reutilizados muestran un rechazo comprensible.
- **SC-013**: Los formularios de autenticación, perfil y permisos muestran errores de validación comprensibles en español, conservan los datos introducidos cuando corresponde y nunca dejan contraseñas visibles ni mensajes técnicos internos.
- **SC-014**: Tras cualquier acción de escritura visible (guardar perfil o preferencias, cambiar contraseña, subir o quitar avatar, cambiar permisos), la persona recibe confirmación inmediata o un error claro y el cambio se refleja al recargar la pantalla.
- **SC-015**: El 100% de las pantallas web entregadas en esta spec coincide con la estructura, estilos, textos, estados e interacciones de `mockup/v4` y funciona con datos reales del backend; ninguna pantalla depende de datos mock, almacenes locales de dominio ni accesos demo.

La verificación técnica del backend (emisión/revocación de tokens Bearer, auditoría, correo registrado y batería automatizada de pruebas) se documenta en `plan.md`, `contracts/` y `quickstart.md` como puerta de calidad y CI, no como criterio de éxito visible para una persona no técnica.

## Assumptions

- La feature se limita a **backend + web** de autenticación, cuentas, perfil y permisos; la app móvil completa (pantallas, navegación por rol, push y EAS) pertenece a la spec 020, aunque el backend incluye la emisión/revocación de tokens Bearer para esa app.
- El contrato de referencia es `docs/api/openapi.yaml`: operaciones `Auth` y `/me` (`/sanctum/csrf-cookie`, `/auth/login`, `/auth/token`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/activate-account`, `/me`, `/me/password`, `/me/avatar`, `/me/preferences`, `/me/active-profile`, `/me/2fa/setup`, `/me/2fa/confirm`, `/me/2fa`), además de `/settings/roles`. Los endpoints de administración de sesiones (`/security/sessions*`) y configuración de seguridad (`/settings/security`) pertenecen a la spec 018 y no se implementan aquí, salvo el valor por defecto del tiempo de inactividad necesario para FR-008.
- El inicio de sesión con 2FA se resolverá con un flujo en dos pasos que se documentará primero en `docs/api/openapi.yaml` y se validará con Redocly: el login devuelve un desafío temporal cuando se requiere 2FA y una operación de verificación recibe el código para completar la sesión o el token; el desafío tendrá caducidad y consumo único.
- El plazo de inactividad por defecto es de 30 minutos y la política de contraseñas por defecto exige mínimo 8 caracteres, mayúsculas y minúsculas y al menos un número, tomando como referencia los valores del mockup; ambos podrán configurarse desde la configuración de seguridad de la spec 018 cuando esté disponible.
- El alta de cuentas de cliente/empleado se integra con las fichas de cliente (spec 003) y empleado (spec 004) mediante el servicio de cuentas de esta spec; los endpoints `/clients` y `/employees` y sus pantallas de alta y gestión pertenecen a las specs 003 y 004, sin duplicar reglas ni implementar aquí sus CRUD completos.
- La matriz inicial de roles y permisos se siembra de forma coherente con los roles/perfiles y las restricciones funcionales documentadas; los permisos críticos de administración están protegidos frente a desactivación accidental.
- El envío de correo en desarrollo puede usar registro local/Mailpit o configuración SMTP de pruebas sin credenciales reales en el repositorio; el correo de acceso queda registrado/consultable para su verificación y reenvío.
- Las imágenes de avatar se almacenan mediante el almacenamiento gestionado por Laravel; en desarrollo se permite almacenamiento local sin servicios externos obligatorios. Se admiten JPG, PNG o WebP hasta 2 MB y la validación se realiza en backend.
- Los tokens Bearer tienen caducidad configurable, con 30 días por defecto, y abilities mínimas según el rol; los tokens de activación, verificación y recuperación tienen caducidad configurable y consumo único (por defecto 24 horas para activación/verificación y 60 minutos para recuperación).
- El frontend web de esta spec se construye portando exactamente las pantallas, componentes, layouts, estilos, textos y flujos de `mockup/v4` correspondientes a autenticación, perfil, seguridad 2FA y roles/permisos, y los conecta al backend real; no se rediseña la interfaz ni se reutilizan datos mock o almacenes locales de dominio. Las pantallas base de la fundación (spec 000) se sustituyen o amplían con los componentes reales del mockup cuando lo requiera esta spec. Las pantallas de módulos de otras specs se incorporarán en sus specs correspondientes manteniendo la misma paridad; mientras tanto, las rutas de portales por rol no enlazarán a funcionalidades aún no implementadas.
- Los accesos rápidos, usuarios de prueba y atajos demo de `mockup/v4` se eliminan de la implementación manteniendo el diseño de las pantallas; el acceso se realiza siempre con cuentas reales del backend.
- El frontend web se mantiene en español de España y respeta los criterios de accesibilidad, responsive 390–1440 px, modo claro/oscuro y estados de carga/vacío/error/éxito de `mockup/v4`.
- La documentación y los commits del proyecto siguen el flujo de trabajo y las convenciones de la constitución vigente, incluida la parada por tarea con revisión y commit por parte del usuario y la ausencia de comentarios en el código.
