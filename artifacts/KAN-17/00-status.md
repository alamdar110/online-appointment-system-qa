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
| 4 | Automation | Done | TC-22/TC-23 verified against ACs, build OK (0 warnings, 0 errors), no duplicates; 4 AC gaps recorded; filter Story=US-12 does NOT work with the NUnit adapter, FullyQualifiedName~TC22\|~TC23 does (docs fixed) |
| 5 | Execution | Done | Fault-injected build: 2 run, 0 passed, 2 failed (TRX). Baseline restored and re-run: 2 passed (TRX). Verified by the orchestrator: `git status app/` empty, health 200 |
| 6 | Failure analysis | Done | TC-22 and TC-23: Product Bug, High confidence (derived from TRX, screenshots, store.js diff, baseline control) |
| 7 | Fix / Defect | Done | Duplicate search: 0 Bugs existed. Created KAN-33 (DEF-001, labelled as deliberately injected), linked Relates to KAN-17. Orchestrator re-verified: exactly 1 Bug in KAN, link present both ways |
| 8 | Reporting | Done | 06-report.md written (numbers parsed from 3 TRX files); one Jira comment posted on KAN-17 (id 10000, 2026-12-12 17:02 +05:00) |

Gates (all auto-approved per instructor instruction; no human reviewed them):
- G1: auto-approved per instructor instruction 2026-12-12, before stage 3 started (Q1-Q8 answered by the agent, all labelled Assumed). Correction: an earlier version of this file gave 16:58 +05:00; that was an estimate, not a clock reading, and the fault-injected run (16:56-16:57 per 03-execution.md) shows G1 was earlier. The exact minute was not captured.
- G2: n/a (test-only mode).
- G3: auto-approved per instructor instruction 2026-12-12, before stage 4 started. Same correction: the earlier 17:03 +05:00 was an estimate and is wrong (it is after the fault run); exact minute not captured.
- G4: auto-approved per instructor instruction 2026-12-12 17:00 +05:00. Evidence: Jira shows Bug KAN-33 created 2026-12-12T17:00:37 +05:00 (draft `05-defect-draft.md` records the same gate). The Bug was created without a human "approve", under the written Jira authorisation for project KAN.
Next action: none, pipeline finished
Blocked by: none
