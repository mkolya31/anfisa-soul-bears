set -eu
url=${STOREFRONT_URL:?}
case "$url" in https://*) ;; *) exit 1 ;; esac
curl() { command curl -q --resolve "${url#https://}:443:127.0.0.1" "$@"; }
for path in / /bears/1/ /photos/test.webp /sitemap.xml /missing; do
  test "$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' "$url$path")" = 401
done
test "$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' -K ./preview.curl "$url/missing")" = 404
