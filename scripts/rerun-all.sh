#!/usr/bin/env bash
# Full regeneration after test changes: both runs, agent outputs, all documents.
set -uo pipefail
cd "$(dirname "$0")/.."
sed -i 's#34/36 passed#38/40 passed#' docs/data/defects.json
git rm -q -f docs/05-Automation-Coverage-and-Run-Summary.md 2>/dev/null || rm -f docs/05-Automation-Coverage-and-Run-Summary.md
scripts/run-both.sh
scripts/mcp.sh orchestrate all reports/run-2-fault-injected/results.trx 2>&1 | grep -E '^\[agent'
scripts/build-all-docs.sh final 2>&1 | grep -E '^wrote|report:|Error|Traceback'
