# Automation Coverage and Run Summary

## Automated vs manual

| | Count |
|---|---|
| Test cases designed (Phase 3) | 40 |
| Automated (Playwright C# + NUnit, POM) | 36 |
| Manual (skipped by automation) | 4 |

### Manual test cases (not automated) and why

| Test Case | Story | Scenario | Reason it stays manual |
|---|---|---|---|
| TC-05 | US-02 | Session cookie is HttpOnly and cleared on sign out | Needs browser DevTools inspection of cookie flags; not exposed through the UI. |
| TC-20 | US-10 | Today's slots that already started are hidden | Depends on the wall-clock time of the run (only meaningful during 09:00-16:00); would be flaky without a controllable clock. |
| TC-27 | US-11 | Booking flow usable by keyboard and screen reader | Requires a screen reader (NVDA/VoiceOver) and human judgement of announcements. |
| TC-30 | US-15 | Past appointment shows as Completed | Needs real time to pass after the appointment start; no clock-control hook in the app. |

## Test runs

Both runs: full suite (36 automated tests), Dockerised app + Chromium (Playwright 1.49), .NET 8 / NUnit 4, one worker, data reset before each test.

| Run | Build under test | Passed | Failed | Pass rate (automated) | Pass rate (all 40 cases, manual = not run) |
|---|---|---|---|---|---|
| Run 1 - baseline | original app | 36 | 0 | **100 %** (36/36) | 90 % (36/40) |
| Run 2 - fault injected | slot-conflict check removed from `Store.book()` | 34 | 2 | **94.4 %** (34/36) | 85 % (34/40) |

Failing tests in Run 2: **TC-22** (`BookingTests.TC22_ConcurrentBookingOfSameSlotRejected`) and **TC-23** (`BookingTests.TC23_DirectConfirmOfBookedSlotRejected`) - both traced to defect **DEF-001** (see `04-Defect-Log.md`).

Artifacts

| | Baseline | Fault injected |
|---|---|---|
| HTML report | `reports/run-1-baseline/report.html` | `reports/run-2-fault-injected/report.html` |
| NUnit TRX | `reports/run-1-baseline/results.trx` | `reports/run-2-fault-injected/results.trx` |
| Console log | `reports/run-1-baseline/console.log` | `reports/run-2-fault-injected/console.log` |
| Failure screenshots + Playwright traces | - | `reports/run-2-fault-injected/artifacts/` |

## Notes on the runs (honest account)

- During the first fault-injected run a third test, TC-04 (sign-out), also failed. That was **not** caused by the fault: the page object waited for the post-logout redirect with `WaitForURLAsync`, which can miss a navigation that starts between the click and the wait (a race in the test code). All URL waits were replaced with polling `Expect(Page).ToHaveURLAsync(...)` and **both runs were repeated** from scratch; the reports in `reports/` are from those repeat runs.
- Agent-drafted defects were reviewed and corrected by the AI assistant (not a human tester) before entering the log (see "Review notes" in `04-Defect-Log.*`).
