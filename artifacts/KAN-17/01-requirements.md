# KAN-17 / US-12 - Requirements analysis

## 1. Source
- Tool used: `python3 scripts/jira_cli.py get KAN-17` (Jira REST, read-only; credentials from gitignored `.env.jira`, not printed). The mcp-atlassian server was not available.
- Fetch time: 2026-12-12T11:52Z (fetch succeeded, exit 0)
- Issue: KAN-17, type Story, "US-12 Prevent double booking of a slot"
- Status: Done | Priority: High | Labels: EP-05, US-12 | Parent epic: KAN-15
- Created 2026-12-10, updated 2026-12-11. Comments: none. Linked issues: none. Attachments: none.
- Cross-checked: `docs/data/user-stories.json` (US-12 entry; the .docx was not opened separately, the JSON is its data export), `docs/07-Jira-Issue-Map.md` (US-12 = KAN-17, High), existing tests in `tests/OAS.E2E/Tests/BookingTests.cs`, app source `app/src/store.js` (read only), running app at http://localhost:3300 (HTTP 200, no bookings created).

## 2. Summary and business goal
As a clinic, I want each slot to be booked by at most one patient, so that doctors are never double-booked. MoSCoW: Must. Story points: 3.
Business goal: a slot holds at most one active appointment, even when two patients race for it or a stale/direct link is used.

## 3. Acceptance criteria (Jira text is the source of truth)
| ID | Jira AC | Given / When / Then |
|----|---------|---------------------|
| AC-1 | AC-12.1 | Given two patients have the same open slot on screen, when the second patient confirms after the first has booked it, then the second patient sees "This slot is no longer available" and no second appointment is created. |
| AC-2 | AC-12.2 | Given a slot is already booked, when a patient opens its confirmation page directly, then a "no longer available" warning is shown and confirming is rejected. |

Difference Jira vs docs/data/user-stories.json: none. Role, want, benefit, MoSCoW (Must), points (3) and both AC texts are identical word for word.

## 4. Open Questions (gate G1 = AUTO; every answer is "Assumed")
| # | Question | Assumed answer | Evidence |
|---|----------|----------------|----------|
| Q1 | Exact wording of the message? AC says only "This slot is no longer available". | Full text is "This slot is no longer available. Please choose another time."; tests assert the AC phrase (substring) for the warning, full text for the confirm error. | Assumed. `store.js` line 189 (409 error text); TC-22 asserts the full text, TC-23 uses `ToContainText`. |
| Q2 | What does "second appointment is not created" mean for a patient's list? | Exactly one active (status Booked) appointment exists for the slot; the second patient's My Appointments has no new row. | Assumed. `store.js` `activeAppointmentForSlot`; existing helper `Api.CountAppointmentsForSlotAsync`. |
| Q3 | Does confirm rejection use an HTTP status? | Yes, 409 Conflict from POST /api/appointments; UI shows an error alert and stays on the confirmation page (no "Booked" heading). | Assumed. `store.js` AppError(409,...); TC-22/TC-23 check ErrorAlert and absent ConfirmedHeading. |
| Q4 | Does a cancelled appointment free the slot (so rebooking is allowed and not a double booking)? | Yes; only status Booked blocks the slot. Outside the AC but relevant boundary. | Assumed. `activeAppointmentForSlot` checks status === 'Booked'; seed comment "freed slots become available again". |
| Q5 | Does AC-2 "warning" appear on page load, before confirm is clicked? | Yes, on load a warning is shown (slot `open: false` from GET /api/slots/:id) and confirming is also rejected. | Assumed. `slotDetails` returns `open`; TC-23 expects the alert after GotoAsync and again after Confirm. |
| Q6 | Is true parallel (simultaneous) submission in scope? | No. AC-1 is sequential (first confirms, then second). Concurrency race at the same instant is out of scope for UI tests. | Assumed. AC wording "after the first has booked it"; the in-memory store checks and writes synchronously in one call. |
| Q7 | Is the "two patients" scenario the same as the patient-own-clash rule (US-13)? | No. US-13 (patient cannot book two slots at the same time, message "You already have an appointment at this time") is a separate story; US-12 is about one slot, two patients. | Assumed. `store.js` lines 191-197 are a separate check; TC-24 carries Story US-13. |
| Q8 | Does the same patient re-confirming their own booked slot count? | Not covered by the AC; treated as out of scope (would be rejected by the same slot check as 409 "no longer available"). | Assumed. Slot check runs before the patient-clash check in `store.js`. |

## 5. Testability risks, test data, dependencies
- Existing coverage (do not duplicate): `TC22_ConcurrentBookingOfSameSlotRejected` (AC-1) and `TC23_DirectConfirmOfBookedSlotRejected` (AC-2), both `[Property("Story","US-12")]`, in `BookingTests.cs`. Mapping: AC-1 -> TC-22, AC-2 -> TC-23.
- Test data: Patient 1 and Patient 2 demo accounts (CREDENTIALS.md); Dr. John Smith slot at 09:00 on Day(1) via `Doctors.SlotId`; patient 2 booking through the API helper `Api.BookAsync`.
- Risks: (a) seed data is anchored to current time, so slot ids and the 09:00 slot must be open at start (reseed per run via `scripts/up.sh`); (b) TC-22 and TC-23 both use the same slot, so they need a fresh seed or isolation between tests; (c) AC-1 simulates the race by booking via the API while patient 1 sits on the page, not by two real browsers; (d) AC wording is loose ("a no longer available warning"), so assertion is on substring.
- Dependencies: Dockerised app on :3300, login, slot picker and confirmation page objects, `scripts/run-tests.sh <run-name>` with optional `TEST_FILTER=Story=US-12`.
- Jira status is already Done; this run verifies behaviour, no Jira writes are made.
