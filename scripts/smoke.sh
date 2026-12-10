#!/usr/bin/env bash
# Quick API smoke test of the running app (default http://localhost:3300).
set -euo pipefail
BASE=${BASE_URL:-http://localhost:3300}
JAR=$(mktemp)
j() { curl -s -b "$JAR" -c "$JAR" -H 'Content-Type: application/json' "$@"; echo; }

echo "== health";   j "$BASE/api/health"
echo "== reset";    j -X POST "$BASE/api/test/reset"
TODAY=$(curl -s "$BASE/api/meta" | sed -E 's/.*"today":"([^"]+)".*/\1/')
TOMORROW=$(date -d "$TODAY +1 day" +%F)
echo "== login patient1"; j -d '{"email":"patient1@demo.test","password":"Passw0rd!"}' "$BASE/api/login"
echo "== search Cardiology $TOMORROW"; j "$BASE/api/providers?specialty=Cardiology&date=$TOMORROW" | head -c 300; echo
echo "== book p-1 $TOMORROW 09:00"; j -d "{\"slotId\":\"p-1_${TOMORROW}_0900\"}" "$BASE/api/appointments"
echo "== book same slot again (expect 409)"; curl -s -o /dev/null -w '%{http_code}\n' -b "$JAR" -H 'Content-Type: application/json' -d "{\"slotId\":\"p-1_${TOMORROW}_0900\"}" "$BASE/api/appointments"
echo "== pages"; for p in login register search slots confirm my-appointments provider admin vendor/bootstrap/css/bootstrap.min.css; do printf '%s ' "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/$p")"; done; echo
echo "== reset"; j -X POST "$BASE/api/test/reset"
rm -f "$JAR"
