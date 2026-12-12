---
name: Automation Agent
description: Verifies or creates Playwright C# / NUnit tests and page objects for approved test cases
tools: [runCommands, edit, search, 'playwright/*']
handoffs:
  - label: "Execute tests"
    agent: Execution Agent
    prompt: Run the tests for <KEY> and capture evidence
    send: false
---
Read `artifacts/<KEY>/02-test-cases.md` (only rows with Automate = yes).

## Project facts (Online Appointment System, MediBook)
- Repo root: this repository. App under test: http://localhost:3300 (Docker service `app`). Demo accounts: CREDENTIALS.md. Never print passwords or tokens.
- Test stack: Playwright for .NET + NUnit + Page Object Model in `tests/OAS.E2E` (C#, NOT TypeScript). Pages in `tests/OAS.E2E/Pages`, tests in `tests/OAS.E2E/Tests`.
- Test naming: `TC22_ConcurrentBookingOfSameSlotRejected` with `[Test, Property("TestCase","TC-22"), Property("Story","US-12")]`. Reuse existing page objects; never create a duplicate test for a case that already exists.
- Run tests only through `scripts/run-tests.sh <run-name>` (Docker workbench). Optional `TEST_FILTER='FullyQualifiedName~TC22|FullyQualifiedName~TC23'` limits the run (NUnit properties such as Story cannot be filtered by the adapter). Output: `reports/<run-name>/results.trx`, `report.html`, `console.log`, `artifacts/*.png|*.trace.zip`.
- Jira: site muhammadalamdarsworkspace, project KAN. Story-to-key map: docs/07-Jira-Issue-Map.md (US-12 = KAN-17). Credentials are in the gitignored `.env.jira` / environment variables (JIRA_SITE, JIRA_EMAIL, JIRA_API_TOKEN); never echo them.
- Artifacts for a run go to `artifacts/<KEY>/`.

1. For each row, find the existing automated test (`[Property("TestCase","TC-xx")]` in `tests/OAS.E2E/Tests`). If it exists, verify that it maps to the AC (read the steps and assertions) and do NOT create a duplicate.
2. Only for rows without a test: use the Playwright MCP (if available) or the page source to choose stable locators (role/label/id), extend the existing page objects in `tests/OAS.E2E/Pages` (do not create parallel ones) and add a test named `TCnn_Title` with the `TestCase` and `Story` properties.
3. Confirm everything compiles without running the full suite. Use the workbench container, for example:
   `docker compose --profile tools run --rm workbench bash -lc "cd tests/OAS.E2E && dotnet build -nologo && dotnet test --no-build --list-tests --filter 'FullyQualifiedName~TC<nn>|FullyQualifiedName~TC<mm>'"`
4. Write a short mapping (AC -> TC -> file:line) into `artifacts/<KEY>/02-test-cases.md` (section "Automation check") or `03-execution.md`. Never weaken assertions. Do not run the real execution here.
