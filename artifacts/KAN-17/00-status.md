# Pipeline status: KAN-17 (mode: test-only, gates: auto)
Updated: 2026-12-12 16:52 +05:00

Orchestrator: the main Claude Code session, following `.claude/agents/test-orchestrator.md`. Each stage is a real subagent call (Agent tool).

Preflight (names only, no values):
- App `http://localhost:3300/api/health` -> HTTP 200 (container restarted and reseeded: 12 doctors, 12 patients, 74 appointments)
- Jira variables JIRA_SITE, JIRA_EMAIL, JIRA_API_TOKEN present in `.env.jira`; read of KAN-17 via REST works (HTTP 200)
- Jira tool: mcp-atlassian (`uvx`) is configured in `.mcp.json` but `uvx` is not installed on this machine and the Atlassian OAuth connector is not authorised in this session, so stages use `scripts/jira_cli.py` (Jira REST API, same credentials)
- `git status` app/: clean (store.js unmodified)

| # | Stage | Status | Result / notes |
|---|-------|--------|----------------|
| 1 | Requirements | Done | 2 ACs from live Jira KAN-17 (jira_cli.py, 2026-12-12 11:52Z), 8 open questions answered (Assumed) |
| 2 | Development | Skipped | test-only mode |
| 3 | Test design | Done | 10 rows: TC-22/TC-23 existing+automated, TC-21 baseline, TC-41..47 new (backlog, not automated) |
| 4 | Automation | In progress | |
| 5 | Execution | Not started | |
| 6 | Failure analysis | Not started | |
| 7 | Fix / Defect | Not started | |
| 8 | Reporting | Not started | |

Gates: G1 auto-approved per instructor instruction 2026-12-12 16:58 +05:00 (Q1-Q8 answered by the agent, all labelled Assumed), G2 n/a (test-only), G3 auto-approved per instructor instruction 2026-12-12 17:03 +05:00, G4 pending
Next action: Requirement Agent
Blocked by: none
