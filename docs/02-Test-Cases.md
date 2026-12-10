# Test Cases - Online Appointment System

D = today's date on the server (UTC). D+1 = tomorrow, etc. All seeded accounts use the passwords documented in app/src/store.js. Every automated test starts from a freshly reset data set (POST /api/test/reset).

## EP-01 Authentication

| Test Case ID | Story | Scenario | Preconditions | Steps | Test Data | Expected Result | Type | Priority | Automated Test |
|---|---|---|---|---|---|---|---|---|---|
| TC-01 | US-01 | Patient signs in with valid credentials | Patient account exists; user is signed out | 1. Open /login<br>2. Enter email and password<br>3. Press Sign in | patient1@demo.test / Passw0rd! | User lands on 'Find a provider'; header shows 'Signed in as Ali Khan (Patient)' | Positive | High | AuthenticationTests.TC01_PatientSignsInWithValidCredentials |
| TC-02 | US-01 | Sign in is rejected with a wrong password | Patient account exists | 1. Open /login<br>2. Enter a valid email and a wrong password<br>3. Press Sign in | patient1@demo.test / WrongPass1 | Error 'Invalid email or password' is shown; user stays on Sign in | Negative | High | AuthenticationTests.TC02_SignInRejectedWithWrongPassword |
| TC-03 | US-01 | Sign in with empty email and password | User is signed out | 1. Open /login<br>2. Leave both fields empty<br>3. Press Sign in | email = '', password = '' | Error 'Email and password are required' is shown | Edge | Medium | AuthenticationTests.TC03_SignInWithEmptyFieldsShowsValidation |
| TC-04 | US-02 | Sign out ends the session | Patient is signed in | 1. Press Log out<br>2. Open /my-appointments | patient1@demo.test | After Log out the Sign in page is shown; opening /my-appointments redirects back to Sign in | Positive | Medium | AuthenticationTests.TC04_SignOutEndsSession |
| TC-05 | US-02 | Session cookie is HttpOnly, SameSite=Lax and removed on sign out | Patient account exists; user is signed out | 1. Sign in as patient<br>2. Read the oas_session cookie from the browser context<br>3. Read document.cookie in the page<br>4. Log out and read the cookies again | patient1@demo.test | oas_session is HttpOnly with SameSite=Lax, is not visible in document.cookie, and is removed after Log out | Negative | Medium | AuthenticationTests.TC05_SessionCookieIsHttpOnlyAndClearedOnSignOut |
| TC-06 | US-03 | New patient registers and signs in | Email is not registered | 1. Open /register<br>2. Enter full name, new email and valid password<br>3. Press Create account<br>4. Sign in with the new account | Name 'Test Patient', email new.patient+<timestamp>@demo.test, password 'Secret123' | Message 'Account created. You can now sign in.'; sign-in succeeds and lands on Find a provider | Positive | Medium | AuthenticationTests.TC06_NewPatientRegistersAndSignsIn |
| TC-07 | US-03 | Registration with an existing email is rejected | patient1@demo.test already exists | 1. Open /register<br>2. Enter details using the existing email<br>3. Press Create account | patient1@demo.test / Secret123 | Error 'An account with this email already exists' | Negative | Medium | AuthenticationTests.TC07_RegistrationWithExistingEmailRejected |
| TC-08 | US-03 | Password of 7 characters is rejected (boundary) | Email is not registered | 1. Open /register<br>2. Enter a 7-character password<br>3. Press Create account | password 'Abc1234' (7 chars) | Error 'Password must be at least 8 characters'; account not created | Edge | Low | AuthenticationTests.TC08_PasswordShorterThan8CharsRejected |

## EP-02 Role-Based Access

