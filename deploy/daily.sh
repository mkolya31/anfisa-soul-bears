#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/anfisa-preview"
umask 077
exec 9>maintenance.lock
flock 9
source backup.env
if [[ ! -s active-release ]]; then exit 1; fi
export RELEASE=$(cat active-release)
docker compose stop cms worker
python3 backup.py daily
docker compose up -d --pull never cms worker
