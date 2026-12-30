#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
repo=mkolya31/anfisa-soul-bears
bash check-source.sh "$repo" develop
bash check-source.sh "$repo" hotfix/photo
for ref in main develop-old hotfix/ feature/demo; do
  if bash check-source.sh "$repo" "$ref"; then exit 1; fi
done
if bash check-source.sh fork/anfisa-soul-bears develop; then exit 1; fi
