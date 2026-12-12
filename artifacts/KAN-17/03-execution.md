# KAN-17 / US-12 - Execution report (TC-22, TC-23)

Generated from real tool output (console logs + TRX parsed by `kan17_parse.py`). No numbers typed in.

## Run summary
- Commands: `scripts/fault-inject.sh apply`; `scripts/reseed.sh`; `TEST_FILTER='FullyQualifiedName~TC22|FullyQualifiedName~TC23' scripts/run-tests.sh kan-17-fault-injected`; `scripts/fault-inject.sh revert`; `scripts/reseed.sh`; restore proof; `TEST_FILTER='FullyQualifiedName~TC22|FullyQualifiedName~TC23' scripts/run-tests.sh kan-17-baseline-restored`; `scripts/reseed.sh`.
- URL under test: http://localhost:3300 (tests reach it as http://app:3000 inside the workbench network).
- Builds: run `kan-17-fault-injected` = FAULT-INJECTED build (store.js patched, slot-conflict check removed, via fault-injection/remove-slot-conflict-check.patch). Run `kan-17-baseline-restored` = BASELINE build after revert (original store.js, guard present).
- Wall-clock times are in the logs below (`START:` / `TEST_END:` / `END:`) and per-test start/end in the TRX tables.

## TRX results (parsed by script)

### kan-17-fault-injected (reports/kan-17-fault-injected/results.trx)

Counters from TRX: total=2 executed=2 passed=0 failed=2 error=0

| Test | Outcome | Duration | Started | Ended |
|---|---|---|---|---|
| TC23_DirectConfirmOfBookedSlotRejected | Failed | 00:00:06.4787080 | 2026-12-12T16:56:52.1306006+05:00 | 2026-12-12T16:56:58.6093082+05:00 |
| TC22_ConcurrentBookingOfSameSlotRejected | Failed | 00:00:08.4978400 | 2026-12-12T16:56:43.6301182+05:00 | 2026-12-12T16:56:52.1278975+05:00 |

**TC23_DirectConfirmOfBookedSlotRejected** error message (raw):

```
Microsoft.Playwright.PlaywrightException : Locator expected to contain text 'This slot is no longer available'
But was: '<element(s) not found>' 
Call log:
  -   - LocatorAssertions.ToContainTextAsync with timeout 5000ms
  -   - waiting for GetByRole(AriaRole.Alert)
```

Stack line(s) with BookingTests.cs:

```
at OAS.E2E.Tests.BookingTests.TC23_DirectConfirmOfBookedSlotRejected() in /work/tests/OAS.E2E/Tests/BookingTests.cs:line 69
```

**TC22_ConcurrentBookingOfSameSlotRejected** error message (raw):

```
Microsoft.Playwright.PlaywrightException : Locator expected to have text 'This slot is no longer available. Please choose another time.'
But was: '<element(s) not found>' 
Call log:
  -   - LocatorAssertions.ToHaveTextAsync with timeout 5000ms
  -   - waiting for GetByRole(AriaRole.Alert)
```

Stack line(s) with BookingTests.cs:

```
at OAS.E2E.Tests.BookingTests.TC22_ConcurrentBookingOfSameSlotRejected() in /work/tests/OAS.E2E/Tests/BookingTests.cs:line 52
```

### kan-17-baseline-restored (reports/kan-17-baseline-restored/results.trx)

Counters from TRX: total=2 executed=2 passed=2 failed=0 error=0

| Test | Outcome | Duration | Started | Ended |
|---|---|---|---|---|
| TC22_ConcurrentBookingOfSameSlotRejected | Passed | 00:00:02.1358069 | 2026-12-12T16:57:35.0741084+05:00 | 2026-12-12T16:57:37.2098525+05:00 |
| TC23_DirectConfirmOfBookedSlotRejected | Passed | 00:00:00.6958280 | 2026-12-12T16:57:37.2122402+05:00 | 2026-12-12T16:57:37.9080681+05:00 |


## TC -> status -> duration -> screenshot

| TC | Build | Status | Screenshot / trace |
|---|---|---|---|
| TC-22 (TC22_ConcurrentBookingOfSameSlotRejected) | fault-injected | see TRX table above (Failed) | artifacts/KAN-17/screenshots/TC22_ConcurrentBookingOfSameSlotRejected.png ; .trace.zip alongside |
| TC-23 (TC23_DirectConfirmOfBookedSlotRejected) | fault-injected | see TRX table above (Failed) | artifacts/KAN-17/screenshots/TC23_DirectConfirmOfBookedSlotRejected.png ; .trace.zip alongside |
| TC-22 | baseline-restored | Passed | none produced (passing runs write no artifacts; reports/kan-17-baseline-restored/artifacts is empty) |
| TC-23 | baseline-restored | Passed | none produced |

Durations: see the TRX tables above.

