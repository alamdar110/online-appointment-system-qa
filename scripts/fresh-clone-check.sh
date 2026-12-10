#!/usr/bin/env bash
# Clones the public repo into a temp dir and runs the README Quick start (agents self-test + one full suite run).
set -uo pipefail
T=$(mktemp -d)
git clone -q https://github.com/alamdar110/online-appointment-system-qa.git "$T/repo" && cd "$T/repo" || exit 1
# use a different host port so it does not clash with the main checkout
sed -i 's/"3300:3000"/"3310:3000"/' docker-compose.yml
export BASE_URL=http://localhost:3310
docker compose up -d --build app 2>&1 | tail -1
docker compose --profile tools build workbench 2>&1 | tail -1
scripts/install-mcp-deps.sh 2>&1 | tail -2
echo "--- selftest"; scripts/mcp.sh selftest 2>&1 | tail -6
echo "--- suite"; scripts/run-tests.sh run-1-baseline 2>&1 | grep -E 'Total tests|Passed:|Failed:'
docker compose down -v >/dev/null 2>&1
cd / && docker run --rm -v "$T":/t alpine rm -rf /t/repo; rmdir "$T" 2>/dev/null
