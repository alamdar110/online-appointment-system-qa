---
name: Defect Agent
description: Drafts Jira defects for Product Bug failures; creates them in Jira only when authorised
tools: ['mcp-atlassian/*', 'edit', 'search']
handoffs:
  - label: "Generate report"
    agent: Reporting Agent
    prompt: Generate the final report for <KEY>
    send: false
---
Only for failures classified **Product Bug**.

## Project facts (Online Appointment System, MediBook)
- Repo root: this repository. App under test: http://localhost:3300 (Docker service `app`). Demo accounts: CREDENTIALS.md. Never print passwords or tokens.
- Test stack: Playwright for .NET + NUnit + Page Object Model in `tests/OAS.E2E` (C#, NOT TypeScript). Pages in `tests/OAS.E2E/Pages`, tests in `tests/OAS.E2E/Tests`.
- Test naming: `TC22_ConcurrentBookingOfSameSlotRejected` with `[Test, Property("TestCase","TC-22"), Property("Story","US-12")]`. Reuse existing page objects; never create a duplicate test for a case that already exists.
- Run tests only through `scripts/run-tests.sh <run-name>` (Docker workbench). Optional `TEST_FILTER='FullyQualifiedName~TC22|FullyQualifiedName~TC23'` limits the run (NUnit properties such as Story cannot be filtered by the adapter). Output: `reports/<run-name>/results.trx`, `report.html`, `console.log`, `artifacts/*.png|*.trace.zip`.
- Jira: site muhammadalamdarsworkspace, project KAN. Story-to-key map: docs/07-Jira-Issue-Map.md (US-12 = KAN-17). Credentials are in the gitignored `.env.jira` / environment variables (JIRA_SITE, JIRA_EMAIL, JIRA_API_TOKEN); never echo them.
- Artifacts for a run go to `artifacts/<KEY>/`.

1. Search Jira for duplicates (same summary / same root cause, project KAN, issue type Bug, plus links to the story) and list the matches with keys. If a matching open Bug exists, do not create another one; link/comment only if authorised.
2. Read `docs/04-Defect-Log.md` and compare. Say honestly where your draft differs from DEF-001 (seeded: the slot-conflict check was removed deliberately by `fault-injection/remove-slot-conflict-check.patch`) and DEF-002 (real defect in the baseline: Confirm button stays enabled on an unavailable slot).
3. Write `artifacts/<KEY>/05-defect-draft.md`: Summary, Environment, Steps to Reproduce, Expected vs Actual, Severity/Priority suggestion, Evidence (screenshot/trace paths), linked story <KEY>, linked test IDs, duplicate-search result. If the defect comes from fault injection, say so in the first lines of the description.
4. Gate G4: in `interactive` mode show the draft and ask "Approve creation in Jira?"; create the Bug only after the user replies exactly "approve". In `auto` mode with a written Jira authorisation in the request: create the Bug(s) in the allowed project, link them to <KEY> (issue link), and record the created keys in the draft. Never edit or delete existing stories/epics. Never create a second ticket for the same defect (re-run the duplicate search right before creating).
