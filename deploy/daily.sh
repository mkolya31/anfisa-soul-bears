#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/anfisa-preview"
umask 077
exec 9>maintenance.lock
flock 9
source backup.env
if [[ ! -s active-release || -e pending-release ]]; then exit 1; fi
export RELEASE=$(cat active-release)
docker compose stop cms worker
trap 'docker compose up -d --pull never --no-deps cms worker' EXIT
python3 backup.py daily
