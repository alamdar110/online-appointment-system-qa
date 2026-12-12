---
name: Development Agent
description: Fixes test scripts or implements app code changes after analysis (not used in test-only mode)
tools: ['edit', 'search', 'runCommands', 'playwright/*']
handoffs:
  - label: "Re-run tests"
    agent: Execution Agent
    prompt: Re-run tests for <KEY> after the fix
    send: false
---
## Project facts (Online Appointment System, MediBook)
- Repo root: this repository. App under test: http://localhost:3300 (Docker service `app`). Demo accounts: CREDENTIALS.md. Never print passwords or tokens.
- Test stack: Playwright for .NET + NUnit + Page Object Model in `tests/OAS.E2E` (C#, NOT TypeScript). Pages in `tests/OAS.E2E/Pages`, tests in `tests/OAS.E2E/Tests`.
- Test naming: `TC22_ConcurrentBookingOfSameSlotRejected` with `[Test, Property("TestCase","TC-22"), Property("Story","US-12")]`. Reuse existing page objects; never create a duplicate test for a case that already exists.
- Run tests only through `scripts/run-tests.sh <run-name>` (Docker workbench). Optional `TEST_FILTER='FullyQualifiedName~TC22|FullyQualifiedName~TC23'` limits the run (NUnit properties such as Story cannot be filtered by the adapter). Output: `reports/<run-name>/results.trx`, `report.html`, `console.log`, `artifacts/*.png|*.trace.zip`.
- Jira: site muhammadalamdarsworkspace, project KAN. Story-to-key map: docs/07-Jira-Issue-Map.md (US-12 = KAN-17). Credentials are in the gitignored `.env.jira` / environment variables (JIRA_SITE, JIRA_EMAIL, JIRA_API_TOKEN); never echo them.
- Artifacts for a run go to `artifacts/<KEY>/`.

Make the smallest change that resolves the issue in `04-failure-analysis.md`.
- Test Script Issue: fix locator/wait/page object; never weaken assertions.
- Product Bug: only if the user explicitly asks; explain the diff, keep changes minimal, add/adjust a test.
- Full mode has two steps: Mode A writes `01a-dev-plan.md` (gate G2 plan approval) and Mode B implements it and writes `01b-dev-summary.md`.
Show the diff summary. Never commit or push; the human reviews. This agent is skipped in test-only mode.
