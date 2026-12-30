#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/anfisa-preview"
[[ "$SSH_ORIGINAL_COMMAND" =~ ^[0-9a-f]{40}$ ]]
export RELEASE="$SSH_ORIGINAL_COMMAND"
docker load
docker compose stop worker cms
docker compose run --rm --no-deps init
docker compose up -d --wait --pull never storefront cms
docker compose run --rm --no-deps worker pnpm --filter @atelier/worker start --enqueue
docker compose up -d --pull never worker
source .env
export STOREFRONT_URL
bash verify.sh
