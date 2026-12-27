# Contrato de API y generación de tipos

## Fuente de verdad

- **Archivo**: `docs/api/openapi.yaml` (OpenAPI 3.1.0, versión 4.0.0).
- **Alcance de la spec 000**: el contrato **no se modifica**. Esta spec solo lo valida y genera tipos TypeScript a partir de él.
- **Esquemas de seguridad preservados**: `cookieAuth` (cookie de sesión Sanctum para la SPA) y `bearerAuth` (Bearer token de Sanctum para móvil/API). No se implementan operaciones de autenticación en la fundación.

## Validación

- **Herramienta**: Redocly CLI con el conjunto de reglas recomendado para OpenAPI 3.1.
- **Script**: `npm --prefix frontend run api:lint` valida `docs/api/openapi.yaml` con Redocly CLI desde la raíz del repositorio.
- **Comportamiento**: código de salida `0` si el contrato es válido; distinto de `0` y mensaje claro si hay errores o el archivo no existe.
- **Integración continua**: job `contract` del workflow `.github/workflows/ci.yml`.

## Generación de tipos TypeScript

- **Herramienta**: `openapi-typescript`.
- **Entrada**: `docs/api/openapi.yaml`.
- **Salida versionada**: `frontend/src/api/schema.d.ts` (tipos de `paths`, `components` y operaciones, sin edición manual).
- **Generación**: `npm --prefix frontend run api:types` regenera el archivo desde el contrato.
- **Comprobación de deriva**: `npm --prefix frontend run api:check` genera los tipos en un archivo temporal y compara con el archivo versionado; si difieren, falla con código distinto de `0` y no deja archivos parciales.

## Rutas y respuestas base

| Interfaz | Ruta | Contrato | Comportamiento esperado en la fundación |
|---|---|---|---|
| Salud operativa | `GET /up` | Fuera de `/api` y fuera de OpenAPI | Respuesta correcta de salud del framework (200 cuando la aplicación está operativa); no es un endpoint de negocio. |
| Cookie CSRF SPA | `GET /sanctum/csrf-cookie` | Definido en OpenAPI (servido en la raíz, fuera de `/api`) | Inicializa la cookie CSRF y responde conforme a la base de Sanctum (204). |
| API funcional | `/api/*` | Definido en OpenAPI | Sin operaciones implementadas en esta spec; no se añaden endpoints de negocio. |

## Formato de error del cliente

El cliente API del frontend normaliza los errores al esquema `Error` del contrato:

- `message`: mensaje legible obligatorio.
- `code`: código de error opcional.
- `errors`: errores de validación opcionales (`campo → lista de mensajes`).

Comportamiento por estado:

- **401**: notificación/evento de sesión no autenticada; no se guardan tokens.
- **403**: error normalizado de permiso denegado.
- **419**: se refresca la cookie CSRF (`GET /sanctum/csrf-cookie`), se reintenta una única vez la petición original y, si persiste, se devuelve error normalizado.
- **422**: errores de validación normalizados por campo para futuras pantallas.
- **Otros**: error normalizado con mensaje genérico en español.

## Verificación de cumplimiento

1. `npm --prefix frontend run api:lint` termina con éxito.
2. `npm --prefix frontend run api:check` termina con éxito sobre el archivo versionado.
3. Modificar deliberadamente una definición del contrato y ejecutar `npm --prefix frontend run api:types` actualiza `schema.d.ts` sin edición manual; revertir el cambio de prueba.
4. Invalidar el YAML o dejar los tipos desactualizados hace fallar la validación/deriva.
