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

Notes
- Data is in memory: it resets every time the app container restarts.
- Jira API token is NOT stored here. It lives only in `.env.jira` (gitignored); revoke it at https://id.atlassian.com/manage-profile/security/api-tokens.
