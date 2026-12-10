#!/usr/bin/env bash
# Generates docs/06-Jira-Import.csv and docs/data/jira-payload.json from the user stories.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose --profile tools run --rm --no-deps workbench python3 scripts/build_docs.py jira
docker run --rm -v "$PWD":/w alpine chown -R 1000:1000 /w/docs
python3 - <<'EOF'
import csv
r = list(csv.reader(open('docs/06-Jira-Import.csv')))[1:]
print(len(r), 'rows;', sum(x[2] == 'Epic' for x in r), 'epics;', sum(x[2] == 'Story' for x in r), 'stories')
EOF
