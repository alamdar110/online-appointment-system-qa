#!/usr/bin/env bash
# Runs the Playwright/NUnit suite inside the workbench container and writes the
# TRX + HTML report + failure artifacts to reports/<run-name>/.
#   usage: scripts/run-tests.sh <run-name>      e.g. run-1-baseline
#   optional: TEST_FILTER='FullyQualifiedName~TC22|FullyQualifiedName~TC23' scripts/run-tests.sh <run-name>   (dotnet test --filter, no spaces; Story=... does not work with the NUnit adapter)
set -uo pipefail
RUN=${1:?run name required}
cd "$(dirname "$0")/.."
OUT=reports/$RUN
rm -rf "$OUT"; mkdir -p "$OUT/artifacts"

docker compose --profile tools run --rm \
  -e TEST_ARTIFACTS_DIR=/work/$OUT/artifacts \
  -e TEST_FILTER="${TEST_FILTER:-}" \
  workbench bash -lc "
    cd tests/OAS.E2E &&
    dotnet test -nologo \${TEST_FILTER:+--filter \${TEST_FILTER}} --settings playwright.runsettings \
      --logger \"trx;LogFileName=results.trx\" \
      --logger \"html;LogFileName=report.html\" \
      --logger \"console;verbosity=normal\" \
      --results-directory /work/$OUT 2>&1 | tee /work/$OUT/console.log
  "
CODE=${PIPESTATUS[0]}
docker run --rm -v "$PWD":/w alpine chown -R "$(id -u):$(id -g)" /w/reports /w/docs /w/tests 2>/dev/null || true
echo "dotnet test exit code: $CODE  (reports in $OUT)"
exit 0