| Test Case ID | Story | Scenario | Preconditions | Steps | Test Data | Expected Result | Type | Priority | Automated Test |
|---|---|---|---|---|---|---|---|---|---|
| TC-09 | US-04 | Provider lands on My schedule after sign in | Provider account exists | 1. Open /login<br>2. Sign in as provider | dr.smith@demo.test / Passw0rd! | 'My schedule' page is shown with nav link 'My schedule' only | Positive | High | RoleAccessTests.TC09_ProviderLandsOnMySchedule |
| TC-10 | US-04 | Admin lands on Admin dashboard after sign in | Admin account exists | 1. Open /login<br>2. Sign in as admin | admin@demo.test / Admin#2026 | 'Admin dashboard' page is shown | Positive | High | RoleAccessTests.TC10_AdminLandsOnAdminDashboard |
| TC-11 | US-05 | Anonymous user is sent to Sign in and returned to the requested page | User is signed out | 1. Open /my-appointments directly<br>2. Sign in as patient on the Sign in page | patient1@demo.test | Redirected to /login?next=/my-appointments; after sign in the 'My appointments' page is shown | Negative | High | RoleAccessTests.TC11_AnonymousUserRedirectedAndReturned |
| TC-12 | US-05 | Patient cannot open the Admin dashboard | Patient is signed in; at least one appointment exists | 1. Open /admin | patient1@demo.test | 'Access denied' alert shown; no 'All appointments' table rendered | Negative | Critical | RoleAccessTests.TC12_PatientCannotOpenAdminDashboard |
| TC-13 | US-05 | Patient cannot open the Provider schedule | Patient is signed in | 1. Open /provider | patient1@demo.test | 'Access denied' alert shown; no 'Schedule' table rendered | Negative | High | RoleAccessTests.TC13_PatientCannotOpenProviderSchedule |

## EP-03 Provider Search

| Test Case ID | Story | Scenario | Preconditions | Steps | Test Data | Expected Result | Type | Priority | Automated Test |
|---|---|---|---|---|---|---|---|---|---|
| TC-14 | US-06 | Search by specialty returns only matching providers | Patient is signed in | 1. Open Find a provider<br>2. Choose specialty Cardiology<br>3. Set date D+1<br>4. Press Search | Specialty = Cardiology, Date = D+1 | Exactly 2 results: Dr. John Smith and Dr. Raj Patel, each with '8 open slots' | Positive | High | ProviderSearchTests.TC14_SearchBySpecialtyReturnsOnlyMatchingProviders |
| TC-15 | US-07 | Search on the last day of the 7-day booking window | Patient is signed in | 1. Choose specialty Dermatology<br>2. Set date D+7<br>3. Press Search | Specialty = Dermatology, Date = D+7 | Dr. Emily Lee listed with '8 open slots' | Edge | Medium | ProviderSearchTests.TC15_SearchOnLastDayOfBookingWindow |
| TC-16 | US-08 | Search beyond the booking window shows no results | Patient is signed in | 1. Keep All specialties<br>2. Set date D+8<br>3. Press Search | Date = D+8 | Message 'No providers found for your search' | Edge | Medium | ProviderSearchTests.TC16_SearchBeyondWindowShowsNoResults |
| TC-17 | US-08 | Search for a past date is rejected | Patient is signed in | 1. Open /search?date=<D-1>&specialty=Cardiology | Date = D-1 | Error 'Date cannot be in the past'; no results listed | Negative | Medium | ProviderSearchTests.TC17_SearchForPastDateRejected |

## EP-04 Slot Viewing

| Test Case ID | Story | Scenario | Preconditions | Steps | Test Data | Expected Result | Type | Priority | Automated Test |
|---|---|---|---|---|---|---|---|---|---|
| TC-18 | US-09 | Open slots are listed in time order | Patient is signed in; no bookings exist | 1. Search Cardiology on D+1<br>2. Press 'View slots' for Dr. John Smith | Provider Dr. John Smith, Date D+1 | Heading 'Available slots', 'Dr. John Smith — Cardiology', 8 slot buttons 09:00 … 16:00 in ascending order | Positive | High | SlotViewingTests.TC18_OpenSlotsListedInTimeOrder |
| TC-19 | US-10 | A booked slot is hidden from other patients | patient2 has booked Dr. John Smith D+1 10:00 | 1. Sign in as patient1<br>2. View slots for Dr. John Smith on D+1 | Booked slot p-1 D+1 10:00 | 7 slots listed; 10:00 is not listed | Positive | High | SlotViewingTests.TC19_BookedSlotHiddenFromOtherPatients |
| TC-20 | US-10 | Today's slots that already started are hidden | Patient is signed in (check is independent of the time of day) | 1. View slots for Dr. John Smith for today (D)<br>2. Compare every listed slot time with the current time | Date = D | Every listed slot starts later than the current time; if none remain, "No open slots on this date" is shown | Edge | Medium | SlotViewingTests.TC20_SlotsThatAlreadyStartedAreHiddenToday |

## EP-05 Appointment Booking

