#!/usr/bin/env bash
# Dùng: devlog.sh products | recent <host> | post <host> --title T [--body B] [--kind K] [--version V] [--author A]
set -euo pipefail
CONF="${DEVLOG_ENV_FILE:-$HOME/.config/baga-devlog/env}"
if [ -z "${DEVLOG_API_TOKEN:-}" ] && [ -r "$CONF" ]; then
  # chỉ nạp hai biến cần thiết, không source cả file
  DEVLOG_API_URL="${DEVLOG_API_URL:-$(grep -m1 '^DEVLOG_API_URL=' "$CONF" | cut -d= -f2-)}"
  DEVLOG_API_TOKEN="$(grep -m1 '^DEVLOG_API_TOKEN=' "$CONF" | cut -d= -f2-)"
fi
: "${DEVLOG_API_URL:=https://baga.vn}"
[ -n "${DEVLOG_API_TOKEN:-}" ] || { echo "Thiếu DEVLOG_API_TOKEN (xem SKILL.md > Cấu hình)" >&2; exit 2; }

call() { # method path [json-body]
  local out code
  out=$(mktemp); trap 'rm -f "$out"' RETURN
  code=$(curl -sS -o "$out" -w '%{http_code}' -X "$1" "$DEVLOG_API_URL/api/devlog$2" \
    -H "Authorization: Bearer $DEVLOG_API_TOKEN" -H 'Content-Type: application/json' ${3:+--data "$3"})
  cat "$out"; echo
  case "$code" in 2*) ;; *) echo "HTTP $code" >&2; return 1;; esac
}

cmd="${1:-}"; shift || true
case "$cmd" in
  products) call GET /ingest/products ;;
  recent)   call GET "/ingest/recent?product=${1:?thiếu <host>}" ;;
  post)
    host="${1:?thiếu <host>}"; shift
    title=""; body=""; kind="update"; version=""; author=""
    while [ $# -gt 0 ]; do
      case "$1" in
        --title) title="$2"; shift 2;; --body) body="$2"; shift 2;;
        --kind) kind="$2"; shift 2;; --version) version="$2"; shift 2;;
        --author) author="$2"; shift 2;;
        *) echo "Tham số lạ: $1" >&2; exit 2;;
      esac
    done
    [ -n "$body" ] || { [ -t 0 ] || body="$(cat)"; }
    [ -n "$title" ] && [ -n "$body" ] || { echo "Cần --title và nội dung (--body hoặc stdin)" >&2; exit 2; }
    payload=$(HOST="$host" T="$title" B="$body" K="$kind" V="$version" A="$author" python3 -c \
      'import json,os;print(json.dumps({"product":os.environ["HOST"],"title":os.environ["T"],"body":os.environ["B"],"kind":os.environ["K"],"version":os.environ["V"],"author":os.environ["A"]}))')
    call POST /ingest "$payload" ;;
  *) echo "Dùng: devlog.sh products | recent <host> | post <host> --title T [--body B] [--kind K] [--version V] [--author A]" >&2; exit 2 ;;
esac
