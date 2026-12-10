# Online Appointment System - AI-augmented QA workflow

Final project for *Advance Quality Assurance*. A small **Online Appointment System (MediBook)** is the system under test; around it sits a complete QA workflow: user stories -> test design -> traceability matrix -> Playwright C# automation (Page Object Model) -> MCP agents -> runs and defect log.

Everything runs in Docker (built and run from WSL Ubuntu); nothing needs to be installed on the host except Docker.

## Quick start

```bash
git clone https://github.com/alamdar110/online-appointment-system-qa.git
cd online-appointment-system-qa

docker compose up -d --build app            # app on http://localhost:3300
docker compose --profile tools build workbench   # .NET 8 + Playwright + Node + Python toolbox

scripts/run-tests.sh run-1-baseline         # Playwright suite -> reports/run-1-baseline/
scripts/run-both.sh                         # baseline + fault-injected run (Phase 7) end to end
scripts/mcp.sh selftest                     # MCP agents self-test
scripts/mcp.sh orchestrate all              # agent 1 -> agent 2 chain
scripts/mcp.sh orchestrate analyze reports/run-2-fault-injected/results.trx   # agent 3
scripts/build-all-docs.sh final             # regenerate docx/xlsx deliverables
```

Demo accounts (test data): `patient1@demo.test` / `Passw0rd!`, `dr.smith@demo.test` / `Passw0rd!`, `admin@demo.test` / `Admin#2026`.

## The 8 phases

| Phase | Deliverable | Where |
|---|---|---|
| 1 App skeleton | Node/Express + Bootstrap app: Patient/Provider/Admin, search by specialty/date, slots, booking, cancel >= 2 h before, admin dashboard | `app/` (unit tests: `app/test`) |
| 2 User stories | 4 themes, 8 epics, 20 stories, Given/When/Then criteria (Word) | `docs/01-User-Stories.docx` |
| 3 Test design | 40 test cases (positive / negative / edge), grouped by epic | `docs/02-Test-Cases.xlsx` / `.md`, source `docs/data/test-cases.json` |
| 4 RTM | Story -> test case matrix with Automated, Status, Defect ID | `docs/03-RTM-pre-execution.*` (Status/Defect blank), final `docs/03-RTM.*` |
| 5 Automation | Playwright C# + NUnit, POM with ARIA locators; BasePage + Login, Register, Search, SlotPicker, BookingConfirmation, MyAppointments, AdminDashboard, ProviderSchedule; one test class per epic | `tests/OAS.E2E/` |
| 6 MCP agents | 3 MCP servers + orchestrator | `mcp-agents/` |
| 7 Run and report | Baseline and fault-injected runs: HTML report + TRX | `reports/run-1-baseline/`, `reports/run-2-fault-injected/` |
| 8 Defect log | Reviewed defect reports; RTM updated | `docs/04-Defect-Log.*`, `docs/03-RTM.*` |

Automated vs manual and pass rates: [`docs/05-Automation-Coverage-and-Run-Summary.md`](docs/05-Automation-Coverage-and-Run-Summary.md).

## MCP agents (Phase 6)

| Server | Tool | Input -> output |
|---|---|---|
| `test-design-server.js` | `generate_test_cases` | user stories + acceptance criteria -> test cases in the Phase 3 schema |
| `automation-server.js` | `scaffold_test` | a test case + existing page objects (parsed from `tests/OAS.E2E/Pages`) -> draft NUnit test method |
| `defect-analysis-server.js` | `analyze_failure` | failed-test output (message, stack trace, screenshot path) -> draft defect in the Phase 8 schema |

`src/orchestrate.js` is an MCP *client* that launches the three servers over stdio and chains them: stories -> **agent 1** -> test cases -> **agent 2** -> scaffolds; failed TRX results -> **agent 3** -> defect drafts (`reports/agents/`).

**Important:** the agents are deterministic and rule-based (keyword/heuristic logic, no LLM API call), so they run offline and reproducibly. Their output is a *draft*. The curated test cases in `docs/data/test-cases.json` and the final defect log were reviewed and corrected by a human (the agent produced 57 draft cases vs the 40 curated; its 2 defect drafts became 1 merged defect plus 1 reviewer-found issue). To use them from an MCP client, point it at e.g. `node mcp-agents/src/test-design-server.js` (stdio).

## Fault injection (Phase 7)

`fault-injection/remove-slot-conflict-check.patch` removes the slot-conflict check from `Store.book()`. `scripts/fault-inject.sh apply|revert` applies/reverts it and rebuilds the app container. The resulting defect (DEF-001) is therefore a *seeded* defect.

## Layout

```
app/              system under test (Node/Express, Bootstrap, in-memory data, test-support hooks when TEST_SUPPORT=1)
docs/             Word / Excel / Markdown deliverables + docs/data (JSON sources of truth)
tests/OAS.E2E/    Playwright C# + NUnit (Infrastructure, Pages, Tests)
mcp-agents/       three MCP servers, orchestrator, self-test
reports/          HTML + TRX from both runs, failure artifacts, agent outputs
fault-injection/  patch used for Phase 7
scripts/          docker-based helpers (run tests, build docs, fault inject, MCP)
docker/, docker-compose.yml   app image + QA workbench image
```
