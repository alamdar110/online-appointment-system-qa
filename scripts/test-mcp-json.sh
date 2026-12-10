#!/usr/bin/env bash
# Starts each server exactly as .mcp.json does and performs an MCP initialize + tools/list handshake.
set -uo pipefail
cd "$(dirname "$0")/.."
for name in $(python3 -c "import json;print(' '.join(json.load(open('.mcp.json'))['mcpServers']))"); do
  cmd=$(python3 -c "import json,shlex;s=json.load(open('.mcp.json'))['mcpServers']['$name'];print(shlex.join([s['command']]+s['args']))")
  out=$( { printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"t","version":"1"}}}' \
                       '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
                       '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'; sleep 6; } | eval "$cmd" 2>/dev/null | grep -o '"name":"[a-z_]*"' | tr '\n' ' ')
  echo "$name -> $out"
done
