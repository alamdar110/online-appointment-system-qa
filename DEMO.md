# How to demonstrate each deliverable

Everything runs from WSL/Docker. Open PowerShell and use the commands as written (they run in WSL). Start with **Boot up**.

```powershell
wsl --cd ~/projects/online-appointment-system-qa -e bash scripts/up.sh      # boot up  -> http://localhost:3300
wsl --cd ~/projects/online-appointment-system-qa -e bash scripts/down.sh    # boot down when finished
```
Login details: `CREDENTIALS.md`.

Suggested order (about 15 minutes): 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8 -> 9.

| # | Deliverable | What to open / run | What to say and point at |
|---|---|---|---|
| 1 | **Phase 1 - App** | Browser: http://localhost:3300. Log in as `patient1@demo.test` / `Passw0rd!`, search Cardiology, open slots, book one, then "My appointments" -> Cancel. Log in as `admin@demo.test` / `Admin#2026` to show the dashboard; `dr.smith@demo.test` shows the doctor schedule. | Three roles; search by specialty/date; open slots; booking with a reference; cancel allowed up to 2 hours before (cancel a slot starting in under 2 h is refused); admin sees all appointments. It is a system under test, not production software. |
| 2 | **Phase 2 - User stories (Word)** | Open `docs/01-User-Stories.docx` | 4 themes, 8 epics, 20 stories, 43 Given/When/Then acceptance criteria. Show one epic -> story -> criteria. |
| 2b | **Jira** | Open https://muhammadalamdarsworkspace-b176b936.atlassian.net/jira/software/projects/KAN/boards/1 (list: `docs/07-Jira-Issue-Map.md`) | Same 8 epics and 20 stories (KAN-1..KAN-28), each with its acceptance criteria, all marked Done. |
| 3 | **Phase 3 - Test cases** | Open `docs/02-Test-Cases.xlsx` (sheet "Test Cases", then "Summary") | 40 cases grouped by epic with the required columns; mix of Positive / Negative / Edge (boundaries: 7 vs 8 characters, 200 vs 201 characters, 119 vs 121 minutes). Every case is automated - last column names the test method. |
| 4 | **Phase 4 - RTM** | Open `docs/03-RTM.xlsx` (single living RTM) | Columns "Baseline Run (Run 1)" and "Fault-injected Run (Run 2)": Run 1 = 40 Pass; Run 2 = 38 Pass, 2 Fail (TC-22: DEF-001, TC-23: DEF-001 and DEF-002). Sheet "Story Coverage" proves every story has tests. |
| 5 | **Phase 5 - Playwright C# POM** | Open `tests/OAS.E2E/Pages/` and `Tests/`. Run live: `wsl --cd ~/projects/online-appointment-system-qa -e bash scripts/run-tests.sh run-3-demo` (about 1 min, needs app up) | BasePage + page class per screen with ARIA locators (`GetByRole`, `GetByLabel`); one test class per epic; tests only talk to pages, never raw selectors. The console shows 40 passed. |
| 6a | **Phase 6 - Agent pipeline (Jira to report)** | Open `artifacts/KAN-17/00-status.md`, then `01-requirements.md` ... `06-report.md`, `screenshots/`; agent prompts in `.github/agents/` and `.claude/agents/`; Jira bug KAN-33 (linked to KAN-17) | Real end-to-end run for story KAN-17 (US-12): requirements from live Jira, test cases (TC-22/TC-23 reused, no duplicates), execution on the fault-injected build (2 of 2 fail), baseline restored and re-run (2 of 2 pass, full suite 40/40), failure analysis (Product Bug, evidence shown), defect KAN-33 and one Jira comment. Be upfront: the agents are prompts executed by Claude Code (main session = orchestrator, one subagent per stage), gates were auto-approved per instructor instruction, DEF-001 was injected on purpose. How to rerun: `README.md` section "Agent pipeline", details `docs/08-Agent-Pipeline.md`. |
| 6b | **Phase 6 - MCP helper servers** | `wsl --cd ~/projects/online-appointment-system-qa -e bash scripts/mcp.sh selftest` then show `mcp-agents/src/` and `reports/agents/` | Three MCP servers (`generate_test_cases`, `scaffold_test`, `analyze_failure`) and an orchestrator that chains them: stories -> test cases -> NUnit scaffolds; failed TRX -> defect draft. Be upfront: the agents are rule-based (no LLM calls); `.mcp.json` lets Claude call them as tools. |
| 7 | **Phase 7 - Runs and reports** | Open `docs/05-Automated-Test-Report.html`, then `reports/run-1-baseline/report.html` and `reports/run-2-fault-injected/report.html` | Run 1: 40/40 passed. Then the slot-conflict check was removed on purpose (`fault-injection/remove-slot-conflict-check.patch`); Run 2: 38/40, TC-22 and TC-23 fail. Show the failure screenshot in `reports/run-2-fault-injected/artifacts/` (booking confirmed for an already-booked slot). To re-run the whole thing: `wsl --cd ~/projects/online-appointment-system-qa -e bash scripts/run-both.sh` (about 3 min). |
| 8 | **Phase 8 - Defect log** | Open `docs/04-Defect-Log.xlsx` (or `.md`) and `reports/agents/03-defect-drafts.json` | Agent drafted 2 defects from the failing run; they were reviewed and merged into DEF-001 (Critical, P1: double booking) plus DEF-002 (button stays enabled). Show the "review notes" column. DEF-001 is a seeded defect; say so. |
| 9 | **Repository** | https://github.com/alamdar110/online-appointment-system-qa | All source, docs, reports, scripts; `README.md` explains the layout. |

## If something goes wrong
- App not reachable: run the boot-up command again; check `docker ps`.
- Suite fails on a fresh machine: `docker compose --profile tools build workbench` and `scripts/install-mcp-deps.sh` once.
- Want a clean slate: boot down, boot up (data is in memory).
