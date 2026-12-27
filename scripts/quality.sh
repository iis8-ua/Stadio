#!/bin/sh
set -eu

ROOT_DIR="$(CDPATH="" cd -- "$(dirname -- "$0")/.." && pwd)"
cd "$ROOT_DIR"

if [ ! -f .env ]; then
  echo "ERROR: falta .env; ejecuta ./scripts/dev.sh o crea .env a partir de .env.example" >&2
  exit 1
fi

for dir in frontend mobile; do
  if [ ! -d "$dir/node_modules" ]; then
    echo "ERROR: faltan dependencias en $dir; ejecuta 'npm --prefix $dir ci'" >&2
    exit 1
  fi
done

echo "==> Validación del contrato OpenAPI"
npm --prefix frontend run api:lint

echo "==> Comprobación de deriva de tipos OpenAPI"
npm --prefix frontend run api:check

echo "==> Preparando MySQL y backend para pruebas"
docker compose build backend >/dev/null
docker compose up -d mysql >/dev/null

attempt=0
while [ "$attempt" -lt 60 ]; do
  status="$(docker compose ps --format '{{.Service}} {{.Health}}' 2>/dev/null | awk '$1 == "mysql" { print $2; exit }')"
  if [ "$status" = "healthy" ]; then
    break
  fi
  attempt=$((attempt + 1))
  sleep 2
done

if [ "$status" != "healthy" ]; then
  echo "ERROR: el servicio mysql no quedó saludable a tiempo" >&2
  exit 1
fi

echo "==> Backend: Pint y PHPUnit (base stadio_test)"
docker compose run --rm --no-deps -e RUN_MIGRATIONS=false backend ./vendor/bin/pint --test
docker compose run --rm --no-deps -e RUN_MIGRATIONS=false -e DB_CONNECTION=mysql -e DB_HOST=mysql -e DB_PORT=3306 -e DB_DATABASE=stadio_test backend php artisan migrate --force --no-interaction
docker compose run --rm --no-deps -e RUN_MIGRATIONS=false -e DB_CONNECTION=mysql -e DB_HOST=mysql -e DB_PORT=3306 -e DB_DATABASE=stadio_test backend php artisan test

echo "==> Frontend: lint, tipos, pruebas y build"
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run test
npm --prefix frontend run build

echo "==> Móvil: lint y tipos"
npm --prefix mobile run lint
npm --prefix mobile run typecheck

echo "Calidad completada correctamente"
