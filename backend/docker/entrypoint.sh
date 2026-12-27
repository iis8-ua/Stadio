#!/bin/sh
set -e

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
  attempts=0
  until php artisan migrate --force --no-interaction; do
    attempts=$((attempts + 1))
    if [ "$attempts" -ge 30 ]; then
      echo "ERROR: no se pudieron ejecutar las migraciones tras ${attempts} intentos" >&2
      exit 1
    fi
    echo "Esperando a la base de datos para migrar (intento ${attempts})..."
    sleep 2
  done
fi

exec "$@"
