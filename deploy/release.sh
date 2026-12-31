#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/anfisa-preview"
[[ "$SSH_ORIGINAL_COMMAND" =~ ^[0-9a-f]{40}$ ]]
umask 077
exec 9>maintenance.lock
flock 9
source backup.env
docker load
if [[ -e pending-release ]]; then exit 1; fi
if [[ -s active-release ]]; then
  export RELEASE=$(cat active-release)
  docker compose stop cms worker
  python3 backup.py upgrade > next-backup
  mv next-backup upgrade-backup
  cp active-release previous-release
elif docker volume ls -q --filter label=com.docker.compose.volume=data --filter label=com.docker.compose.project=anfisa-preview | grep -q .; then
  echo "Укажите действующий SHA в active-release" >&2
  exit 1
fi
export RELEASE="$SSH_ORIGINAL_COMMAND"
printf "%s\n" "$RELEASE" > pending-release
docker compose run --rm --no-deps init
docker compose up -d --wait --pull never storefront cms
docker compose run --rm --no-deps worker pnpm --filter @atelier/worker start --enqueue
docker compose up -d --pull never worker
source .env
export STOREFRONT_URL
bash verify.sh
mv pending-release active-release
