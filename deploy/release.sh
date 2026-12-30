#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/anfisa-preview"
[[ "$SSH_ORIGINAL_COMMAND" =~ ^[0-9a-f]{40}$ ]]
export PREVIEW_IMAGE="anfisa-preview:$SSH_ORIGINAL_COMMAND"
docker load
docker compose up -d --wait --pull never
source .env
export STOREFRONT_URL
bash verify.sh "${SSH_ORIGINAL_COMMAND:0:12}"
