#!/usr/bin/env bash
# Run the MCP agents inside the workbench container.
#   scripts/mcp.sh selftest
#   scripts/mcp.sh orchestrate design|scaffold|analyze <trx>|all [trx]
set -euo pipefail
cd "$(dirname "$0")/.."
CMD=${1:-selftest}; shift || true
if [ "$CMD" = selftest ]; then ARGS="node test/agents.selftest.js"; else ARGS="node src/orchestrate.js $*"; fi
scripts/npm-in-workbench.sh mcp-agents "$ARGS"
