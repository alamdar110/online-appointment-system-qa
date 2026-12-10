#!/usr/bin/env bash
# Installs the MCP agents' npm dependencies inside the workbench container.
set -euo pipefail
cd "$(dirname "$0")/.."
scripts/npm-in-workbench.sh mcp-agents 'npm install --save @modelcontextprotocol/sdk zod 2>&1 | tail -4; grep -m1 "\"version\"" node_modules/@modelcontextprotocol/sdk/package.json; tail -8 package.json'
