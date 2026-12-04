#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
IMAGE="${IMAGE:-localhost/lightwell-beacon-swagger:local}"
NAME="${NAME:-lightwell-beacon-swagger}"
PREFERRED_PORT="${PREFERRED_PORT:-8088}"
# Legacy wrong container from prior EG packaging
LEGACY_NAME="${LEGACY_NAME:-redhat-eg-swagger}"

pick_port() {
  local p
  for p in "$PREFERRED_PORT" $(seq 8089 8199); do
    if ! lsof -nP -iTCP:"$p" -sTCP:LISTEN >/dev/null 2>&1; then
      echo "$p"
      return 0
    fi
  done
  echo "No free port in ${PREFERRED_PORT}-8199" >&2
  return 1
}

PORT="$(pick_port)"
echo "Building ${IMAGE}…"
podman build -t "$IMAGE" -f "$ROOT/Containerfile" "$ROOT"

echo "Stopping legacy EG container (if any)…"
podman rm -f "$LEGACY_NAME" 2>/dev/null || true

echo "Stopping existing Lightwell Beacon container (if any)…"
podman rm -f "$NAME" 2>/dev/null || true

echo "Starting on http://localhost:${PORT}/ …"
podman run -d \
  --name "$NAME" \
  -p "${PORT}:8080" \
  "$IMAGE"

sleep 1
CODE="$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:${PORT}/" || true)"
echo "Health HTTP ${CODE}"
echo "Swagger UI: http://localhost:${PORT}/"
echo "LightwellAPI spec: http://localhost:${PORT}/openapi/lightwell-api.openapi.json"
echo "Beacon spec: http://localhost:${PORT}/openapi/beacon.openapi.json"
