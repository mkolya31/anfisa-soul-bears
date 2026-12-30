#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export COMPOSE_FILE=preview/compose.yaml
export COMPOSE_PROJECT_NAME="preview-test-$$"
export GATEWAY_NETWORK="$COMPOSE_PROJECT_NAME"
export PREVIEW_PASSWORD_FILE="$(mktemp)"
password=$(openssl rand -hex 24)
printf 'guest:%s\n' "$(printf '%s' "$password" | openssl passwd -apr1 -stdin)" > "$PREVIEW_PASSWORD_FILE"
chmod 644 "$PREVIEW_PASSWORD_FILE"
export PREVIEW_IMAGE="$COMPOSE_PROJECT_NAME:one"
docker network create "$GATEWAY_NETWORK" >/dev/null
cleanup() {
  docker compose down
  docker network rm "$GATEWAY_NETWORK"
  docker image rm "$COMPOSE_PROJECT_NAME:one" "$COMPOSE_PROJECT_NAME:two"
  rm -f "$PREVIEW_PASSWORD_FILE"
}
trap cleanup EXIT
for version in one two; do
  export PREVIEW_IMAGE="$COMPOSE_PROJECT_NAME:$version"
  docker build --build-arg "RELEASE=$version" -t "$PREVIEW_IMAGE" preview
  docker compose up -d --wait
  docker compose exec -T storefront sh -s -- "$version" "$password" < preview/verify.sh
done
