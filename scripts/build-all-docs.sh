#!/usr/bin/env bash
# Regenerates every document deliverable inside the workbench container.
#   scripts/build-all-docs.sh          -> pre-execution RTM (Status/Defect ID blank)
#   scripts/build-all-docs.sh final    -> final RTM (statuses from TRX + defect IDs), defect log, automated test report, Jira import files
set -euo pipefail
cd "$(dirname "$0")/.."
FINAL=""; [ "${1:-}" = final ] && FINAL="--final"
CMDS="python3 scripts/build_docs.py stories && python3 scripts/build_docs.py testcases && python3 scripts/build_docs.py rtm $FINAL"
[ -n "$FINAL" ] && CMDS="$CMDS && python3 scripts/build_docs.py defects && python3 scripts/build_report.py && python3 scripts/build_docs.py jira"
docker compose --profile tools run --rm --no-deps workbench bash -lc "$CMDS"
docker run --rm -v "$PWD":/w alpine chown -R "$(id -u):$(id -g)" /w/docs /w/reports >/dev/null
