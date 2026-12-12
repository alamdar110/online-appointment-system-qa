# KAN-17 / US-12 - Failure analysis (TC-22, TC-23)

Derived from raw evidence only: `reports/kan-17-fault-injected/results.trx`, the two failure screenshots, `tests/OAS.E2E/Tests/BookingTests.cs`, `tests/OAS.E2E/Pages/BookingConfirmationPage.cs`, `app/src/store.js`, `app/src/server.js`, `app/public/confirm.html`, `fault-injection/remove-slot-conflict-check.patch`, and the run logs in `03-execution.md`. No conclusion was taken from `docs/04-Defect-Log.md`.

## Classification

| Test | Build | Classification | Confidence |
|---|---|---|---|
| TC-22 TC22_ConcurrentBookingOfSameSlotRejected | fault-injected: Failed; baseline-restored: Passed | **Product Bug** | High |
| TC-23 TC23_DirectConfirmOfBookedSlotRejected | fault-injected: Failed; baseline-restored: Passed | **Product Bug** | High |

Both share one root cause: `Store.book()` in `app/src/store.js` no longer enforces "one active appointment per slot".

## What the fault patch removes (git evidence)

`fault-injection/remove-slot-conflict-check.patch` changes only `app/src/store.js`, hunk `@@ -182,10 +182,7 @@ class Store`, inside `book()`. It deletes:

```
-    // Slot-conflict check: a slot can hold only one active appointment.
-    if (this.activeAppointmentForSlot(slot.id)) {
-      throw new AppError(409, 'This slot is no longer available. Please choose another time.');
-    }
+    // (fault injected: slot-conflict check removed)
```

`git status --short app/` is clean now and `git show HEAD:app/src/store.js` still contains the guard at lines 187-190, so the checked-out file is the baseline. The execution log's `git diff --stat` taken while the fault was applied shows `app/src/store.js | 5 +----` with exactly those three removed lines.

## How the removal produces the observed symptoms

1. `POST /api/appointments` (`app/src/server.js`) does `res.status(201); return { appointment: store.book(req.user, req.body) }`. It has no slot check of its own, so the only server-side 409 for a taken slot is the removed block. The only other 409 in `book()` is the patient-clash check (a patient cannot book the same start time twice). It does not fire here because patient1 has no booking at that time.
2. With the guard gone, patient1's POST passes the remaining checks (patient role, slot exists, not in the past, reason <= 200, patient clash) and creates a second appointment on the same slot. The response is HTTP 201 with `reference APT-1002`. `a-1001`/`APT-1001` was patient2's earlier booking (seed counter starts at 1000, `++this.apptSeq`), and the screenshot reference APT-1002 is consistent with that.
3. In `confirm.html` the submit handler runs `OAS.clearAlert()` and then, on success, replaces `#content` with the "Booking confirmed" success block (`role="status"`). No `role="alert"` element exists in that DOM.
4. The tests assert on `confirm.ErrorAlert` (`GetByRole(AriaRole.Alert)`, per the call log), which is therefore `<element(s) not found>`. This matches the error text exactly.
5. The alert is absent because the product accepted the booking, not because the test missed it. The assertion fails after the 5000 ms auto-wait and the screenshot taken at failure shows the success page.

## TC-22 evidence

- Error: `Locator expected to have text 'This slot is no longer available. Please choose another time.' But was: '<element(s) not found>'`; call log `waiting for GetByRole(AriaRole.Alert)`; stack `BookingTests.cs:line 52` (the `ToHaveTextAsync` after `confirm.ConfirmAsync()`).
- Lines 41-51 passed before the failure. Page loaded with `Details` containing "09:00", `ErrorAlert` count was 0, and patient2's API booking via `Api.BookAsync` succeeded. The test setup therefore ran as designed up to the point of conflict.
- Screenshot `artifacts/KAN-17/screenshots/TC22_ConcurrentBookingOfSameSlotRejected.png` (viewed): MediBook, signed in as Ali Khan (Patient), heading "Booking confirmed", green banner "Your appointment is booked. Reference: APT-1002", Dr. John Smith, 2026-12-13, 09:00, Status Booked, "View my appointments" button. No red error alert anywhere.
- URL at failure: `http://app:3000/confirm?slotId=p-1_2026-12-13_0900`.
- Control: same test on `kan-17-baseline-restored` Passed (2.1 s). Live restored API proof in `03-execution.md`: patient1 books the open slot (HTTP 201), patient2 books the same slot (HTTP 409, body `{"error":"This slot is no longer available. Please choose another time."}`), which is the exact message the test expects.
- Probable root cause: `app/src/store.js`, `Store.book()` (slot-conflict check at lines 187-190 in baseline; removed in the failing build).
- Confidence: High.
- Next action: raise or link the defect (DEF-001) against the fault-injected build, retest on a build with the guard (already shown to pass), and add a DB/API-level assertion to the regression pack (the final `CountAppointmentsForSlotAsync == 1` was not reached in the failing run). No test change is needed.