## Screenshot observations (viewed with the Read tool)
- TC22 failure screenshot: MediBook page "Booking confirmed" with green banner "Your appointment is booked. Reference: APT-1002", Dr. John Smith, 2026-12-13, 09:00, Status Booked, signed in as Ali Khan (Patient). No error alert visible.
- TC23 failure screenshot: visually the same "Booking confirmed" page (Reference APT-1002, Dr. John Smith, 2026-12-13 09:00, Booked), no error alert visible. URL at failure in console log: http://app:3000/confirm?slotId=p-1_2026-12-13_0900.

## Fault-injection phase log (kan17_fault.log, docker build noise filtered)

```
=== STEP1 PRE-CHECK ===
git status --short app/ :
(end)
health HTTP: 200
START: 2026-12-12T16:56:14+05:00
=== STEP2 APPLY ===
fault applied














wsl.exe :  oas-app:latest  Built
 
 Container oas-qa-app-1  Recreate
 Container oas-qa-app-1  Recreated
 Container oas-qa-app-1  Starting
 Container oas-qa-app-1  Started
app rebuilt and healthy
apply exit: 0
--- git diff --stat app/src/store.js
 app/src/store.js | 5 +----
 1 file changed, 1 insertion(+), 4 deletions(-)
--- removed/added lines
--- a/app/src/store.js
+++ b/app/src/store.js
-    // Slot-conflict check: a slot can hold only one active appointment.
-    if (this.activeAppointmentForSlot(slot.id)) {
-      throw new AppError(409, 'This slot is no longer available. Please choose another time.');
-    }
{"ok":true,"doctors":12,"patients":12,"slots":1348,"appointments":74}
reseed exit: 0
=== STEP3 TESTS (fault-injected) ===
 Container oas-qa-app-1  Running
  Determining projects to restore...
  All projects are up-to-date for restore.
  OAS.E2E -> /work/tests/OAS.E2E/bin/Debug/net8.0/OAS.E2E.dll
Test run for /work/tests/OAS.E2E/bin/Debug/net8.0/OAS.E2E.dll (.NETCoreApp,Version=v8.0)
VSTest version 17.11.1 (x64)

Starting test execution, please wait...
A total of 1 test files matched the specified pattern.
NUnit Adapter 4.6.0.0: Test execution started
Running selected tests in /work/tests/OAS.E2E/bin/Debug/net8.0/OAS.E2E.dll
   NUnit3TestExecutor discovered 2 of 2 NUnit test cases using Current Discovery mode, Non-Explicit run
SCREENSHOT: /work/reports/kan-17-fault-injected/artifacts/TC22_ConcurrentBookingOfSameSlotRejected.png
TRACE: /work/reports/kan-17-fault-injected/artifacts/TC22_ConcurrentBookingOfSameSlotRejected.trace.zip
URL AT FAILURE: http://app:3000/confirm?slotId=p-1_2026-12-13_0900

  Failed TC22_ConcurrentBookingOfSameSlotRejected [8 s]
  Error Message:
   Microsoft.Playwright.PlaywrightException : Locator expected to have text 'This slot is no longer available. Please choose another time.'
But was: '<element(s) not found>' 
Call log:
  -   - LocatorAssertions.ToHaveTextAsync with timeout 5000ms
  -   - waiting for GetByRole(AriaRole.Alert)
  Stack Trace:

  Standard Output Messages:
 SCREENSHOT: /work/reports/kan-17-fault-injected/artifacts/TC22_ConcurrentBookingOfSameSlotRejected.png
 TRACE: /work/reports/kan-17-fault-injected/artifacts/TC22_ConcurrentBookingOfSameSlotRejected.trace.zip
 URL AT FAILURE: http://app:3000/confirm?slotId=p-1_2026-12-13_0900


SCREENSHOT: /work/reports/kan-17-fault-injected/artifacts/TC23_DirectConfirmOfBookedSlotRejected.png
TRACE: /work/reports/kan-17-fault-injected/artifacts/TC23_DirectConfirmOfBookedSlotRejected.trace.zip
URL AT FAILURE: http://app:3000/confirm?slotId=p-1_2026-12-13_0900

NUnit Adapter 4.6.0.0: Test execution complete
  Failed TC23_DirectConfirmOfBookedSlotRejected [6 s]
  Error Message:
   Microsoft.Playwright.PlaywrightException : Locator expected to contain text 'This slot is no longer available'
But was: '<element(s) not found>' 
Call log:
  -   - LocatorAssertions.ToContainTextAsync with timeout 5000ms
  -   - waiting for GetByRole(AriaRole.Alert)
  Stack Trace:

  Standard Output Messages:
 SCREENSHOT: /work/reports/kan-17-fault-injected/artifacts/TC23_DirectConfirmOfBookedSlotRejected.png
 TRACE: /work/reports/kan-17-fault-injected/artifacts/TC23_DirectConfirmOfBookedSlotRejected.trace.zip
 URL AT FAILURE: http://app:3000/confirm?slotId=p-1_2026-12-13_0900


Results File: /work/reports/kan-17-fault-injected/results.trx
Html test results file : /work/reports/kan-17-fault-injected/report.html

Test Run Failed.
Total tests: 2
     Failed: 2
 Total time: 16.1543 Seconds
dotnet test exit code: 0  (reports in reports/kan-17-fault-injected)
TEST_END: 2026-12-12T16:57:00+05:00
=== STEP4 REVERT ===
fault reverted














 oas-app:latest  Built
 Container oas-qa-app-1  Recreate
 Container oas-qa-app-1  Recreated
 Container oas-qa-app-1  Starting
 Container oas-qa-app-1  Started
app rebuilt and healthy
revert exit: 0
{"ok":true,"doctors":12,"patients":12,"slots":1348,"appointments":74}
reseed exit: 0
git status --short app/ :
(end)
END: 2026-12-12T16:57:14+05:00
```

