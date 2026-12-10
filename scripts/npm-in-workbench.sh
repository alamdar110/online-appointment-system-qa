#!/usr/bin/env bash
# Run an npm/node command inside the workbench container, in a sub-folder of the repo.
#   usage: scripts/npm-in-workbench.sh <subfolder> <command...>
set -euo pipefail
cd "$(dirname "$0")/.."
SUB=$1; shift
docker compose --profile tools run --rm --no-deps -w "/work/$SUB" workbench bash -lc "$*"
docker run --rm -v "$PWD":/w alpine chown -R "$(id -u):$(id -g)" "/w/$SUB" >/dev/null 2>&1 || true
