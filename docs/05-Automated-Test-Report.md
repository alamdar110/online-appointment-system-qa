# Automated Test Report

Generated 2026-12-10 12:52 UTC from the TRX output of both runs. All 40 test cases are automated.

| Run | Passed | Failed | Total | Pass rate | HTML report | TRX |
|---|---|---|---|---|---|---|
| Run 1 - Baseline (original app) | 40 | 0 | 40 | **100.0%** | [report](../reports/run-1-baseline/report.html) | [trx](../reports/run-1-baseline/results.trx) |
| Run 2 - Fault injected (slot-conflict check removed) | 38 | 2 | 40 | **95.0%** | [report](../reports/run-2-fault-injected/report.html) | [trx](../reports/run-2-fault-injected/results.trx) |

## Results by epic

| Epic | Tests | Run 1 passed | Run 2 passed |
|---|---|---|---|
| EP-01 Authentication | 8 | 8/8 | 8/8 |
| EP-02 Role-Based Access | 5 | 5/5 | 5/5 |
| EP-03 Provider Search | 4 | 4/4 | 4/4 |
| EP-04 Slot Viewing | 3 | 3/3 | 3/3 |
| EP-05 Appointment Booking | 7 | 7/7 | 5/7 |
| EP-06 Cancellation & My Appointments | 8 | 8/8 | 8/8 |
| EP-07 Provider Schedule | 3 | 3/3 | 3/3 |
| EP-08 Admin Dashboard | 2 | 2/2 | 2/2 |

## Failures

- **TC-22** Second patient confirming a slot just taken is rejected (slot conflict) - DEF-001: `Microsoft.Playwright.PlaywrightException : Locator expected to have text 'This slot is no longer available. Please choose another time.' / But was: '<element(s) not found>' / Call log:`
- **TC-23** Opening the confirmation page of a booked slot warns and rejects - DEF-001, DEF-002: `Microsoft.Playwright.PlaywrightException : Locator expected to contain text 'This slot is no longer available' / But was: '<element(s) not found>' / Call log:`

## Defects

| ID | Title | Severity | Priority | Test cases |
|---|---|---|---|---|
| DEF-001 | A slot that is already booked can be booked again by a second patient (double booking) | Critical | P1 | TC-22, TC-23 |
| DEF-002 | 'Confirm booking' stays enabled after the page warns that the slot is no longer available | Minor | P3 | TC-23 |
