# Credentials, links and commands

## Link
- App: **http://localhost:3300** (login page: http://localhost:3300/login)
- GitHub repo: https://github.com/alamdar110/online-appointment-system-qa
- Jira board: https://muhammadalamdarsworkspace-b176b936.atlassian.net/jira/software/projects/KAN/boards/1

## Demo accounts (test data only - fake users in the in-memory app)
| Role | Email | Password |
|---|---|---|
| Patient 1 | patient1@demo.test | Passw0rd! |
| Patient 2 | patient2@demo.test | Passw0rd! |
| Provider (Cardiology) | dr.smith@demo.test | Passw0rd! |
| Provider (Dermatology) | dr.lee@demo.test | Passw0rd! |
| Provider (Cardiology) | dr.patel@demo.test | Passw0rd! |
| Provider (Pediatrics) | dr.khan@demo.test | Passw0rd! |
| Admin | admin@demo.test | Admin#2026 |

You can also register a new patient at http://localhost:3300/register.

## Boot up / boot down (run in PowerShell)

Boot up (build + start the app, then wait until it is healthy):
```powershell
wsl --cd ~/projects/online-appointment-system-qa -e bash scripts/up.sh
```

Boot down:
```powershell
wsl --cd ~/projects/online-appointment-system-qa -e bash scripts/down.sh
```

Run the full Playwright suite (needs the app up):
```powershell
wsl --cd ~/projects/online-appointment-system-qa -e bash scripts/run-tests.sh run-3-demo
```

## Commands for the WSL Ubuntu terminal (if you open Ubuntu directly)

Open the Ubuntu app, then:

```bash
cd ~/projects/online-appointment-system-qa
```

Boot up (app on http://localhost:3300):
```bash
bash scripts/up.sh
```

Boot down:
```bash
bash scripts/down.sh
```

Other useful commands (same folder):
```bash
bash scripts/run-tests.sh run-3-demo      # run all 40 Playwright tests (app must be up) -> reports/run-3-demo/
bash scripts/run-both.sh                  # baseline + fault-injected runs (about 3 min)
bash scripts/mcp.sh selftest              # MCP agents self-test
bash scripts/smoke.sh                     # quick API check of the running app
docker ps                                 # see running containers
```

First time on a new machine only:
```bash
docker compose --profile tools build workbench
bash scripts/install-mcp-deps.sh
```

Notes
- Data is in memory: it resets every time the app container restarts.
- Jira API token is NOT stored here. It lives only in `.env.jira` (gitignored); revoke it at https://id.atlassian.com/manage-profile/security/api-tokens.

## Demo data (seeded automatically at start-up)

Every `scripts/up.sh` start seeds fresh demo data anchored on the **current time**: 12 providers (9 specialties),
12 patients, 14 days of **future-only** slots, ~60 future bookings and ~12 cancelled ones. Nothing is in the past.

- `patient1@demo.test` / `patient2@demo.test` each have one booking starting in ~1-1.5 h (cancel is **refused**, inside the 2-hour window)
  and one starting in ~2.5-3 h (cancel is **allowed**).
- Extra logins, all with password `Passw0rd!`: `patient3@demo.test` ... `patient12@demo.test`, `dr.smith@demo.test`, `dr5@demo.test` ... `dr12@demo.test`.
- Times drift as the clock moves, so re-create the "~1 h / ~2.5 h" bookings right before a demo: `scripts/reseed.sh`
  (also needed after an automated test run, because the tests reset the data).

## Timezone

App and test containers run in **Asia/Karachi (PKT, UTC+5)** (`TZ` in `docker-compose.yml` and the Dockerfiles), so slot times,
"past" checks and the 2-hour cancel window match your wall clock. After changing it, rebuild: `scripts/down.sh && scripts/up.sh`.
