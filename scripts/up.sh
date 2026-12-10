#!/usr/bin/env bash
# Boot up: build and start the app, wait until healthy.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up -d --build app
for i in $(seq 1 30); do curl -sf http://localhost:3300/api/health >/dev/null && { echo "Up: http://localhost:3300"; exit 0; }; sleep 1; done
echo "App did not become healthy"; docker compose logs app | tail -20; exit 1