| Test Case ID | Story | Scenario | Preconditions | Steps | Test Data | Expected Result | Type | Priority | Automated Test |
|---|---|---|---|---|---|---|---|---|---|
| TC-21 | US-11 | Patient books an open slot and sees the confirmation | Patient is signed in; slot is open | 1. Search Cardiology on D+1<br>2. View slots for Dr. John Smith<br>3. Select 11:00<br>4. Enter reason<br>5. Press Confirm booking<br>6. Open My appointments | Dr. John Smith, D+1 11:00, reason 'Chest pain follow-up' | 'Booking confirmed' with reference APT-nnnn, status Booked; My appointments lists the reference with status Booked | Positive | Critical | BookingTests.TC21_PatientBooksOpenSlotAndSeesConfirmation |
| TC-22 | US-12 | Second patient confirming a slot just taken is rejected (slot conflict) | patient1 has the confirmation page open for Dr. John Smith D+1 09:00 | 1. patient1 opens confirmation page for the slot<br>2. patient2 books the same slot (API)<br>3. patient1 presses Confirm booking | Slot p-1 D+1 09:00 | patient1 sees 'This slot is no longer available. Please choose another time.'; only one appointment exists for the slot | Negative | Critical | BookingTests.TC22_ConcurrentBookingOfSameSlotRejected |
| TC-23 | US-12 | Opening the confirmation page of a booked slot warns and rejects | patient2 has booked Dr. John Smith D+1 09:00 | 1. patient1 opens /confirm?slotId=<booked slot><br>2. Press Confirm booking | Slot p-1 D+1 09:00 | Warning 'This slot is no longer available' on load; pressing Confirm booking does not create a booking (error shown, no 'Booking confirmed') | Negative | High | BookingTests.TC23_DirectConfirmOfBookedSlotRejected |
| TC-24 | US-13 | Patient cannot book two providers at the same time | patient1 has booked Dr. John Smith D+1 09:00 | 1. View slots for Dr. Emily Lee on D+1<br>2. Select 09:00<br>3. Press Confirm booking | Dr. Emily Lee, D+1 09:00 | Error 'You already have an appointment at this time' | Negative | High | BookingTests.TC24_PatientCannotDoubleBookSameTime |
| TC-25 | US-14 | Reason of exactly 200 characters is accepted (boundary) | Patient is signed in | 1. Open confirmation page for an open slot<br>2. Enter a 200-character reason<br>3. Press Confirm booking | Reason = 'R' x 200 | 'Booking confirmed' shown | Edge | Low | BookingTests.TC25_ReasonOf200CharsAccepted |
| TC-26 | US-14 | Reason of 201 characters is rejected (boundary) | Patient is signed in | 1. Open confirmation page for an open slot<br>2. Enter a 201-character reason<br>3. Press Confirm booking | Reason = 'R' x 201 | Error 'Reason must be 200 characters or fewer'; no booking created | Edge | Medium | BookingTests.TC26_ReasonOf201CharsRejected |
| TC-27 | US-11 | Booking flow is completable with the keyboard only | Patient is signed in | 1. Open the slot list for Dr. John Smith on D+1<br>2. Using only Tab and Enter, select the 11:00 slot<br>3. Tab to the reason field and type a reason<br>4. Tab to Confirm booking and press Enter | Any open slot | Every control is reachable by keyboard; "Booking confirmed" is shown and the result is exposed as a role=status message | Positive | Medium | BookingTests.TC27_BookingFlowCompletableWithKeyboardOnly |

## EP-06 Cancellation & My Appointments

