set -eu
if [ "$#" = 2 ]; then
  url=http://127.0.0.1:8080
  auth=$(mktemp)
  trap 'rm -f "$auth"' EXIT
  printf 'user = "guest:%s"\n' "$2" > "$auth"
else
  url=${STOREFRONT_URL:?}
  case "$url" in https://*) ;; *) exit 1 ;; esac
  auth=./preview.curl
fi
check() {
  path=$1 expected=$2
  shift 2
  actual=$(curl -q -sS --max-time 15 -o /dev/null -w '%{http_code}' "$@" "$url$path")
  echo "$path $actual"
  test "$actual" = "$expected"
}
for path in / /bear.png /old /sitemap.xml /missing; do
  check "$path" 401
done
check / 401 -u guest:wrong
check /old 301 -K "$auth"
check /bear.png 200 -K "$auth"
check /missing 404 -K "$auth"
curl -qfsS --max-time 15 -K "$auth" "$url/" | grep -F "Выпуск $1"
