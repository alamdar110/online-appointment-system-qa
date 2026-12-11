#!/usr/bin/env bash
# Re-create the demo data relative to the CURRENT time (all slots/bookings in the future).
# Run this after an automated test run (tests reset the data) or any time the demo data has gone stale.
set -euo pipefail
curl -sf -X POST http://localhost:3300/api/test/seed-demo && echo