## Restore proof + baseline-restored run log (kan17_restore.log, noise filtered)

```
=== STEP5 RESTORE PROOF ===
START: 2026-12-12T16:57:29+05:00
git status --short app/ :
(end)
git diff --stat app/src/store.js :
(end)
grep -n 'no longer available' app/src/store.js :
189:      throw new AppError(409, 'This slot is no longer available. Please choose another time.');
login patient1 HTTP 200 ; login patient2 HTTP 200
chosen open slot id: p-1_2026-12-13_0900
book as patient1: {"appointment":{"id":"a-1075","reference":"APT-1075","status":"Booked","reason":"restore proof","date":"2026-12-13","time":"09:00","start":"2026-12-13T04:00:00.000Z","doctorId":"p-1","doctorName":"Dr. John Smith","specialty":"Cardiology","location":"Karachi Heart Centre","patientName":"Ali Khan","patientEmail":"patient1@demo.test","createdAt":"2026-12-12T11:57:30.038Z","cancelledAt":null,"canCancel":true}}
HTTP 201
book as patient2 (same slot): {"error":"This slot is no longer available. Please choose another time."}
HTTP 409
cancel patient1 test booking a-1075: {"appointment":{"id":"a-1075","reference":"APT-1075","status":"Cancelled","reason":"restore proof","date":"2026-12-13","time":"09:00","start":"2026-12-13T04:00:00.000Z","doctorId":"p-1","doctorName":"Dr. John Smith","specialty":"Cardiology","location":"Karachi Heart Centre","patientName":"Ali Khan","patientEmail":"patient1@demo.test","createdAt":"2026-12-12T11:57:30.038Z","cancelledAt":"2026-12-12T11:57:30.087Z","canCancel":false}} HTTP 200
{"ok":true,"doctors":12,"patients":12,"slots":1348,"appointments":74}
reseed exit: 0
=== BASELINE-RESTORED TEST RUN ===
wsl.exe :  Container oas-qa-app-1  Running
 
  Determining projects to restore...
  All projects are up-to-date for restore.
  OAS.E2E -> /work/tests/OAS.E2E/bin/Debug/net8.0/OAS.E2E.dll
Test run for /work/tests/OAS.E2E/bin/Debug/net8.0/OAS.E2E.dll (.NETCoreApp,Version=v8.0)
VSTest version 17.11.1 (x64)

Starting test execution, please wait...
A total of 1 test files matched the specified pattern.
NUnit Adapter 4.6.0.0: Test execution started
Running selected tests in /work/tests/OAS.E2E/bin/Debug/net8.0/OAS.E2E.dll
   NUnit3TestExecutor discovered 2 of 2 NUnit test cases using Current Discovery mode, Non-Explicit run
  Passed TC22_ConcurrentBookingOfSameSlotRejected [2 s]
NUnit Adapter 4.6.0.0: Test execution complete
  Passed TC23_DirectConfirmOfBookedSlotRejected [695 ms]
Results File: /work/reports/kan-17-baseline-restored/results.trx
Html test results file : /work/reports/kan-17-baseline-restored/report.html

Test Run Successful.
Total tests: 2
     Passed: 2
 Total time: 4.0752 Seconds
dotnet test exit code: 0  (reports in reports/kan-17-baseline-restored)
TEST_END: 2026-12-12T16:57:39+05:00
{"ok":true,"doctors":12,"patients":12,"slots":1348,"appointments":74}
final reseed exit: 0
final app status above (empty = clean)
END: 2026-12-12T16:57:39+05:00
```

## Note on baseline vs fault build
Only the `kan-17-fault-injected` run executed against the fault-injected app. The app was reverted immediately afterwards; `git status --short app/` and `git diff --stat app/src/store.js` were empty, the guard line (`no longer available`) is present at app/src/store.js, and a live API check on the restored app returned 201 for the first booking and 409 for the second. The `kan-17-baseline-restored` run (2 tests) is the baseline result. Demo data was reseeded after every phase. No root-cause analysis is included here; evidence only.
