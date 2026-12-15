#!/usr/bin/env bash
# Sample Lightwell API calls using an offline token (same auth as the dashboard server).
#
# Get your offline token:
#   https://access.redhat.com/management/api
#
# Usage:
#   export OFFLINE_TOKEN='...'
#   ./sample.sh

set -euo pipefail

: "${OFFLINE_TOKEN:?Set OFFLINE_TOKEN from https://access.redhat.com/management/api}"

SSO_TOKEN_URL="https://sso.redhat.com/auth/realms/redhat-external/protocol/openid-connect/token"
API="https://console.redhat.com/api/lightwell/v0.1"
LIMIT="${LIMIT:-5}"

echo "== exchange offline token for access token =="
RESP="$(
  curl -sS "$SSO_TOKEN_URL" \
    -d grant_type=refresh_token \
    -d client_id=rhsm-api \
    -d "refresh_token=$OFFLINE_TOKEN"
)"
TOKEN="$(echo "$RESP" | jq -r '.access_token // empty')"

if [[ -z "$TOKEN" || "$TOKEN" == "null" ]]; then
  echo "Failed to get access_token from offline token" >&2
  echo "$RESP" | jq . 2>/dev/null || echo "$RESP" >&2
  exit 1
fi
echo "got access_token (${#TOKEN} chars)"

auth=(-H "Authorization: Bearer $TOKEN" -H "Accept: application/json")

get() {
  local path="$1"
  shift
  echo
  echo "== GET $path $* =="
  curl -sS "${auth[@]}" "$API$path" "$@" | jq .
}

get /advisories --get --data-urlencode "limit=${LIMIT}"
