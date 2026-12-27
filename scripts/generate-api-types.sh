#!/bin/sh
set -eu

ROOT_DIR="$(CDPATH="" cd -- "$(dirname -- "$0")/.." && pwd)"
cd "$ROOT_DIR"

if [ ! -f docs/api/openapi.yaml ]; then
  echo "ERROR: no existe docs/api/openapi.yaml" >&2
  exit 1
fi

if [ ! -d frontend/node_modules ]; then
  echo "ERROR: ejecuta 'npm --prefix frontend ci' antes de generar tipos" >&2
  exit 1
fi

mkdir -p frontend/src/api
npm --prefix frontend run api:types
