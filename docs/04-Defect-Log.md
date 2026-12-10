# Defect Log

Source: failing run 'run-2-fault-injected' (reports/run-2-fault-injected/report.html and results.trx; 38/40 passed). The fault was INJECTED DELIBERATELY for Phase 7 by removing the slot-conflict check from Store.book() (fault-injection/remove-slot-conflict-check.patch), so DEF-001 is a seeded defect, not a naturally occurring one. Drafts were produced by the Defect-Analysis Agent (reports/agents/03-defect-drafts.json: DEF-DRAFT-01, DEF-DRAFT-02) and then reviewed and corrected by the AI assistant (Claude), not by a human tester. DEF-002 was found during that review of the TC-23 failure screenshot and the confirm page source; it exists in the unmodified baseline app.

## DEF-001 - A slot that is already booked can be booked again by a second patient (double booking)

| Field | Value |
|---|---|
| Severity / Priority | Critical / P1 |
| Status | Open |
| Linked Test Case ID | TC-22, TC-23 |
| Environment | Dockerised Node 20 / Express app (fault-injected build), Chromium via Playwright 1.49, .NET 8 / NUnit 4, 10 Dec 2026 |

**Description**

POST /api/appointments no longer verifies that the requested slot is free. When patient 1 confirms a slot that patient 2 has already booked, the server creates a second 'Booked' appointment for the same provider, date and time and the UI shows 'Booking confirmed'. The slot then holds two active appointments, so the provider is double-booked. The confirmation page only warns about an unavailable slot at page load; once the server-side check is gone nothing stops the booking from being submitted. Root cause (confirmed by diff against baseline): the slot-conflict guard in Store.book() (app/src/store.js) is missing. Both agent drafts (DEF-DRAFT-01 and DEF-DRAFT-02) were merged into this single defect because they share the same root cause.

**Steps to Reproduce**

1. Sign in as patient2@demo.test and book Dr. John Smith for tomorrow at 09:00 (reference APT-1001) - or POST /api/appointments as patient 2.
2. Sign in as patient1@demo.test (second browser context) and open /confirm?slotId=p-1_<tomorrow>_0900 for the same slot.
3. Press 'Confirm booking'.
4. Open the Admin dashboard (admin@demo.test) and look at appointments for Dr. John Smith tomorrow 09:00.

**Expected:** The second booking is rejected with HTTP 409 and the message 'This slot is no longer available. Please choose another time.'; the slot keeps exactly one active appointment (APT-1001).

**Actual:** The booking succeeds: 'Booking confirmed - Reference: APT-1002, Dr. John Smith, 2026-12-11 09:00, Status Booked'. The slot now has two Booked appointments (APT-1001 and APT-1002). Observed in screenshots of both failing tests.

**Evidence**

- `reports/run-2-fault-injected/report.html`
- `reports/run-2-fault-injected/results.trx`
- `reports/run-2-fault-injected/artifacts/TC22_ConcurrentBookingOfSameSlotRejected.png (fails at BookingTests.cs:52)`
- `reports/run-2-fault-injected/artifacts/TC23_DirectConfirmOfBookedSlotRejected.png (fails at BookingTests.cs:69)`
- `reports/run-2-fault-injected/artifacts/*.trace.zip (Playwright traces)`
- `fault-injection/remove-slot-conflict-check.patch`

**Review notes:** Agent draft corrections: (1) merged DEF-DRAFT-01 and DEF-DRAFT-02 - same root cause; (2) 'Actual' rewritten from the raw assertion text ('Locator expected to have text...') to the observed behaviour taken from the screenshot (APT-1002 confirmed); (3) title rewritten from the generic 'automated check failed' to the user-visible problem; (4) failure type 'unknown' replaced with the real cause; (5) failing line re-pointed from the library file AssertionsBase.cs:86 to the test lines BookingTests.cs:52 and :69; (6) added reproduction step 4 (admin view) as independent confirmation; severity Critical / priority P1 kept - double booking breaks the core guarantee of the system.

## DEF-002 - 'Confirm booking' stays enabled after the page warns that the slot is no longer available

| Field | Value |
|---|---|
| Severity / Priority | Minor / P3 |
| Status | Open |
| Linked Test Case ID | TC-23 |
| Environment | Dockerised Node 20 / Express app (baseline and fault-injected), Chromium via Playwright 1.49 |

**Description**

When a patient opens the confirmation page for a slot that is already booked, the page correctly shows 'This slot is no longer available. Please choose another time.' but the form and the 'Confirm booking' button remain active. The patient can still submit and only gets a second error after the round trip (the server-side check blocks it in the baseline build). With the server check removed (DEF-001) the submission succeeds, so this missing UI guard turns DEF-001 into a user-facing double booking. Found while reviewing the TC-23 failure; present in the unmodified baseline app.

**Steps to Reproduce**

1. Sign in as patient2@demo.test and book Dr. John Smith tomorrow 09:00.
2. Sign in as patient1@demo.test and open /confirm?slotId=p-1_<tomorrow>_0900 directly.
3. Observe the warning and that 'Confirm booking' is still enabled.

**Expected:** When the slot is not open, the warning is shown and the 'Confirm booking' button is disabled or hidden, with a link back to the slot list.

**Actual:** Warning is shown but 'Confirm booking' remains enabled and can be pressed.

**Evidence**

- `app/public/confirm.html (the slot.open check only shows the alert; it does not hide or disable the form)`
- `reports/run-2-fault-injected/artifacts/TC23_DirectConfirmOfBookedSlotRejected.png`

**Review notes:** Not produced by the Defect-Analysis Agent (no test fails because of it in the baseline). Added during the AI-assistant review. Test TC-23 currently asserts the server rejects the submission; it does not assert the button state.
