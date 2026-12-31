#!/bin/sh
set -eu
cd /releases
mkdir -p bootstrap/public
cp /etc/nginx/bootstrap.conf bootstrap/nginx.conf
if [ ! -L current ]; then ln -s bootstrap current; fi
# Only the local worker can request a configuration check or a reload.
(
  while :; do
    if [ -f request ]; then
      read -r action release token < request
      rm request
      result=error
      case "$action" in
        check) nginx -t -c "/releases/$release/nginx.conf" && result=ok ;;
        reload) nginx -t -c /releases/current/nginx.conf && nginx -s reload -c /releases/current/nginx.conf && result=ok ;;
      esac
      echo "$result" > "$token"
      chmod 644 "$token"
    fi
    sleep 0.2
  done
) &
exec nginx -c /releases/current/nginx.conf -g 'daemon off;'
