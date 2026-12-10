#!/usr/bin/env bash
# Regenerates the blank pre-execution RTM (Status / Defect ID empty), keeps it as 03-RTM-pre-execution.*, then restores the final RTM.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose --profile tools run --rm --no-deps workbench bash -lc "python3 scripts/build_docs.py rtm && cp docs/03-RTM.xlsx docs/03-RTM-pre-execution.xlsx && cp docs/03-RTM.md docs/03-RTM-pre-execution.md && python3 scripts/build_docs.py rtm --final"
docker run --rm -v "$PWD":/w alpine chown -R "$(id -u):$(id -g)" /w/docs >/dev/null
grep -ci manual docs/03-RTM*.md docs/02-Test-Cases.md || true
