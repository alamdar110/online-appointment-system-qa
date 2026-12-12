# 08 - Agent pipeline (Jira story to report)

This document describes the pipeline that was adapted from the instructor's reference pack (`Agents.zip`, 9 agent files) to this project, how to run it, and what was really executed.

## Pipeline

| # | Stage | Agent file (`.github/agents/`) | Claude Code agent (`.claude/agents/`) | Artifact in `artifacts/<KEY>/` | Gate |
|---|---|---|---|---|---|
| 0 | Orchestration, status | `0-orchestrator.agent.md` | `test-orchestrator.md` | `00-status.md` | - |
| 1 | Requirements | `1-requirement.agent.md` | `requirement-agent.md` | `01-requirements.md` | G1 open questions |
| 2 | Development (full mode only) | `8-development.agent.md` | `development-agent.md` | `01a-dev-plan.md`, `01b-dev-summary.md` | G2 plan approval |
| 3 | Test design | `2-test-design.agent.md` | `test-design-agent.md` | `02-test-cases.md` | G3 test case review |
| 4 | Automation | `3-automation.agent.md` | `automation-agent.md` | tests under `tests/OAS.E2E` (+ "Automation check" in `02`) | - |
| 5 | Execution | `4-execution.agent.md` | `execution-agent.md` | `03-execution.md`, `screenshots/` | - |
| 6 | Failure analysis | `5-failure-analysis.agent.md` | `failure-analysis-agent.md` | `04-failure-analysis.md` | - |
| 7 | Defect | `6-defect.agent.md` | `defect-agent.md` | `05-defect-draft.md` | G4 defect approval |
| 8 | Reporting | `7-reporting.agent.md` | `reporting-agent.md` | `06-report.md` | - |

Orchestrator rules kept from the reference: gates G1-G4, a status file updated after every stage, artifact checks with one retry, a limit of 3 runs per stage, and "never write to Jira without the explicit word `approve`" (default `interactive` policy).

## What was adapted for this project

- Stack: Playwright C# + NUnit + Page Object Model in `tests/OAS.E2E` (the reference used TypeScript). The automation agent reuses existing page objects and the naming `TC22_...` with `Property("TestCase")` / `Property("Story")`, and never creates duplicates.
- Execution: `scripts/run-tests.sh <run-name>` (Docker workbench) writes TRX + HTML + screenshots/traces to `reports/<run-name>/`. New optional `TEST_FILTER` (e.g. `'FullyQualifiedName~TC22|FullyQualifiedName~TC23'`; filtering on NUnit properties such as `Story` does **not** work with the adapter, it selects all 40 tests).
- Fault injection: same mechanism as `scripts/run-both.sh` (`scripts/fault-inject.sh apply|revert`). The execution agent must always revert, reseed (`scripts/reseed.sh`) and show proof.
- App: http://localhost:3300, accounts in `CREDENTIALS.md` (never printed).
- Jira: site `muhammadalamdarsworkspace`, project KAN (`docs/07-Jira-Issue-Map.md`). Credentials only from the gitignored `.env.jira` / environment variables.
- `.mcp.json`: new `mcp-atlassian` entry (`uvx mcp-atlassian`) reading `JIRA_URL`, `JIRA_USERNAME`, `JIRA_API_TOKEN` from the environment (`source scripts/jira-env.sh`). The instructor's own `.mcp.json` (someone else's Jira URL and e-mail) was not copied. `scripts/jira_cli.py` is a REST fallback with deliberately narrow write commands (create Bug, link, comment; no edit/delete).
- New: gate policy `auto`. Allowed only when the request says in words that gates are auto-approved; every gate is still written to `00-status.md`.

## How to run

1. App up and reseeded: `scripts/up.sh && scripts/reseed.sh`.
2. `source scripts/jira-env.sh` (optional, for the `mcp-atlassian` server; needs `uv`/`uvx`).
3. Start Claude Code in the repo root and ask: *Act as the Test Orchestrator (`.claude/agents/test-orchestrator.md`) for KAN-17 in test-only mode.* The main session plays orchestrator (Claude Code subagents cannot start subagents) and starts one subagent per stage using that stage's agent file as its prompt.
4. `app/src/store.js` must have no uncommitted changes before execution (fault injection reverts it).

## What was really run (KAN-17, 2026-12-12)

- Orchestrator: the main Claude Code session; stages 1, 3, 4, 5, 6, 7, 8: one Claude Code subagent each (7 subagent runs). Development (stage 2) skipped (test-only).
- Requirements came from the live Jira issue via `scripts/jira_cli.py` (REST) because `uvx` was not installed here and the Atlassian OAuth connector was not authorised. The `mcp-atlassian` entry is configured but was not exercised.
- Gates G1, G3, G4 were auto-approved per the instructor's instruction; this is recorded in `artifacts/KAN-17/00-status.md`. No human reviewed them.
- Test results: TC-22 and TC-23 failed on the fault-injected build and passed on the restored baseline; the full baseline suite passed 40/40 after the restore (numbers parsed from TRX, see `03-execution.md` and `06-report.md`).
- Failure analysis classified both as Product Bug (evidence in `04-failure-analysis.md`).
- Jira writes (authorised for project KAN): one Bug, KAN-33 (DEF-001, states it was injected deliberately), linked to KAN-17; one summary comment on KAN-17. No existing issue was edited.
- DEF-001 is a **seeded** defect. DEF-002 (button stays enabled) is real, was **not** filed in Jira by this run.
- Differences to `docs/04-Defect-Log.md` are listed in `05-defect-draft.md`.

## Relation to the older MCP servers

`mcp-agents/` (three Node MCP servers) stays as small rule-based helpers: no LLM calls, no Jira connection. They are not the pipeline; the pipeline above is.
