#!/usr/bin/env bash
# Build and run the CSO dashboard in Podman on host port 89.
# OFFLINE_TOKEN is read from ./run-sample.sh or .env (never baked into the image).

set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
IMAGE="${IMAGE:-localhost/lightwell-cso-dashboard:local}"
NAME="${NAME:-lightwell-cso-dashboard}"
HOST_PORT="${HOST_PORT:-89}"
LIMIT="${LIMIT:-50}"

load_token() {
  if [[ -f "$ROOT/.env" ]]; then
    # shellcheck disable=SC1091
    set -a
    # only OFFLINE_TOKEN line
    token="$(sed -n 's/^OFFLINE_TOKEN=//p' "$ROOT/.env" | head -1 | tr -d '"' | tr -d "'")"
    set +a
    if [[ -n "$token" && "$token" != "..." ]]; then
      echo "$token"
      return 0
    fi
  fi
  if [[ -f "$ROOT/run-sample.sh" ]]; then
    token="$(sed -n 's/^export OFFLINE_TOKEN="\(.*\)"/\1/p' "$ROOT/run-sample.sh" | head -1)"
    if [[ -n "$token" && "$token" != "..." ]]; then
      echo "$token"
      return 0
    fi
  fi
  if [[ -n "${OFFLINE_TOKEN:-}" && "$OFFLINE_TOKEN" != "..." ]]; then
    echo "$OFFLINE_TOKEN"
    return 0
  fi
  return 1
}

if ! OFFLINE_TOKEN="$(load_token)"; then
  echo "OFFLINE_TOKEN not set." >&2
  echo "Put it in .env (see .env.example) or run-sample.sh, from https://access.redhat.com/management/api" >&2
  exit 1
fi
echo "Loaded OFFLINE_TOKEN (${#OFFLINE_TOKEN} chars)"

echo "Building frontend…"
cd "$ROOT"
npm install
npm run build

echo "Building image ${IMAGE}…"
podman build -t "$IMAGE" -f "$ROOT/Containerfile" "$ROOT"

echo "Stopping existing ${NAME} (if any)…"
podman rm -f "$NAME" 2>/dev/null || true

# Free host port if a local node process is bound
if command -v lsof >/dev/null 2>&1; then
  if lsof -nP -iTCP:"$HOST_PORT" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "WARNING: something is already listening on :$HOST_PORT — Podman publish may fail."
  fi
fi

echo "Starting on http://localhost:${HOST_PORT}/ …"
podman run -d \
  --name "$NAME" \
  -p "${HOST_PORT}:89" \
  -e "OFFLINE_TOKEN=${OFFLINE_TOKEN}" \
  -e "PORT=89" \
  -e "LIMIT=${LIMIT}" \
  "$IMAGE"

sleep 1
CODE="$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:${HOST_PORT}/" || true)"
HEALTH="$(curl -sS "http://localhost:${HOST_PORT}/api/health" || true)"
echo "UI HTTP ${CODE}"
echo "Health: ${HEALTH}"
echo "Dashboard: http://localhost:${HOST_PORT}/"
