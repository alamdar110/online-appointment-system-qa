# Online Appointment System - AI-augmented QA workflow

Final project for *Advance Quality Assurance*. A small **Online Appointment System (MediBook)** is the system under test; around it sits a complete QA workflow: user stories -> test design -> traceability matrix -> Playwright C# automation (Page Object Model) -> MCP agents -> runs and defect log.

See [DEMO.md](DEMO.md) for how to demonstrate each deliverable and [CREDENTIALS.md](CREDENTIALS.md) for logins, links and boot up/down commands.

Everything runs in Docker (built and run from WSL Ubuntu); nothing needs to be installed on the host except Docker.

## Quick start

```bash
git clone https://github.com/alamdar110/online-appointment-system-qa.git
cd online-appointment-system-qa

docker compose up -d --build app            # app on http://localhost:3300
docker compose --profile tools build workbench   # .NET 8 + Playwright + Node + Python toolbox

scripts/run-tests.sh run-1-baseline         # Playwright suite -> reports/run-1-baseline/
scripts/run-both.sh                         # baseline + fault-injected run (Phase 7) end to end
scripts/install-mcp-deps.sh                 # one-time: npm install for the MCP agents (node_modules is not committed)
scripts/mcp.sh selftest                     # MCP agents self-test
scripts/mcp.sh orchestrate all              # agent 1 -> agent 2 chain
scripts/mcp.sh orchestrate analyze reports/run-2-fault-injected/results.trx   # agent 3
scripts/build-all-docs.sh final             # regenerate docx/xlsx deliverables
```

Demo accounts (test data): `patient1@demo.test` / `Passw0rd!`, `dr.smith@demo.test` / `Passw0rd!`, `admin@demo.test` / `Admin#2026`.

## The 8 phases

| Phase | Deliverable | Where |
|---|---|---|
| 1 App skeleton | Node/Express + Bootstrap app: Patient/Doctor/Admin, search by specialty/date, slots, booking, cancel >= 2 h before, admin dashboard | `app/` (unit tests: `app/test`) |
| 2 User stories | 4 themes, 8 epics, 20 stories, Given/When/Then criteria (Word) | `docs/01-User-Stories.docx` |
| 3 Test design | 40 test cases (positive / negative / edge), grouped by epic | `docs/02-Test-Cases.xlsx` / `.md`, source `docs/data/test-cases.json` |
| 4 RTM | Story -> test case matrix with Automated, Baseline Run (Run 1), Fault-injected Run (Run 2), Defect ID (one living document) | `docs/03-RTM.*` |
| 5 Automation | Playwright C# + NUnit, POM with ARIA locators; BasePage + Login, Register, Search, SlotPicker, BookingConfirmation, MyAppointments, AdminDashboard, DoctorSchedule; one test class per epic | `tests/OAS.E2E/` |
| 6 Agent pipeline + MCP helpers | End-to-end Jira -> requirements -> test design -> automation -> execution -> analysis -> defect -> report pipeline (9 agent prompts, run by Claude Code; real run for KAN-17 in `artifacts/KAN-17/`) plus 3 rule-based MCP helper servers | `.github/agents/`, `.claude/agents/`, `artifacts/`, `mcp-agents/` |
| 7 Run and report | Baseline and fault-injected runs: HTML report + TRX | `reports/run-1-baseline/`, `reports/run-2-fault-injected/` |
| 8 Defect log | Reviewed defect reports; RTM updated | `docs/04-Defect-Log.*`, `docs/03-RTM.*` |

Every test case is automated. Pass rates and per-test results: [`docs/05-Automated-Test-Report.html`](docs/05-Automated-Test-Report.html) (generated from the TRX files of both runs).

## Agent pipeline: Jira story to report (Phase 6)

Adapted from the instructor's reference pack (9 agents: orchestrator, requirement, test design, automation, execution, failure analysis, defect, reporting, development). Full description: [docs/08-Agent-Pipeline.md](docs/08-Agent-Pipeline.md).

```
Jira story -> 01 requirements (G1) -> 03 test design (G3) -> automation check -> execution -> failure analysis -> defect (G4) -> report
              artifacts/<KEY>/00-status.md tracks every stage; 01..06 are the stage outputs
```

| What | Where |
|---|---|
| Agent definitions, instructor format (`*.agent.md`) | `.github/agents/` |
| Same bodies with Claude Code frontmatter (name, description, tools) | `.claude/agents/` |
| Result of the real run for **KAN-17 / US-12** | `artifacts/KAN-17/` (`00-status.md`, `01-requirements.md` ... `06-report.md`, `screenshots/`) |
| Jira access for the agents | `mcp-atlassian` in `.mcp.json` (settings from environment variables, no secrets) or `scripts/jira_cli.py` (Jira REST, credentials from the gitignored `.env.jira`) |

How to run it: start Claude Code in the repo root, run `source scripts/jira-env.sh` first if you want the `mcp-atlassian` server (needs `uv`/`uvx`), then ask: *"Act as the Test Orchestrator (.claude/agents/test-orchestrator.md) for KAN-17 in test-only mode."* The orchestrator starts one subagent per stage. Tests are executed with `scripts/run-tests.sh` (Docker workbench); the fault-injected build uses the same patch and mechanism as `scripts/run-both.sh` and is always reverted and reseeded afterwards.

