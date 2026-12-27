# Feature 001 — Autenticación, cuentas y permisos

## Descripción

Esta feature agrupa el acceso de los usuarios a STADIO, la gestión de sesiones y credenciales, el alta de cuentas por parte de administración o recepción, la verificación de correo, la autenticación en dos pasos y la autorización mediante roles, perfiles y permisos.

Los roles del sistema son:

- Cliente.
- Personal:
  - Entrenador personal.
  - Instructor de clases.
  - Instructor de fitness.
  - Monitor deportivo.
- Administración.
- Recepción.
- Mantenimiento.

Un empleado puede tener varios perfiles y cambiar entre ellos; las opciones disponibles se adaptan al perfil activo.

La autenticación web utiliza una cookie de sesión **HttpOnly** de Laravel Sanctum con protección CSRF y sin tokens en `localStorage`. La aplicación móvil nativa, que forma parte del alcance, consume la misma API mediante **Bearer tokens** de Sanctum con abilities mínimas, caducidad y revocación. OpenAPI documenta ambos esquemas (`cookieAuth` y `bearerAuth`).

---

## HU-01 — Iniciar sesión

**Prioridad:** Must
**Requisitos relacionados:** RF-01

### Historia de usuario

> Como usuario de STADIO,
> quiero iniciar sesión mediante mi correo electrónico y contraseña,
> para acceder de forma segura a mi cuenta y a las funcionalidades que me corresponden.

### Criterios de aceptación

- El usuario puede introducir su correo electrónico y contraseña.
- El sistema valida las credenciales.
- Si son correctas, se inicia la sesión y se muestra el espacio correspondiente.
- Si no son correctas, se informa del error sin revelar si el correo existe.
- Un usuario no autenticado no puede acceder a rutas protegidas.

---

## HU-02 — Cerrar sesión

**Prioridad:** Must
**Requisitos relacionados:** RF-02

### Historia de usuario

> Como usuario autenticado,
> quiero cerrar mi sesión,
> para impedir que otras personas accedan a mi cuenta desde el dispositivo.

### Criterios de aceptación

- El usuario puede cerrar sesión desde la interfaz.
- Al cerrar sesión se invalida la sesión activa.
- El usuario deja de poder acceder a funcionalidades protegidas.
- Para volver a entrar debe autenticarse de nuevo.

---

## HU-03 — Acceder al espacio correspondiente a mi rol y perfil

**Prioridad:** Must
**Requisitos relacionados:** RF-03

### Historia de usuario

> Como usuario de STADIO,
> quiero ser dirigido al espacio correspondiente a mi rol y, si soy personal, a mi perfil activo,
> para acceder directamente a las funcionalidades que me corresponden.

### Criterios de aceptación

- Tras iniciar sesión, el sistema identifica rol y, si procede, perfil.
- Cliente accede al portal de cliente.
- Personal accede al portal de entrenador con el perfil activo.
- Administración y recepción acceden al panel administrativo.
- Mantenimiento accede a su portal específico.
- El usuario no puede acceder a un espacio de otro rol.

---

## HU-04 — Recuperar la contraseña

**Prioridad:** Should
**Requisitos relacionados:** RF-04

### Historia de usuario

> Como usuario que ha olvidado su contraseña,
> quiero solicitar su recuperación mediante mi correo electrónico,
> para poder volver a acceder a mi cuenta.

### Criterios de aceptación

- El usuario puede indicar su correo para iniciar la recuperación.
- El sistema envía un enlace o proceso de restablecimiento al correo.
- El usuario puede establecer una nueva contraseña.
- Tras completar el proceso puede iniciar sesión con la nueva contraseña.
- Nunca se muestra ni se envía la contraseña actual.

---

## HU-05 — Cambiar mi contraseña

**Prioridad:** Should
**Requisitos relacionados:** RF-05

### Historia de usuario

> Como usuario autenticado,
> quiero cambiar mi contraseña desde mi perfil,
> para mantener segura mi cuenta.

### Criterios de aceptación

- El usuario puede acceder al cambio de contraseña desde su perfil.
- Se solicitan la contraseña actual y la nueva, con confirmación.
- La nueva contraseña cumple los requisitos mínimos de longitud y seguridad.
- Si los datos son correctos, la contraseña se actualiza y el usuario recibe confirmación.
- Si falla la validación, se muestra el error correspondiente.

---

## HU-06 — Editar mi perfil y mi correo

**Prioridad:** Should
**Requisitos relacionados:** RF-06

### Historia de usuario

> Como usuario autenticado,
> quiero editar mis datos personales, foto y correo electrónico,
> para mantener actualizada mi información.

### Criterios de aceptación

- El usuario puede editar su nombre, datos de contacto y preferencias según su perfil.
- Puede subir, cambiar o quitar su foto de perfil; sin foto se muestran sus iniciales.
- Puede cambiar su correo electrónico.
- Al cambiar el correo se marca como no verificado y se solicita re-verificación.
- Los cambios correctos se guardan y se reflejan en la interfaz.

---

## HU-07 — Expirar la sesión por inactividad

**Prioridad:** Should
**Requisitos relacionados:** RF-07

### Historia de usuario

> Como usuario autenticado,
> quiero que mi sesión expire tras un periodo de inactividad,
> para proteger mi cuenta si dejo de usar STADIO.

### Criterios de aceptación

