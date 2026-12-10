#!/usr/bin/env bash
# Deliberate fault injection for Phase 7: removes the slot-conflict check from Store.book().
#   scripts/fault-inject.sh apply     # patch app/src/store.js + rebuild + restart the app container
#   scripts/fault-inject.sh revert    # restore the original store.js + rebuild + restart
set -euo pipefail
cd "$(dirname "$0")/.."
PATCH=fault-injection/remove-slot-conflict-check.patch
case "${1:-}" in
  apply)  git apply --check "$PATCH" && git apply "$PATCH"; echo "fault applied";;
  revert) git apply -R "$PATCH" 2>/dev/null || git checkout -- app/src/store.js; echo "fault reverted";;
  *) echo "usage: $0 apply|revert"; exit 2;;
esac
docker compose up -d --build app
for i in $(seq 1 30); do curl -sf http://localhost:3300/api/health >/dev/null && break; sleep 1; done
echo "app rebuilt and healthy"
