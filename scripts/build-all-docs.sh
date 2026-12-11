#!/usr/bin/env bash
# Regenerates every document deliverable inside the workbench container.
#   scripts/build-all-docs.sh          -> user stories, test cases and the single living RTM (Run 1 / Run 2 from reports/*/results.trx + Defect IDs)
#   scripts/build-all-docs.sh final    -> the above plus defect log, automated test report, Jira import files
set -euo pipefail
cd "$(dirname "$0")/.."
FINAL=""; [ "${1:-}" = final ] && FINAL="--final"
CMDS="python3 scripts/build_docs.py stories && python3 scripts/build_docs.py testcases && python3 scripts/build_docs.py rtm"
[ -n "$FINAL" ] && CMDS="$CMDS && python3 scripts/build_docs.py defects && python3 scripts/build_report.py && python3 scripts/build_docs.py jira"
docker compose --profile tools run --rm --no-deps workbench bash -lc "$CMDS"
docker run --rm -v "$PWD":/w alpine chown -R "$(id -u):$(id -g)" /w/docs /w/reports >/dev/null