**Honest labels - please read.**
- **Produced by an actual agent run in this repo:** everything in `artifacts/KAN-17/` (2026-12-12). The orchestrator was the main Claude Code session; each stage (requirements, test design, automation check, execution, failure analysis, defect, report) was a separate Claude Code subagent started with the matching agent prompt. Test numbers in the artifacts are parsed from the TRX files; Jira data was fetched live from KAN-17.
- **Prompt-defined, executed by Claude Code:** the `.agent.md` / `.claude/agents` files are prompts, not programs. They run only when Claude Code (or another client that understands them) executes them. Nothing runs them automatically.
- **Gates:** the pipeline defines gates G1-G4 and an `interactive` policy. For the KAN-17 run the instructor allowed `auto` policy, so every gate was auto-approved and recorded as such in `00-status.md`; no human reviewed them. In `auto` mode Jira writes were limited to creating the Bug (KAN-33, linked to KAN-17) and one summary comment on KAN-17.
- **The defect is seeded:** DEF-001 was injected deliberately (`fault-injection/remove-slot-conflict-check.patch`); the Jira Bug says so. The baseline build was restored and reseeded after the run.
- **Jira tool used:** `scripts/jira_cli.py` (REST), because `uvx`/`mcp-atlassian` was not installed on the machine that ran it. The `mcp-atlassian` entry in `.mcp.json` is configured but was not exercised.
- **Not covered:** development (fix) stage skipped (test-only mode); TC-41..47 in `02-test-cases.md` are backlog ideas, not automated.

## MCP helper servers (Phase 6, rule-based)

| Server | Tool | Input -> output |
|---|---|---|
| `test-design-server.js` | `generate_test_cases` | user stories + acceptance criteria -> test cases in the Phase 3 schema |
| `automation-server.js` | `scaffold_test` | a test case + existing page objects (parsed from `tests/OAS.E2E/Pages`) -> draft NUnit test method |
| `defect-analysis-server.js` | `analyze_failure` | failed-test output (message, stack trace, screenshot path) -> draft defect in the Phase 8 schema |

`src/orchestrate.js` is an MCP *client* that launches the three servers over stdio. Two chains are wired:
- stories -> **agent 1** -> test cases -> **agent 2** -> NUnit scaffold drafts (`reports/agents/02-scaffolds/`, *not compiled or run*);
- failed results from the real Playwright run (TRX) -> **agent 3** -> defect drafts (`reports/agents/03-defect-drafts.json`).

Agent 3 consumes the TRX of the real suite, not the scaffolds from agent 2.

**Provenance - please read.**
- The agents are deterministic and rule-based (keyword/heuristic logic, **no LLM API call**), so they run offline and reproducibly. Their output is a *draft*.
- The 40 test cases in `docs/data/test-cases.json` were written by the AI assistant (Claude) in Phase 3, *before* the agents existed. The agent's 57 draft cases (`reports/agents/01-generated-test-cases.json`) are a separate, later rule-based output kept for comparison; they were not used to produce the 40.
- The defect review (merging the agent's 2 drafts into DEF-001, rewriting Actual from the screenshots, adding DEF-002) was done by the AI assistant, not by a human tester. If your course requires human review, do your own pass over `docs/04-Defect-Log.*` and the test cases.
- **Jira:** the 8 epics and 20 stories are in Jira project KAN (map: docs/07-Jira-Issue-Map.md), created with scripts/jira_create.py using an API token kept in the gitignored .env.jira (template .env.jira.example). .mcp.json also registers the Atlassian MCP server (OAuth on first use). docs/06-Jira-Import.csv is a CSV-importer alternative.
- **Use from Claude Code / Claude Desktop:** `.mcp.json` registers the three servers (`oas-test-design`, `oas-automation`, `oas-defect-analysis`). Start Claude Code from the repo root after the one-time setup (`docker compose --profile tools build workbench` and `scripts/install-mcp-deps.sh`); it launches them through Docker, so Node is not needed on the host. This lets an LLM client call the tools, but the tools themselves remain rule-based. `scripts/test-mcp-json.sh` checks the handshake.

## Fault injection (Phase 7)

`fault-injection/remove-slot-conflict-check.patch` removes the slot-conflict check from `Store.book()`. `scripts/fault-inject.sh apply|revert` applies/reverts it and rebuilds the app container. The resulting defect (DEF-001) is therefore a *seeded* defect.

## Layout

```
app/              system under test (Node/Express, Bootstrap, in-memory data, test-support hooks when TEST_SUPPORT=1)
docs/             Word / Excel / Markdown deliverables + docs/data (JSON sources of truth)
tests/OAS.E2E/    Playwright C# + NUnit (Infrastructure, Pages, Tests)
.github/agents/   instructor-format agent definitions (9 files)
.claude/agents/   Claude Code versions of the same agents
artifacts/        outputs of the agent pipeline per Jira key (artifacts/KAN-17)
mcp-agents/       three rule-based MCP helper servers, orchestrator, self-test (no LLM calls)
reports/          HTML + TRX from both runs, failure artifacts, agent outputs
fault-injection/  patch used for Phase 7
scripts/          docker-based helpers (run tests, build docs, fault inject, MCP)
docker/, docker-compose.yml   app image + QA workbench image
```
