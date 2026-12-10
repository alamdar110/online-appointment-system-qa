#!/usr/bin/env bash
# Phase 7 end to end: baseline run, then deliberate fault injection and a second run, then revert.
set -uo pipefail
cd "$(dirname "$0")/.."
scripts/fault-inject.sh revert >/dev/null 2>&1 || true
docker compose up -d --build app >/dev/null 2>&1
echo "=== RUN 1: baseline ==="
scripts/run-tests.sh run-1-baseline 2>&1 | grep -E '^\s+Failed |Total tests|Passed:|Failed:|exit code'
echo "=== applying fault: slot-conflict check removed ==="
scripts/fault-inject.sh apply 2>&1 | tail -2
echo "=== RUN 2: fault injected ==="
scripts/run-tests.sh run-2-fault-injected 2>&1 | grep -E '^\s+Failed |Total tests|Passed:|Failed:|exit code'
echo "=== reverting fault ==="
scripts/fault-inject.sh revert 2>&1 | tail -2
git status --short app/
