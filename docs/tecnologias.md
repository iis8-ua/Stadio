# Tecnologías del proyecto

## Frontend

- **React 19** con **TypeScript**: SPA con componentes reutilizables y tipado estricto.
- **Vite**: bundler y servidor de desarrollo.
- **Tailwind CSS**: estilos, diseño responsive y modo claro/oscuro.
- **React Router**: navegación y rutas protegidas por rol y perfil.
- **Recharts**: gráficas de progreso, analítica, ocupación y filtros de clases.
- **Lucide Icons**: iconografía.
- **Inter**: tipografía principal.
- **Capa API tipada**: cliente HTTP centralizado (`fetch` o `openapi-fetch`) y tipos generados desde OpenAPI con `openapi-typescript`.
- **Gestión de estado asíncrono**: hooks propios o TanStack Query para carga, error, caché y mutaciones.
- **App móvil nativa**: iOS y Android con **React Native + Expo + TypeScript**, experiencia completa por rol, cliente de la misma API OpenAPI, almacenamiento seguro de Bearer tokens, pagos y recepción de notificaciones push.
- **Calidad**: TypeScript estricto, `oxlint`/ESLint y **Vitest** para pruebas unitarias y de lógica.
- **Persistencia local**: solo preferencias visuales permitidas (tema/idioma); los datos de negocio se obtienen y guardan siempre mediante la API.

## Backend

- **Laravel 13 (PHP 8.3)** como API REST: validación, autorización, recursos, notificaciones, colas, eventos y scheduler.
- **Laravel Sanctum** con enfoque híbrido:
  - **SPA web**: cookie de sesión `HttpOnly` + protección CSRF (`/sanctum/csrf-cookie` y `X-XSRF-TOKEN`).
  - **App móvil**: Bearer tokens de Sanctum con abilities mínimas, caducidad y revocación.
- **Laravel Fortify / TOTP**: 2FA para administración.
- **Verificación de email** con el sistema de Laravel.
- **API Resources, Form Requests, Policies/Gates**: contratos de respuesta, validación y autorización.
- **MySQL 8.0**: base de datos relacional principal.
- **Laravel Storage**: avatares y recursos subidos; disco local en desarrollo y opción cloud en producción.
- **Colas y scheduler**: `database` o Redis para trabajos asíncronos, recordatorios y envíos de notificaciones.
- **Stripe**: **Stripe PHP SDK** en modo de pruebas, Checkout/PaymentIntent, webhooks firmados e idempotentes, Stripe CLI para pruebas locales.
- **Docker + Docker Compose**: PHP-FPM, Nginx, MySQL, worker de colas y scheduler.

## Contrato de API: OpenAPI

- **OpenAPI 3.1** como fuente de verdad del contrato REST.
- **Enfoque spec-first**: primero se define y valida el contrato; después se implementan backend y frontend.
- **Seguridad documentada**:
  - `cookieAuth` para la SPA.
  - `bearerAuth` para la app móvil.
- **Validación y documentación**:
  - **Redocly CLI o Spectral** para lint y validación del YAML.
  - **Swagger UI / ReDoc** para consulta interactiva.
  - **openapi-typescript** para generar tipos del frontend.
  - Pruebas de contrato en CI.
- **Convenciones**: errores comunes, paginación, filtros, fechas ISO 8601 y ejemplos.

## Integraciones externas

- **Correo electrónico**: proveedor transaccional tipo **Resend**, **SMTP propio** u alternativa equivalente (Mailgun, Postmark, SES). En desarrollo se usa **Mailpit**.
- **Notificaciones push**: **Firebase Cloud Messaging (FCM)** y **APNs** para la app móvil nativa; opción Web Push con VAPID si se habilita en navegador.
- **Biblioteca de ejercicios**: catálogo local incluido en la aplicación; no depende de una API externa en ejecución.
- **Enlaces externos del club**: promociones y páginas informativas pueden abrir URLs externas.
- **App móvil nativa**: consume la misma API REST/OpenAPI y los servicios de correo/push; forma parte del alcance.
- **Stripe (modo de pruebas)**: pagos de bonos, reservas de pista y check-up con Checkout/PaymentIntent, webhook `POST /webhooks/stripe` y reembolsos simulados. No se almacenan datos de tarjeta.


## Notificaciones

- **Motor**: sistema de **notificaciones de Laravel** con canales `database` (en-app), `mail` y push.
- **Asíncronas**: notificaciones y envíos implementan `ShouldQueue` para no bloquear peticiones.
- **Programación**: el **scheduler** de Laravel lanza recordatorios, avisos de sesiones, resúmenes y tareas periódicas.
- **En app**: las notificaciones se guardan en base de datos y alimentan campana y bandejas por rol, con estados de lectura/archivo.
- **Correo**: restablecimiento de contraseña, verificación, correo de acceso a cuentas y avisos según reglas.
- **Push**: tokens de dispositivo asociados al usuario, renovación y revocación; envío por FCM/APNs.
- **Reglas y canales configurables**: administración configura reglas, antelación y canales; los secretos viven cifrados en backend.
- **Comunicados**: envíos segmentados por rol/perfil con registro histórico.

## Seguridad y cumplimiento

- HTTPS obligatorio en producción y cabeceras de seguridad (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`).
- Hash de contraseñas, rate limiting en login/recuperación y CSRF en sesiones con cookie.
- Roles, multiperfil y permisos efectivos validados en backend.
- RGPD: minimización, control de acceso, especial protección de datos de salud y auditoría de acciones.
- Secretos de integración (correo, push, Stripe) solo en backend/variables de entorno.
- Webhooks Stripe con verificación de firma, idempotencia y registro de eventos.

## Entorno y calidad

- **Git + GitHub Actions**: control de versiones e integración continua (lint, tests, build y validación OpenAPI).
- **Script `run/dev.sh` o equivalente**: arranque de backend con Docker y frontend con Vite.
- **Variables de entorno**: `.env` para API, BD, correo, push, Stripe y configuración de Sanctum/CORS.
- **Documentación**: `docs` como documentación consolidada y `docs/api/openapi.yaml` como contrato.
