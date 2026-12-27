#!/bin/sh
set -eu

ROOT_DIR="$(CDPATH="" cd -- "$(dirname -- "$0")/.." && pwd)"
cd "$ROOT_DIR"

if [ ! -f .env ]; then
  cp .env.example .env
  chmod 600 .env
  echo "Creado .env local a partir de .env.example"
fi

get_env() {
  awk -F= -v key="$1" '$1 == key { sub(/^[^=]*=/, ""); print; exit }' .env
}

set_env() {
  key="$1"
  value="$2"
  tmp="$(mktemp)"
  awk -v key="$key" -v val="$value" '
    BEGIN { done = 0 }
    $0 ~ "^" key "=" { print key "=" val; done = 1; next }
    { print }
    END { if (!done) print key "=" val }
  ' .env > "$tmp"
  mv "$tmp" .env
}

random_b64() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -base64 32 | tr -d '\n'
  else
    head -c 32 /dev/urandom | base64 | tr -d '\n'
  fi
}

random_hex() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex 24
  else
    head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n'
  fi
}

if [ -z "$(get_env APP_KEY)" ]; then
  set_env APP_KEY "base64:$(random_b64)"
  echo "Generada APP_KEY local en .env"
fi

if [ -z "$(get_env MYSQL_PASSWORD)" ]; then
  set_env MYSQL_PASSWORD "$(random_hex)"
fi

if [ -z "$(get_env MYSQL_ROOT_PASSWORD)" ]; then
  set_env MYSQL_ROOT_PASSWORD "$(random_hex)"
fi

chmod 600 .env

echo "Levantando servicios con Docker Compose..."
docker compose up --build -d

required=6
attempt=0
while [ "$attempt" -lt 90 ]; do
  healthy="$(docker compose ps --format '{{.Service}} {{.Health}}' 2>/dev/null | awk '$2 == "healthy" { count++ } END { print count + 0 }')"
  if [ "$healthy" -ge "$required" ]; then
    break
  fi
  attempt=$((attempt + 1))
  sleep 2
done

if [ "$attempt" -ge 90 ]; then
  echo "ERROR: los servicios no quedaron saludables a tiempo." >&2
  docker compose ps >&2
  exit 1
fi

FRONTEND_PORT="$(get_env FRONTEND_PORT)"
API_PORT="$(get_env API_PORT)"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"
API_PORT="${API_PORT:-8000}"

echo "STADIO está listo:"
echo "  Aplicación web: http://localhost:${FRONTEND_PORT}"
echo "  API:            http://localhost:${API_PORT}"
echo "  Salud:          http://localhost:${API_PORT}/up"
echo "  CSRF:           http://localhost:${API_PORT}/sanctum/csrf-cookie"