| Test Case ID | Story | Scenario | Preconditions | Steps | Test Data | Expected Result | Type | Priority | Automated Test |
|---|---|---|---|---|---|---|---|---|---|
| TC-28 | US-15 | My appointments shows details and statuses | patient1 has one Booked and one Cancelled appointment | 1. Open My appointments | Bookings p-1 D+1 09:00 (Booked), p-2 D+2 10:00 (Cancelled) | Table 'My appointments' with columns Reference, Provider, Specialty, Date, Time, Status, Actions; rows show Booked and Cancelled; Cancel only offered for Booked | Positive | High | CancellationTests.TC28_MyAppointmentsShowsDetailsAndStatuses |
| TC-29 | US-15 | Patient with no appointments sees an empty-state message | patient2 has no appointments | 1. Sign in as patient2<br>2. Open My appointments | patient2@demo.test | Message 'You have no appointments yet' | Edge | Low | CancellationTests.TC29_NoAppointmentsShowsEmptyState |
| TC-30 | US-15 | Past appointment shows as Completed | A booked appointment exists whose start time was 5 minutes ago (created through the test-support hook) | 1. Sign in as the patient<br>2. Open My appointments | Appointment created 5 minutes ahead via test-support API | Status shows Completed and no Cancel button is offered | Edge | Medium | CancellationTests.TC30_PastAppointmentShowsAsCompleted |
| TC-31 | US-16 | Patient cancels an appointment more than 2 hours ahead | patient1 has a Booked appointment on D+1 | 1. Open My appointments<br>2. Press Cancel for the appointment | Booking p-1 D+1 09:00 | Message 'Appointment APT-nnnn cancelled.'; status becomes Cancelled | Positive | Critical | CancellationTests.TC31_CancelMoreThanTwoHoursAhead |
| TC-32 | US-16 | Cancel just over the 2-hour cutoff is allowed (boundary) | patient1 has an appointment starting in 121 minutes | 1. Open My appointments<br>2. Press Cancel | minutesFromNow = 121 | Appointment is cancelled; status Cancelled | Edge | High | CancellationTests.TC32_CancelJustOverTwoHourCutoffAllowed |
| TC-33 | US-16 | Cancelled slot becomes available again | patient1 booked Dr. John Smith D+1 09:00 | 1. Cancel the appointment<br>2. View slots for Dr. John Smith on D+1 | Slot p-1 D+1 09:00 | 09:00 is listed again; 8 slots shown | Positive | Medium | CancellationTests.TC33_CancelledSlotBecomesAvailableAgain |
| TC-34 | US-17 | Cancel 90 minutes before start is blocked | patient1 has an appointment starting in 90 minutes | 1. Open My appointments<br>2. Press Cancel | minutesFromNow = 90 | Error 'Appointments can only be cancelled at least 2 hours before the start time'; status stays Booked | Negative | Critical | CancellationTests.TC34_CancelNinetyMinutesBeforeBlocked |
| TC-35 | US-17 | Cancel just under the 2-hour cutoff is blocked (boundary) | patient1 has an appointment starting in 119 minutes | 1. Open My appointments<br>2. Press Cancel | minutesFromNow = 119 | Error 'Appointments can only be cancelled at least 2 hours before the start time'; status stays Booked | Edge | High | CancellationTests.TC35_CancelJustUnderTwoHourCutoffBlocked |

## EP-07 Provider Schedule

| Test Case ID | Story | Scenario | Preconditions | Steps | Test Data | Expected Result | Type | Priority | Automated Test |
|---|---|---|---|---|---|---|---|---|---|
| TC-36 | US-18 | Provider sees own bookings with patient and reason only | patient1 booked Dr. John Smith D+1 09:00 with a reason; patient2 booked Dr. Emily Lee D+1 10:00 | 1. Sign in as dr.smith<br>2. View the Schedule table | Reason 'Annual check-up' | One row: patient 'Ali Khan', D+1 09:00, Booked, 'Annual check-up'; Sara Ahmed's booking with Dr. Lee is not shown | Positive | High | ProviderScheduleTests.TC36_ProviderSeesOwnBookingsOnly |
| TC-37 | US-19 | Provider adds an extra slot that patients can see | Provider is signed in | 1. Enter Slot date D+1 and Slot time 17:00<br>2. Press Add slot<br>3. Sign in as patient and view Dr. John Smith's slots on D+1 | D+1 17:00 | 'Slot added for <D+1> at 17:00.'; patient sees 9 slots including 17:00 | Positive | Medium | ProviderScheduleTests.TC37_ProviderAddsSlotVisibleToPatients |
| TC-38 | US-19 | Adding a duplicate slot is rejected | Default 09:00 slot exists on D+1 | 1. Enter Slot date D+1 and Slot time 09:00<br>2. Press Add slot | D+1 09:00 | Error 'A slot already exists at this date and time' | Negative | Medium | ProviderScheduleTests.TC38_DuplicateSlotRejected |

## EP-08 Admin Dashboard

| Test Case ID | Story | Scenario | Preconditions | Steps | Test Data | Expected Result | Type | Priority | Automated Test |
|---|---|---|---|---|---|---|---|---|---|
| TC-39 | US-20 | Admin sees all appointments and summary counts | 3 bookings across 2 patients and 3 providers, 1 cancelled | 1. Sign in as admin<br>2. View Admin dashboard | patient1: p-1 D+1 09:00, p-4 D+2 11:00 (cancelled); patient2: p-2 D+1 10:00 | Table 'All appointments' has 3 rows from both patients; Total 3, Booked 2, Cancelled 1, Completed 0 | Positive | High | AdminDashboardTests.TC39_AdminSeesAllAppointmentsAndCounts |
| TC-40 | US-20 | Admin filters appointments by status | Same data as TC-39 | 1. Choose Status = Cancelled<br>2. Press Apply filter | Status = Cancelled | Only 1 row shown and its status is Cancelled | Positive | Medium | AdminDashboardTests.TC40_AdminFiltersByStatus |
