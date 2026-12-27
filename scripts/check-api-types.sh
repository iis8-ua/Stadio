#!/bin/sh
set -eu

ROOT_DIR="$(CDPATH="" cd -- "$(dirname -- "$0")/.." && pwd)"
cd "$ROOT_DIR"

if [ ! -f docs/api/openapi.yaml ]; then
  echo "ERROR: no existe docs/api/openapi.yaml" >&2
  exit 1
fi

if [ ! -x frontend/node_modules/.bin/openapi-typescript ]; then
  echo "ERROR: ejecuta 'npm --prefix frontend ci' antes de comprobar los tipos" >&2
  exit 1
fi

tmp_file="$(mktemp "${TMPDIR:-/tmp}/stadio-schema.XXXXXX.ts")"
tmp_stripped="$(mktemp "${TMPDIR:-/tmp}/stadio-schema-stripped.XXXXXX.ts")"
current_stripped="$(mktemp "${TMPDIR:-/tmp}/stadio-schema-current.XXXXXX.ts")"
trap 'rm -f "$tmp_file" "$tmp_stripped" "$current_stripped"' EXIT

(
  cd frontend
  ./node_modules/.bin/openapi-typescript ../docs/api/openapi.yaml -o "$tmp_file" >/dev/null
)

if [ ! -f frontend/src/api/schema.d.ts ]; then
  echo "ERROR: falta frontend/src/api/schema.d.ts; ejecuta scripts/generate-api-types.sh" >&2
  exit 1
fi

node scripts/strip-js-comments.cjs "$tmp_file" > "$tmp_stripped"
node scripts/strip-js-comments.cjs frontend/src/api/schema.d.ts > "$current_stripped"

if ! diff -u "$current_stripped" "$tmp_stripped"; then
  echo "ERROR: los tipos de frontend/src/api/schema.d.ts están desactualizados respecto a docs/api/openapi.yaml" >&2
  exit 1
fi

echo "Tipos OpenAPI sincronizados"
