#!/usr/bin/env bash
# Boot down: stop and remove this project's containers and network only.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose down
echo "Down."
