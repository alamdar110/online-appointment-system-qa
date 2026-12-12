# KAN-17 / US-12 - Test cases

Source: `artifacts/KAN-17/01-requirements.md`. Existing suite checked: `docs/data/test-cases.json` (TC-01..TC-40, highest = TC-40; US-12 owns TC-22 and TC-23), `tests/OAS.E2E/Tests/BookingTests.cs`, page objects `BookingConfirmationPage`, `SlotPickerPage`. Suite stays fixed at 40 TCs: new cases below are design-only backlog (they are outside the two AC texts or need data the suite does not set up) and are NOT implemented.

Common data: Patient 1 / Patient 2 demo accounts (CREDENTIALS.md); slot = Dr. John Smith, Day(1), 09:00 (`Doctors.SlotId`); fresh seed per run (`scripts/up.sh`). Message M = "This slot is no longer available. Please choose another time."

| TC ID | AC ref | Title | Type | Preconditions | Steps | Expected | Priority | Automate? | Existing automated test |
|-------|--------|-------|------|---------------|-------|----------|----------|-----------|-------------------------|
| TC-22 | AC-1 | Second patient confirming a slot just taken by another patient is rejected | negative | Fresh seed; slot 09:00 open; Patient 1 logged in | 1. P1 opens confirmation page for the slot (no error shown, details show 09:00). 2. P2 books the same slot via API. 3. P1 presses Confirm booking. | P1 sees M in the error alert; no "Booking confirmed" heading; exactly 1 active appointment for the slot. | Critical | Yes (done) | `BookingTests.TC22_ConcurrentBookingOfSameSlotRejected` |
| TC-23 | AC-2 | Opening the confirmation page of an already booked slot warns and rejects confirm | negative | Fresh seed; P2 has booked the slot (API); P1 logged in | 1. P1 opens `/confirm?slotId=<booked slot>`. 2. Observe warning. 3. Press Confirm booking. | Warning containing "This slot is no longer available" on load; after confirm the error is shown again, no "Booking confirmed", still exactly 1 active appointment for the slot. | High | Yes (done) | `BookingTests.TC23_DirectConfirmOfBookedSlotRejected` |
| TC-21 | AC-1, AC-2 (positive baseline, owned by US-11) | Patient books an open slot and sees confirmation | positive | Fresh seed; slot 11:00 open; P1 logged in | Search Cardiology, pick Dr. John Smith 11:00, confirm. | "Booking confirmed" with reference APT-n; row Booked in My Appointments. Proves a free slot is bookable, so rejections in TC-22/23 are caused by the slot being taken. TC-22 also asserts the open slot shows no error before the race. | High | Yes (done) | `BookingTests.TC21_PatientBooksOpenSlotAndSeesConfirmation` |
| TC-41 | AC-1 | Rejected second patient has no new row in My Appointments | negative | As TC-22, after step 3 | 1. Run TC-22 steps. 2. P1 opens My Appointments. | List has no appointment for the slot belonging to P1; P2's appointment for the slot is the only one. | Medium | No - new, not automated yet. Extends TC-22 (Q2); backlog, suite fixed at 40. | none |
| TC-42 | AC-1, AC-2 | API rejects booking of a taken slot with 409 | negative | Fresh seed; P2 booked the slot | POST /api/appointments as P1 for the same slotId. | HTTP 409, body message M; appointment count for slot stays 1. | High | No - new, not automated yet. API-level check of Q3; UI tests TC-22/23 already cover the observable behaviour, API suite not part of the 40 TCs. | none |
| TC-43 | AC-1 (boundary) | Cancelled booking frees the slot: another patient can book it again | positive/boundary | Fresh seed; P2 booked then cancelled the slot (API); P1 logged in | 1. P1 opens confirmation page for the slot (no warning). 2. Confirm. | No warning; booking confirmed, status Booked; exactly 1 active (Booked) appointment for the slot. Only status Booked blocks a slot (Q4). | High | No - new, not automated yet. Outside the literal AC text (cancellation belongs to EP-06); suite fixed at 40, left as backlog. | none |
| TC-44 | AC-2 | Booked slot is no longer offered as open in the slot picker | negative | Fresh seed; P2 booked 09:00 (API); P1 logged in | Open the slot picker for Dr. John Smith Day(1). | The 09:00 slot is not selectable / shown as unavailable; other slots remain open. | Medium | No - new, not automated yet. Slot-list display is not stated in AC-2 (which targets the direct link); backlog. | none |
| TC-45 | AC-2 (edge) | Same patient re-confirms their own booked slot via direct link | negative | Fresh seed; P1 booked the slot (API); P1 logged in | P1 opens `/confirm?slotId=<slot>` and presses Confirm booking. | Warning/error M (slot check runs before patient-clash check); still exactly 1 active appointment. | Low | No - new, not automated yet. Q8 states it is out of the AC; backlog. | none |
| TC-46 | AC-2 (edge) | Direct confirm link with unknown slot id | negative | P1 logged in | Open `/confirm?slotId=does-not-exist`. | A clear error / not-found state is shown, no booking possible, no unhandled error page. | Low | No - new, not automated yet. Invalid id is not in the AC; backlog. | none |
| TC-47 | AC-1 | Truly simultaneous submission by two patients at the same instant | negative | Two browser contexts on the same slot | Both press Confirm at the same moment. | Exactly one succeeds, the other gets M; 1 active appointment. | Medium | No - cannot be reliably automated in the UI: exact simultaneity is non-deterministic (Q6 out of scope); in-memory store checks and writes synchronously. Cover by a manual/load check if needed. | none |

