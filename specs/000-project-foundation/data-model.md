# Data Model: Fundación técnica de STADIO (000)

## Alcance

La spec 000 no define entidades de dominio ni datos de negocio. El esquema inicial se limita a las tablas técnicas mínimas del framework necesarias para usuarios base, tokens de Sanctum, sesiones, cola, caché y trabajos fallidos. No existen tablas de clientes, empleados, clases, reservas, pagos, instalaciones ni notificaciones.

## Tablas técnicas

### `users` (base del framework)

- **Propósito**: soporte mínimo del modelo `User` de Laravel para futuras specs de autenticación.
- **Campos**: `id` (clave primaria), `name`, `email` (único), `email_verified_at` (nullable), `password` (hash), `remember_token` (nullable), `created_at`, `updated_at`.
- **Relaciones**: ninguna de dominio en esta spec; `personal_access_tokens.tokenable` puede referenciar usuarios.
- **Validaciones**: `email` único; contraseña siempre hasheada por el cast del modelo; sin campos de rol ni permisos en esta spec.
- **Datos iniciales**: ninguno. El seeder base no crea usuarios.

### `personal_access_tokens` (Sanctum)

- **Propósito**: tokens Bearer de Sanctum para la app móvil futura.
- **Campos**: `id`, `tokenable_type`, `tokenable_id` (relación polimórfica), `name`, `token` (único, hash), `abilities` (JSON), `last_used_at` (nullable), `expires_at` (nullable), `created_at`, `updated_at`.
- **Validaciones**: `token` único; abilities mínimas se definirán en la spec 001; no se emiten tokens en la fundación.

### `sessions`

- **Propósito**: sesiones de la SPA con cookie `HttpOnly` cuando el driver de sesión sea `database`.
- **Campos**: `id` (string, clave primaria), `user_id` (nullable, indexado), `ip_address` (nullable), `user_agent` (nullable, texto), `payload` (texto), `last_activity` (entero indexado).
- **Relaciones**: `user_id` opcional hacia `users`; en la fundación no hay sesiones autenticadas ni datos sembrados.

### `cache` y `cache_locks`

- **Propósito**: caché y bloqueos con driver `database` (sin Redis).
- **Campos**: `cache`: `key` (único), `value` (medio texto), `expiration` (entero); `cache_locks`: `key` (único), `owner`, `expiration`.
- **Datos iniciales**: ninguno.

### `jobs` y `failed_jobs`

- **Propósito**: cola de trabajos asíncrona con driver `database` para el worker y registro de fallos.
- **Campos `jobs`**: `id`, `queue` (indexado), `payload`, `attempts`, `reserved_at` (nullable), `available_at`, `created_at`.
- **Campos `failed_jobs`**: `id`, `uuid` (único), `connection`, `queue`, `payload`, `exception`, `failed_at`.
- **Datos iniciales**: ninguno; no se define ningún Job de negocio en esta spec.

## Relaciones y restricciones

- `personal_access_tokens.tokenable` es una relación polimórfica; no se crean tokens.
- `sessions.user_id` es nullable y no bloquea sesiones anónimas de infraestructura.
- Claves únicas: `users.email`, `personal_access_tokens.token`, `cache.key`, `cache_locks.key`, `failed_jobs.uuid`.
- No se crean restricciones ni índices de dominio adicionales; cada spec funcional añadirá sus migraciones versionadas.

## Transiciones de estado

No aplica en la fundación: no existe ningún agregado de dominio con estados (reservas, pagos, torneos, incidencias, etc.).

## Datos de prueba y seeders

- `DatabaseSeeder` se ejecuta de forma repetible sin crear usuarios de acceso ni datos de dominio (FR-028).
- Las pruebas de backend usan una base de datos MySQL separada (`stadio_test`) y `RefreshDatabase`/migraciones base; no se insertan datos de negocio.
- No hay datos personales, de salud ni de medidas corporales en la base de datos de la fundación.

## Contrato de datos en frontend

- Los tipos de datos del cliente web se derivan exclusivamente de `docs/api/openapi.yaml` mediante `openapi-typescript` en `frontend/src/api/schema.d.ts`; no se modelan entidades de dominio manualmente.
- El navegador solo persiste la preferencia visual del tema (`stadio.theme`); cualquier otro dato se obtendrá mediante la API en specs posteriores.
