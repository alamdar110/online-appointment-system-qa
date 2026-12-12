# KAN-17 / US-12 - Defect draft (TC-22, TC-23)

Gate G4 auto-approved per instructor instruction (2026-12-12T17:00+05:00). Jira creation is covered by the project owner's written authorisation (create Bug in KAN, link to KAN-17, no edits/comments on existing issues).

## Duplicate search (project KAN)

| JQL | Result |
|---|---|
| `project = KAN AND issuetype = Bug ORDER BY key` | 0 matches |
| `project = KAN AND text ~ "double booking"` | 1 match: KAN-17 (Story, Done, "US-12 Prevent double booking of a slot") - the linked story, not a Bug |
| `project = KAN AND text ~ "slot-conflict" OR (project = KAN AND text ~ "DEF-001")` | 1 match: KAN-15 (Epic, "EP-05 Appointment Booking") - not a Bug |

No existing Bug covers this root cause, so one new Bug is created (one Bug for the root cause shared by TC-22 and TC-23).

## Description (first lines, verbatim in the Jira ticket)

DEF-001 was injected deliberately for the fault-injection exercise (fault-injection/remove-slot-conflict-check.patch). It does not exist in the baseline build; the baseline was restored and TC-22/TC-23 pass there.

## Summary

A slot that is already booked can be booked again by a second patient (double booking): the slot-conflict check was removed from `Store.book()` (`app/src/store.js`) in the fault-injected build.

## Environment

- Dockerised Node 20 / Express app, fault-injected build (http://localhost:3300; http://app:3000 inside the workbench)
- Chromium via Playwright for .NET + NUnit (`tests/OAS.E2E`)
- Date: 2026-12-12 (run `kan-17-fault-injected`, 16:56-16:57 +05:00)

## Steps to Reproduce

1. `scripts/fault-inject.sh apply`, then `scripts/reseed.sh`.
2. patient2 books Dr. John Smith 2026-12-13 09:00 (slot `p-1_2026-12-13_0900`) via API (APT-1001).
3. patient1 opens `/confirm?slotId=p-1_2026-12-13_0900`.
4. Press "Confirm booking".
Automated: `TEST_FILTER='FullyQualifiedName~TC22|FullyQualifiedName~TC23' scripts/run-tests.sh kan-17-fault-injected`.

## Expected vs Actual

- Expected: HTTP 409 and alert "This slot is no longer available. Please choose another time."; slot keeps one active appointment. Baseline proof (03-execution.md): patient1 POST -> 201, patient2 POST same slot -> 409 with that exact message.
- Actual (fault build): page "Booking confirmed", "Reference: APT-1002", Dr. John Smith, 2026-12-13 09:00, Booked, no alert. Assertion failures: TC-22 `BookingTests.cs:52` (ToHaveText), TC-23 `BookingTests.cs:69` (ToContainText), both "`<element(s) not found>`" for `GetByRole(AriaRole.Alert)`.
- Limit: two active appointments on the slot is inferred (APT-1002 issued on a booked slot); `CountAppointmentsForSlotAsync == 1` was never reached and DB state was not queried. Traces were not opened. Single run per build.

## Severity / Priority suggestion

Severity Critical, Priority High (double booking breaks the US-12 guarantee). Context: seeded fault in an exercise build, not a defect of the committed baseline.

## Evidence

- `artifacts/KAN-17/screenshots/TC22_ConcurrentBookingOfSameSlotRejected.png`
- `artifacts/KAN-17/screenshots/TC23_DirectConfirmOfBookedSlotRejected.png`
- `reports/kan-17-fault-injected/results.trx`, `report.html`, `artifacts/*.trace.zip`
- `reports/kan-17-baseline-restored/results.trx` (both Passed)
- `artifacts/KAN-17/03-execution.md`, `artifacts/KAN-17/04-failure-analysis.md`
- `fault-injection/remove-slot-conflict-check.patch`

## Links

- Story: KAN-17 (US-12). Tests: TC-22, TC-23.

## Comparison with docs/04-Defect-Log.md

Note: the DEF-001 and DEF-002 text in the Defect Log came from earlier work in this repo (run `run-2-fault-injected`, drafted by an earlier agent and reviewed by the AI assistant), not from this pipeline run. I wrote this draft from the KAN-17 artifacts (03/04) first and compared afterwards.

DEF-001 - agrees: same root cause (guard removed from `Store.book()`), same tests TC-22/TC-23, same expected 409 message, same observed APT-1002 "Booking confirmed", Critical severity, deliberately seeded via the same patch, same failing lines (52, 69). Differs: Defect Log evidence is from `run-2-fault-injected` (40-test suite, date 10 Dec, slot "tomorrow" 2026-12-11); this draft uses the fresh KAN-17 targeted run `kan-17-fault-injected` (2 tests, 2026-12-12, slot 2026-12-13 09:00) with a baseline-restored control run and live API proof. The Defect Log also asserts the slot "now has two Booked appointments" and an admin-dashboard confirmation (step 4); I did not observe either in this run and state it as inferred. The Defect Log calls P1; I suggest priority High (Jira scheme), same intent.

DEF-002 - Confirm button stays enabled after the unavailable-slot warning (Minor / P3, real in baseline, TC-23 only). My analysis (04) reaches the same conclusion from `app/public/confirm.html` and the TC-23 flow, but with the caveat that no screenshot captured the enabled button. It is NOT caused by these failures and NOT filed in Jira here: mentioned as related only.

## Jira result

Duplicate search re-run immediately before creation: 0 Bugs. Created at 2026-12-12T17:00:37+05:00.

- Created Bug: **KAN-33** - https://muhammadalamdarsworkspace-b176b936.atlassian.net/browse/KAN-33
- Type Bug, status To Do, priority High, labels `fault-injection`, `US-12`
- Link: KAN-33 Relates -> KAN-17 (verified via `jira_cli.py get KAN-33`: issuelinks shows Relates out to KAN-17)
- Description starts with the deliberate-injection statement (verified).
- DEF-002: not filed (related only). No existing issue edited, no comments posted.