Counts: 11 cases total = 2 US-12 existing automated (TC-22, TC-23) + 1 related existing baseline (TC-21, US-11) + 7 new not automated yet (TC-41..TC-47; 6 backlog-automatable, 1 not automatable). Types: negative 9, positive 1 (TC-21), positive/boundary 1 (TC-43). No a11y case: the story has no accessibility AC; keyboard booking is already TC-27 (US-11).

## Traceability matrix (AC -> TC IDs)
| AC | Positive | Negative | Boundary / edge | Automated now |
|----|----------|----------|-----------------|---------------|
| AC-1 (second patient sees "no longer available", no second appointment) | TC-21 (free slot bookable; also TC-22 pre-check), TC-43 | TC-22, TC-41, TC-42, TC-47 | TC-43 | TC-22 |
| AC-2 (direct confirm of booked slot warns and rejects) | TC-21 | TC-23, TC-42, TC-44 | TC-45, TC-46 | TC-23 |

Every AC has at least one automated negative case (TC-22, TC-23) and a positive baseline (TC-21). Existing suite unchanged (40 TCs); no test or app code modified; no Jira writes.

Gate G3 auto-approved per instructor instruction - 2026-12-12

## Automation check

Verified 2026-12-12 (verify only: no tests or app code added or changed, real tests not run, no Jira writes). Only TC-22 and TC-23 are "Automate = yes (done)" for this story; no duplicates created.

### AC -> TC -> file:line -> assertion
| AC | TC | Test (`tests/OAS.E2E/Tests/BookingTests.cs`) | Line | Assertion summary |
|----|----|------|------|-------------------|
| AC-1 | TC-22 | `TC22_ConcurrentBookingOfSameSlotRejected` (props TC-22 / US-12, lines 38-55) | 45-46 | Precondition: details show "09:00" and no alert while slot is still open. |
| AC-1 | TC-22 | (same) | 49-51 | P2 books the slot via `Api.BookAsync` while P1 sits on the confirmation page, then P1 presses Confirm. |
| AC-1 | TC-22 | (same) | 52 | Alert text equals exactly "This slot is no longer available. Please choose another time." (the AC phrase plus the rest of the message). |
| AC-1 | TC-22 | (same) | 53 | No "Booking confirmed" heading (count 0). |
| AC-1 | TC-22 | (same) | 54 | `Api.CountAppointmentsForSlotAsync` (admin list, status Booked) equals 1, i.e. no second appointment. |
| AC-2 | TC-23 | `TC23_DirectConfirmOfBookedSlotRejected` (props TC-23 / US-12, lines 57-72) | 61-66 | Slot booked by P2 via API first; P1 opens `/confirm?slotId=...` directly; alert contains "This slot is no longer available" on load (warning). |
| AC-2 | TC-23 | (same) | 68-70 | After Confirm, alert still contains the phrase and no "Booking confirmed" heading (confirm rejected). |
| AC-2 | TC-23 | (same) | 71 | Booked appointment count for the slot equals 1. |

Page objects/helpers used: `BookingConfirmationPage` (GotoAsync, ConfirmAsync, Details, ConfirmedHeading), `BasePage.ErrorAlert` (`GetByRole(Alert)`, BasePage.cs:19), `Api.BookAsync` / `Api.CountAppointmentsForSlotAsync` (ApiClient.cs:51, 80).

### Gaps (honest notes, nothing weakened)
- AC-1 is simulated: P2 books through the API while P1 is on the page; there are not two real browser sessions with the slot on screen (accepted in 01-requirements.md risk (c)).
- AC-1 "no second appointment": the count == 1 assertion does not show that the one appointment belongs to P2, and P1's My Appointments list is not checked (that is backlog TC-41, not implemented).
- AC-2 "warning" vs "rejection": both use the same `role=alert` locator and the same phrase (substring), so the test cannot tell a warning from an error. After Confirm, the alert on line 69 could still be the one from page load; the rejection is really proven by lines 70-71 (no confirmation heading, count 1), not by line 69 alone.
- TC-22 line 52 asserts the exact full text; TC-23 uses substring (Q1, assumed wording).

### Build result
Command: `docker compose --profile tools run --rm workbench bash -lc "cd tests/OAS.E2E && dotnet build -nologo 2>&1 | tail -5 && dotnet test --no-build --list-tests --filter Story=US-12"`
```
Build succeeded.
    0 Warning(s)
    0 Error(s)
Time Elapsed 00:00:01.39
```

### Filter result
- `--filter Story=US-12` does NOT select only the US-12 tests: `dotnet test --list-tests` printed all 40 tests (TC01..TC40, 40 lines under "The following Tests are available:"). The NUnit adapter does not filter on arbitrary `Property` values, so the unknown property is ignored (listing). Do not rely on `TEST_FILTER=Story=US-12` (the real run would most likely execute everything).
- Working filter: `--filter "FullyQualifiedName~TC22|FullyQualifiedName~TC23"` prints exactly:
```
The following Tests are available:
    TC22_ConcurrentBookingOfSameSlotRejected
    TC23_DirectConfirmOfBookedSlotRejected
```
- Use with the runner: `TEST_FILTER='FullyQualifiedName~TC22|FullyQualifiedName~TC23' scripts/run-tests.sh <run-name>`. `scripts/run-tests.sh` needs no code change for this (the variable is expanded unquoted inside the container shell, so `|` and `~` are passed through as one word, no spaces). Only the comment on line 5 ("TEST_FILTER=Story=US-12") is misleading and should be updated to the FullyQualifiedName form. Note: `~TC22` is a substring match, so it would also match any future test whose name contains "TC22" (e.g. TC220); with 40 TCs this is not an issue.