## TC-23 evidence

- Error: `Locator expected to contain text 'This slot is no longer available' But was: '<element(s) not found>'`; stack `BookingTests.cs:line 69`, which is the assertion after `confirm.ConfirmAsync()`, not the one on line 66.
- Line 66 (alert on page load) PASSED on the fault build. `GET /api/slots/:id` returns `open: this.isOpen(s)`, which uses `activeAppointmentForSlot()` and is untouched by the patch. So `confirm.html` correctly showed the warning on load. The failure is only on the submit path, which is exactly what the patch altered (read path intact, write path unguarded).
- Screenshot `TC23_DirectConfirmOfBookedSlotRejected.png` (viewed): identical to TC-22. "Booking confirmed", "Your appointment is booked. Reference: APT-1002", Dr. John Smith, 2026-12-13 09:00, Booked, Ali Khan signed in, no error alert.
- Control: Passed on baseline-restored (0.7 s); the same API proof applies (second booking of a taken slot returns 409).
- Probable root cause: same as TC-22, `Store.book()` in `app/src/store.js`.
- Confidence: High.
- Next action: as TC-22. Separately see the related observation below.

## Other categories ruled out (applies to both tests)

- **Test Script Issue (locator/timing):** ruled out. The locator `GetByRole(AriaRole.Alert)` is the same one that matches the app's `role="alert"` danger box in `OAS.showAlert` (`app/public/js/common.js`), and the same unchanged test code passes on the baseline build. Timing is not a factor, because the screenshot shows the final stable DOM at 5 s with a success banner and no alert, not a pending one.
- **Test Data:** ruled out. Both runs used the same slot (`p-1_2026-12-13_0900`), the same accounts, and a reseed before each run (`reseed exit: 0`). The data is valid, since the same slot produces the correct 409 on baseline. The first booking visibly succeeded (APT-1001 then APT-1002).
- **Environment/Infra:** ruled out. The app responded at `/health` 200 before the run, login and the API pre-booking calls worked, the pages rendered fully, and no timeouts or connection errors appear in the logs. The failure is an assertion on content, not an unreachable system.
- **Requirement Mismatch:** ruled out. The expected behaviour in the tests (a taken slot is rejected with "This slot is no longer available...") is what the baseline implements deliberately, with its own comment "a slot can hold only one active appointment", and the user-facing text is also in `confirm.html`. The test and the product agree on baseline.
- **Flaky:** ruled out. Both tests failed deterministically for the same reason on the fault build, and both passed on baseline. Each failing and passing run was a single execution, so this rests on the clean fail/pass split and a code-level cause rather than on repeated runs.

## Related observation (DEF-002, not a cause of these failures)

The evidence is consistent with the separate UI gap DEF-002 but does not make it a failure cause. In `app/public/confirm.html`, when `slot.open` is false the code only calls `OAS.showAlert(...)`. It does not hide or disable `#confirm-form`, so the "Confirm booking" button is still clickable after the warning. TC-23's flow depends on this: after the on-load warning (line 66 passed), `confirm.ConfirmAsync()` could click the button. On baseline the server's 409 then caught it, which is why TC-23 passes there. With the DEF-001 fault the missing UI guard lets the booking through. The screenshots do not show the button state before the click, so DEF-002 is supported by the page source and test flow, not by a captured screenshot of the enabled button. It should remain a distinct P3 defect, and TC-23 does not assert button state.

## Honest notes and limits

- DEF-001 was injected deliberately (`fault-injection/remove-slot-conflict-check.patch`) as part of the QA exercise. "Product Bug" here means the product build under test, with the fault applied. It is not a naturally occurring regression in the committed baseline, which behaves correctly.
- Not verified: the Playwright `.trace.zip` files were not opened or replayed. The fault-injected app is no longer running (reverted), so I did not query its API or DB state. The `CountAppointmentsForSlotAsync == 1` assertion was never reached, so the two-active-appointments state on the fault build is inferred from APT-1002 being issued with the slot already booked, not observed in the data. I did not reproduce anything in the live app (no bookings made, fault not applied). I did not confirm from the running container that the patch was actually applied, beyond the log's `git diff --stat` and the 201 response behaviour.
- Each outcome comes from a single run per build.
