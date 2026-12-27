# Quickstart de validación: Fundación técnica de STADIO (000)

Guía para validar la spec 000 de extremo a extremo sin leer código. Los detalles de contrato y entorno están en [`contracts/`](./contracts/) y el modelo técnico en [`data-model.md`](./data-model.md).

## Requisitos previos

- **Para arrancar el entorno**: Docker con Docker Compose v2 (Linux, macOS o Windows con WSL2/Git Bash).
- **Para calidad local y app móvil**: Node.js 24 LTS y npm; Docker sigue siendo necesario para el backend y MySQL.
- Copia limpia del repositorio en la rama `000-project-foundation`.

## 1. Comprobar el contrato OpenAPI y los tipos

```bash
cd frontend && npm ci
cd ..
npm --prefix frontend run api:lint
npm --prefix frontend run api:check
```

**Resultado esperado**: ambos comandos terminan con código 0. La validación usa Redocly CLI con reglas recomendadas sobre `docs/api/openapi.yaml` (sin cambios) y los tipos versionados en `frontend/src/api/schema.d.ts` coinciden con la generación.

**Prueba negativa**:
1. Introduce un error de sintaxis en una copia temporal o deja los tipos desactualizados.
2. Ejecuta `npm --prefix frontend run api:lint` o `npm --prefix frontend run api:check`.
3. Debe fallar con código distinto de 0 y un mensaje que identifique el archivo o la comprobación. Restaura el estado correcto.

## 2. Arrancar el entorno desde cero

```bash
./scripts/dev.sh
```

**Resultado esperado**:
- Se crea `.env` local (ignorado por Git) con `APP_KEY` y contraseñas locales generadas si no existía.
- `docker compose ps` muestra `mysql`, `backend`, `nginx`, `worker`, `scheduler` y `frontend` levantados y saludables.
- `docker compose exec backend php artisan migrate:status` muestra aplicadas las migraciones técnicas base.
- No se pide ningún paso manual de base de datos ni ningún secreto externo.

**Comprobaciones técnicas**:
- `curl -i http://localhost:8000/up` responde correctamente (ruta de salud fuera de `/api` y fuera de OpenAPI).
- `curl -i http://localhost:8000/sanctum/csrf-cookie` responde 204 e inicializa la cookie CSRF.
- `docker compose logs --tail=50` no muestra secretos ni errores críticos.
- `docker compose exec backend php artisan route:list` no contiene rutas de negocio; solo rutas técnicas/internas y `/up`.

**Reinicio y persistencia**:
1. Detén y vuelve a arrancar el entorno (o reinicia un contenedor con `docker compose restart`).
2. Comprueba que todos los servicios vuelven a estar saludables en 2 minutos o menos y que el volumen de MySQL conserva su estado.

## 3. Validar la aplicación web y el diseño base

1. Abre `http://localhost:5173` en el navegador.
2. **Resultado esperado**: pantalla inicial de STADIO en español, con logo/identidad, tokens de color de marca, tipografía Inter y una carga correcta sin errores críticos en la consola.
3. Alterna el modo claro/oscuro con el selector de tema; ambos modos deben ser legibles y el tema debe persistir al recargar solo como preferencia visual (`localStorage` únicamente con la preferencia de tema).
4. Redimensiona entre 390×844 px y 1440 px: sin desbordamiento horizontal, navegación usable y foco de teclado visible al tabular.
5. Revisa que las rutas/pantallas existentes sean solo la base técnica y la pantalla inicial, sin módulos funcionales ni enlaces a funcionalidades no implementadas.

## 4. Ejecutar la batería local de calidad

```bash
./scripts/quality.sh
```

**Resultado esperado**: código 0 en 10 minutos o menos con salida explícita de:
- validación OpenAPI y comprobación de deriva de tipos;
- backend: Pint y PHPUnit contra `stadio_test`;
- frontend: oxlint, TypeScript, Vitest y build;
- móvil: oxlint y TypeScript.

**Prueba negativa**: introduce un error de lint o un test fallido en una copia temporal y comprueba que el comando devuelve código distinto de 0. Restaura el estado correcto.

## 5. Validar el esqueleto móvil

```bash
cd mobile
npm ci
npm run lint
npm run typecheck
npm start
```

**Resultado esperado**: lint y typecheck pasan; Expo arranca y muestra la pantalla inicial de STADIO en español con la identidad de marca en dispositivo/simulador o mediante QR, sin autenticación, tokens, push, pagos ni módulos de negocio. La variable `EXPO_PUBLIC_API_BASE_URL` permite configurar la dirección base de la API.

## 6. Validar la integración continua

1. Publica un cambio o abre una propuesta de cambio en GitHub.
2. Comprueba en Actions que se ejecutan los jobs de backend, frontend, móvil, contrato OpenAPI y Docker.
3. **Resultado esperado**: el 100 % de las ejecuciones cubre todos los bloques; cualquier fallo (lint, test, build, contrato inválido, tipos desactualizados, compose inválido o build de imagen fallido) marca la ejecución como fallida.
4. Verifica que también se construye el target `production` del frontend y que Compose valida su configuración.

## 7. Comprobar límites de alcance

- `docs/api/openapi.yaml` no tiene cambios respecto a `develop`.
- No existen endpoints de negocio, tablas de dominio ni pantallas de módulos funcionales.
- No hay credenciales ni secretos reales en el repositorio; `.env`, `vendor/`, `node_modules/` y artefactos de build están ignorados.
- `git status` no muestra secretos ni archivos generados no previstos.
- No hay usuarios de acceso ni datos de dominio en la base de datos; el seeder base es inocuo.
