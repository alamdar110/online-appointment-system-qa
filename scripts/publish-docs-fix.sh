#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose --profile tools run --rm --no-deps workbench python3 scripts/build_docs.py defects | tail -1
docker run --rm -v "$PWD":/w alpine sh -c 'rm -rf /w/reports/run-2-fault-injected/_f2* && chown -R 1000:1000 /w/docs /w/reports'
git add -A
git commit -q -m 'Docs: correct provenance wording, clarify orchestration, add install step, drop duplicate artifacts' -m 'Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>'
git push -q origin main
git status --short | wc -l
git log --oneline -1
