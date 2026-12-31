#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
source .env
export STORE_HOST=${STOREFRONT_URL#https://}
export CMS_HOST=${CMS_URL#https://}
[[ "$STORE_HOST" != "$CMS_HOST" ]]
for host in "$STORE_HOST" "$CMS_HOST"; do
  [[ "$host" =~ ^[a-z0-9.-]+$ ]]
done
case "$1" in
  http|https) envsubst '$STORE_HOST $CMS_HOST' < "$1.conf.template" ;;
  *) exit 1 ;;
esac
