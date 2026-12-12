# KAN-17 / US-12 - Test report (Reporting Agent)

## 1. Executive summary
- Scope: KAN-17 "US-12 Prevent double booking of a slot" (AC-1, AC-2), test cases TC-22 and TC-23 (plus TC-21 as positive baseline), run as a fault-injection exercise.
- Build / URL: Online Appointment System (MediBook), Dockerised Node app at http://localhost:3300 (http://app:3000 inside the workbench). Two builds: fault-injected (slot-conflict check removed from `Store.book()` in `app/src/store.js` via `fault-injection/remove-slot-conflict-check.patch`) and the restored baseline.
- Date: 2026-12-12 (runs 16:56-17:03 +05:00).
- Verdict: **Fault-injected build: FAIL (TC-22, TC-23 both fail, product bug KAN-33). Baseline build: PASS (targeted 2/2, full suite 40/40).** The tests detect the injected double-booking fault and pass on the correct build. DEF-001 is a deliberately injected fault, not a defect of the committed baseline.

## 2. Results (numbers parsed from the TRX files by a script, Python ElementTree parse of `UnitTestResult` and `Counters`)
| Run | Build | Total | Executed | Passed | Failed | Skipped | Pass rate |
|-----|-------|-------|----------|--------|--------|---------|-----------|
| kan-17-fault-injected | fault-injected | 2 | 2 | 0 | 2 | 0 | 0% |
| kan-17-baseline-restored | baseline (restored) | 2 | 2 | 2 | 0 | 0 | 100% |
| kan-17-baseline-full | baseline (restored), full suite | 40 | 40 | 40 | 0 | 0 | 100% |

Per-test (TRX): fault-injected TC22 Failed 00:00:08.50, TC23 Failed 00:00:06.48; baseline-restored TC22 Passed 00:00:02.14, TC23 Passed 00:00:00.70; in the full baseline suite TC22 Passed (0.77 s) and TC23 Passed (0.65 s). Per-result counts in each TRX matched its Counters element.
App unit tests (`node --test app/test/store.test.js`): 9 pass, 0 fail, as measured by the orchestrator (I did not re-run these; my grep of the node output printed nothing, so this number is not independently re-parsed by me).

## 3. Traceability matrix
Test file: `tests/OAS.E2E/Tests/BookingTests.cs` (TC22 method at line 39, TC23 at line 58, TC21 at line 13).

| AC | TC | Script (file:line) | Assertion that decides | Fault build | Baseline (targeted / full) | Defect |
|----|----|--------------------|------------------------|-------------|----------------------------|--------|
| AC-1 | TC-22 | BookingTests.cs:39 (`TC22_ConcurrentBookingOfSameSlotRejected`); failing assertion :52; count check :54 | alert text equals "This slot is no longer available. Please choose another time."; no "Booking confirmed"; 1 active appointment | FAIL (line 52, alert not found) | PASS / PASS | KAN-33 |
| AC-2 | TC-23 | BookingTests.cs:58 (`TC23_DirectConfirmOfBookedSlotRejected`); on-load alert :66 (passed on fault build); failing assertion :69; count :71 | warning on load, rejection on confirm, 1 active appointment | FAIL (line 69, alert not found) | PASS / PASS | KAN-33 |
| AC-1/AC-2 baseline | TC-21 | BookingTests.cs:13 (`TC21_PatientBooksOpenSlotAndSeesConfirmation`) | free slot is bookable | not run in targeted runs | not run targeted / PASS in full suite (40/40) | - |
| AC-1 | TC-41..TC-47 | none | backlog | not run | not run | - |

(TC-21 and TC-41..TC-47 are not in the executed 2-test runs. TC-21 is covered only by the 40/40 full-suite run, and I did not extract its individual row beyond the 40/40 total.)

## 4. Failures by category (from 04-failure-analysis.md)
| Category | Count | Detail |
|----------|-------|--------|
| Product Bug | 2 | TC-22 and TC-23 on the fault-injected build, High confidence, single root cause in `Store.book()` (slot-conflict check removed). Defect KAN-33. |
| Test Script Issue, Test Data, Environment, Requirement Mismatch, Flaky | 0 | Each ruled out in 04 (same tests pass on the baseline, same slot/data/reseed, no infra errors, deterministic split). |

## 5. Open defects
- KAN-33 (DEF-001), Bug, To Do, priority High, labels fault-injection / US-12, Relates to KAN-17. Created 2026-12-12T17:00:37+05:00. Description starts with the statement that the fault was injected deliberately. Source of truth: Jira.
- DEF-002 (Confirm button remains enabled after the unavailable-slot warning in `app/public/confirm.html`, minor/P3, present in baseline): NOT filed in Jira; related observation only, supported by page source, not by a screenshot.