- El sistema controla el periodo de inactividad.
- Superado el límite configurado, la sesión deja de ser válida.
- Se solicita autenticación de nuevo para continuar.
- La expiración no elimina datos ni cambios ya guardados.

---

## HU-08 — Autenticación en dos pasos para administración

**Prioridad:** Should
**Requisitos relacionados:** RF-08

### Historia de usuario

> Como administrador,
> quiero disponer de autenticación en dos pasos obligatoria,
> para proteger el acceso a la gestión del gimnasio.

### Criterios de aceptación

- El administrador debe completar el segundo factor en el inicio de sesión.
- El sistema solicita el código de verificación tras validar las credenciales.
- Sin segundo factor válido no se accede al panel administrativo.
- Se contempla la gestión del segundo factor desde seguridad.
- Se informa de errores sin permitir saltar la verificación.

---

## HU-09 — Verificar el correo electrónico del cliente

**Prioridad:** Should
**Requisitos relacionados:** RF-09

### Historia de usuario

> Como cliente,
> quiero verificar mi correo electrónico desde mi perfil,
> para que el centro confirme que mi dirección de contacto es válida.

### Criterios de aceptación

- El cliente puede solicitar la verificación de su correo.
- El sistema envía el mecanismo de verificación correspondiente.
- Al completarlo, el perfil muestra el correo como verificado.
- Si el correo no está verificado, se muestra un aviso en el perfil.
- Cambiar el correo marca de nuevo el estado como no verificado.

---

## HU-10 — Dar de alta cuentas y enviar el correo de acceso

**Prioridad:** Must
**Requisitos relacionados:** RF-10

### Historia de usuario

> Como administrador o recepcionista,
> quiero dar de alta clientes y empleados y enviarles su correo de acceso,
> para que puedan entrar en STADIO sin autorregistro.

### Criterios de aceptación

- Administración y recepción pueden crear clientes y empleados según permisos.
- No existe auto-registro público.
- Al crear una cuenta se envía un correo con un enlace de activación/restablecimiento para que el usuario establezca su contraseña.
- El correo no incluye contraseñas en claro; queda registrado/consultable y puede reenviarse.
- Un empleado creado recibe los roles y perfil indicados.
- Un usuario sin permisos no puede dar de alta cuentas.

---

## HU-11 — Gestionar roles y perfiles

**Prioridad:** Must
**Requisitos relacionados:** RF-11, RF-12

### Historia de usuario

> Como empleado con varios roles,
> quiero disponer de los perfiles que tengo asignados y poder cambiar entre ellos,
> para acceder a las herramientas de cada perfil.

### Criterios de aceptación

- Los roles globales son cliente, personal, administración, recepción y mantenimiento.
- El personal puede tener uno o varios perfiles: entrenador personal, instructor de clases, instructor de fitness y monitor deportivo.
- Si el empleado tiene varios perfiles, puede cambiar de perfil desde la cabecera.
- El menú y las rutas disponibles se actualizan al perfil activo.
- No se puede activar un perfil que el empleado no tenga asignado.

---

## HU-12 — Restringir rutas, menús y acciones

**Prioridad:** Must
**Requisitos relacionados:** RF-13

### Historia de usuario

> Como usuario de STADIO,
> quiero que el sistema limite rutas, menús y acciones según mis permisos,
> para acceder únicamente a lo que me corresponde.

### Criterios de aceptación

- Las rutas y el menú se filtran por rol, perfil y permisos efectivos.
- Un cliente no puede acceder a rutas de personal, administración o mantenimiento.
- Recepción no accede a configuración, promociones ni gestión completa de instalaciones.
- Mantenimiento solo accede a su portal específico.
- El acceso directo por URL a una ruta no permitida queda bloqueado.
- Las acciones no autorizadas no están disponibles o son rechazadas por el backend.

---

## HU-13 — Configurar la matriz de roles y permisos

**Prioridad:** Should
**Requisitos relacionados:** RF-14

### Historia de usuario

> Como administrador,
> quiero consultar y configurar los roles y permisos de acceso,
> para adaptar las capacidades del sistema al funcionamiento del gimnasio.

### Criterios de aceptación

- Administración puede consultar los roles y sus permisos.
- Puede activar o desactivar permisos permitidos por la configuración.
- Los cambios se aplican a los usuarios afectados.
- La configuración se guarda y registra en auditoría.
- Los permisos críticos de administración no pueden quedar sin control.

---

## Relación entre historias y requisitos

| Historia | Requisitos | Prioridad |
|---|---|---|
| HU-01 — Iniciar sesión | RF-01 | Must |
| HU-02 — Cerrar sesión | RF-02 | Must |
| HU-03 — Acceder al espacio por rol y perfil | RF-03 | Must |
| HU-04 — Recuperar contraseña | RF-04 | Should |
| HU-05 — Cambiar contraseña | RF-05 | Should |
| HU-06 — Editar perfil y correo | RF-06 | Should |
| HU-07 — Expirar sesión por inactividad | RF-07 | Should |
| HU-08 — Autenticación en dos pasos | RF-08 | Should |
| HU-09 — Verificar correo del cliente | RF-09 | Should |
| HU-10 — Alta de cuentas y correo de acceso | RF-10 | Must |
| HU-11 — Roles y perfiles | RF-11, RF-12 | Must |
| HU-12 — Restringir rutas, menús y acciones | RF-13 | Must |
| HU-13 — Configurar roles y permisos | RF-14 | Should |
