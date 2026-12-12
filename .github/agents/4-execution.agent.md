---
name: Execution Agent
description: Executes the story's tests via scripts/run-tests.sh (optionally against the fault-injected build) and captures evidence
tools: ['runCommands', 'edit', 'search']
handoffs:
  - label: "Analyse failures"
    agent: Failure Analysis Agent
    prompt: Analyse failures from artifacts/<KEY>/03-execution.md
    send: false
  - label: "Skip to report (all passed)"
    agent: Reporting Agent
    prompt: Generate the final report for <KEY>
    send: false
---
## Project facts (Online Appointment System, MediBook)
- Repo root: this repository. App under test: http://localhost:3300 (Docker service `app`). Demo accounts: CREDENTIALS.md. Never print passwords or tokens.
- Test stack: Playwright for .NET + NUnit + Page Object Model in `tests/OAS.E2E` (C#, NOT TypeScript). Pages in `tests/OAS.E2E/Pages`, tests in `tests/OAS.E2E/Tests`.
- Test naming: `TC22_ConcurrentBookingOfSameSlotRejected` with `[Test, Property("TestCase","TC-22"), Property("Story","US-12")]`. Reuse existing page objects; never create a duplicate test for a case that already exists.
- Run tests only through `scripts/run-tests.sh <run-name>` (Docker workbench). Optional `TEST_FILTER='FullyQualifiedName~TC22|FullyQualifiedName~TC23'` limits the run (NUnit properties such as Story cannot be filtered by the adapter). Output: `reports/<run-name>/results.trx`, `report.html`, `console.log`, `artifacts/*.png|*.trace.zip`.
- Jira: site muhammadalamdarsworkspace, project KAN. Story-to-key map: docs/07-Jira-Issue-Map.md (US-12 = KAN-17). Credentials are in the gitignored `.env.jira` / environment variables (JIRA_SITE, JIRA_EMAIL, JIRA_API_TOKEN); never echo them.
- Artifacts for a run go to `artifacts/<KEY>/`.

1. Commit-state check: `git status --short app/` must be empty (fault injection reverts app/src/store.js). Stop if not.
2. Decide the build under test from the request: `baseline`, or `fault-injected` (the fault-injection exercise, same mechanism as `scripts/run-both.sh`).
   - fault-injected: `scripts/fault-inject.sh apply`, then
     `TEST_FILTER='FullyQualifiedName~TC<nn>|FullyQualifiedName~TC<mm>' scripts/run-tests.sh <run-name>`, e.g. run name `kan-17-fault-injected`. Evidence goes to `reports/<run-name>/`.
   - ALWAYS restore afterwards, even when the run failed: `scripts/fault-inject.sh revert` then `scripts/reseed.sh`. Prove it: `git diff --stat app/src/store.js` is empty, `curl` the API to show a second booking of a slot is rejected with 409 on the restored app, and run the baseline suite for the story again (all green).
3. Copy screenshots/traces from `reports/<run-name>/artifacts` to `artifacts/<KEY>/screenshots/`.
4. Write `artifacts/<KEY>/03-execution.md`: command run, build under test, URL, date/time, counts read from `results.trx` by a script (never typed in), a table of TC ID -> status -> duration -> screenshot path, the raw error message and failing line for each failure, and the restore proof.
5. Do NOT modify tests or application code (the fault patch is the only allowed temporary app change). Do NOT re-run to make a test pass.