## 6. Open questions (assumptions from 01-requirements.md, all "Assumed", gate G1 auto)
Q1 exact message wording (full text "...Please choose another time."; TC-23 asserts substring); Q2 "no second appointment" = exactly one Booked appointment for the slot; Q3 rejection is HTTP 409; Q4 cancelled booking frees the slot; Q5 warning shows on page load for a taken slot; Q6 true simultaneous submission out of scope; Q7 US-12 is separate from US-13 patient-clash; Q8 same-patient reconfirm out of AC. None confirmed by a product owner.

## 7. Risks and AC gaps (02-test-cases.md, Automation check)
1. AC-1 is simulated: P2 books via API while P1 sits on the page, not two real browser sessions.
2. AC-1 "no second appointment": count == 1 does not prove the one appointment belongs to P2, and P1's My Appointments is not checked (TC-41 backlog). On the fault build this assertion was never reached.
3. AC-2 "warning" vs "rejection" use the same `role=alert` locator and phrase, so the test cannot tell them apart; line 69 could be the on-load alert and the real rejection proof is lines 70-71 (no confirmation heading, count 1).
4. TC-22 asserts the exact full text (line 52) while TC-23 uses a substring (Q1 assumed wording).
Other risks: `TEST_FILTER=Story=US-12` does not work with the NUnit adapter (it listed all 40); use `FullyQualifiedName~TC22|FullyQualifiedName~TC23`. Tests TC-22/TC-23 share one slot and rely on a reseed per run. Two active appointments on the fault build is inferred from APT-1002 being issued on a booked slot, not observed in data. Playwright traces were not opened.

## 8. Evidence (paths in the repo)
- Screenshots (fault build failures): `artifacts/KAN-17/screenshots/TC22_ConcurrentBookingOfSameSlotRejected.png`, `.../TC23_DirectConfirmOfBookedSlotRejected.png` (plus `.trace.zip` alongside); dir `artifacts/KAN-17/screenshots/`.
- Reports: `reports/kan-17-fault-injected/` (results.trx, report.html, console.log, artifacts/), `reports/kan-17-baseline-restored/`, `reports/kan-17-baseline-full/`.
- HTML reports: `reports/kan-17-fault-injected/report.html`, `reports/kan-17-baseline-restored/report.html`, `reports/kan-17-baseline-full/report.html`.
- Stage artifacts: `artifacts/KAN-17/01-requirements.md` .. `05-defect-draft.md`, `00-status.md`. Fault patch: `fault-injection/remove-slot-conflict-check.patch`.

## 9. Proof the baseline build was restored (quoted from 03-execution.md, STEP5)
```
git status --short app/ :
(end)
git diff --stat app/src/store.js :
(end)
grep -n 'no longer available' app/src/store.js :
189:      throw new AppError(409, 'This slot is no longer available. Please choose another time.');
book as patient1: ... HTTP 201
book as patient2 (same slot): {"error":"This slot is no longer available. Please choose another time."}
HTTP 409
```
Plus: restored-build targeted run 2/2 passed, and the full suite 40/40 passed (kan-17-baseline-full, parsed above).

## 10. Jira comment on KAN-17 (written authorisation from the project owner)
Exactly one summary comment posted via `scripts/jira_cli.py comment KAN-17 --body-file ...`: comment id 10000, created 2026-12-12T17:02:21+0500, author Muhammad Alamdar Mehdi. Before posting, KAN-17 had no comments; after posting, `get KAN-17` shows exactly one comment. No other issue touched, no edits, no transitions. The comment states the fault-run result, 40/40 baseline, KAN-33 link, and that DEF-001 was injected deliberately and the baseline restored.

## 11. Honest limits
- Jira read/write used the REST helper `scripts/jira_cli.py` because `uvx` / mcp-atlassian was not available here (and the Atlassian OAuth connector was not authorised).
- The pipeline was executed by Claude Code: the main session as orchestrator plus one subagent per stage using the prompts in `.claude/agents`. Gates (G1, G3, G4) were auto-approved per instructor instruction, not by a human reviewer; all open-question answers are assumptions.
- DEF-001 was injected deliberately via a patch; it is not a naturally occurring regression.
- TC-41..TC-47 are backlog / design only, not automated; the suite stays at 40 TCs.
- One run per build, no repeats; flakiness is ruled out only by the clean fail/pass split and the code-level cause.
- Trace files were not opened; fault-build DB state was not queried; the 9/9 app unit test result is the orchestrator's measurement, not re-run by me.
