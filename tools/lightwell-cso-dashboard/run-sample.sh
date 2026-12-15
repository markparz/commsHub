#!/usr/bin/env bash
# Set credentials for local API samples / dashboard deploy.
# Replace the placeholder — never commit a real offline token.

set -euo pipefail

# Offline token from: https://access.redhat.com/management/api
export OFFLINE_TOKEN="..."

# Optional:
# export LIMIT=50

echo "OFFLINE_TOKEN is set (${#OFFLINE_TOKEN} chars). Export it in your shell or use run-podman.sh."
