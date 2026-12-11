# Requirements Traceability Matrix

Single living document, regenerated from `reports/*/results.trx` and `docs/data/defects.json`. Run 1 = baseline, Run 2 = run with the injected fault (slot-conflict check removed).

| Theme | Epic | User Story ID | User Story | Acceptance Criteria | Test Case ID | Test Scenario | Type | Priority | Automated (Yes/No) | Automated Test | Baseline Run (Run 1) | Fault-injected Run (Run 2) | Defect ID |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **EP-01 Authentication** | | | | | | | | | | | | | |
| TH-01 | EP-01 | US-01 | Sign in | AC-01.1, AC-01.2, AC-01.3 | TC-01 | Patient signs in with valid credentials | Positive | High | Yes | AuthenticationTests.TC01_PatientSignsInWithValidCredentials | Pass | Pass |  |
| TH-01 | EP-01 | US-01 | Sign in | AC-01.1, AC-01.2, AC-01.3 | TC-02 | Sign in is rejected with a wrong password | Negative | High | Yes | AuthenticationTests.TC02_SignInRejectedWithWrongPassword | Pass | Pass |  |
| TH-01 | EP-01 | US-01 | Sign in | AC-01.1, AC-01.2, AC-01.3 | TC-03 | Sign in with empty email and password | Edge | Medium | Yes | AuthenticationTests.TC03_SignInWithEmptyFieldsShowsValidation | Pass | Pass |  |
| TH-01 | EP-01 | US-02 | Sign out | AC-02.1, AC-02.2 | TC-04 | Sign out ends the session | Positive | Medium | Yes | AuthenticationTests.TC04_SignOutEndsSession | Pass | Pass |  |
| TH-01 | EP-01 | US-02 | Sign out | AC-02.1, AC-02.2 | TC-05 | Session cookie is HttpOnly, SameSite=Lax and removed on sign out | Negative | Medium | Yes | AuthenticationTests.TC05_SessionCookieIsHttpOnlyAndClearedOnSignOut | Pass | Pass |  |
| TH-01 | EP-01 | US-03 | Register as a patient | AC-03.1, AC-03.2, AC-03.3 | TC-06 | New patient registers and signs in | Positive | Medium | Yes | AuthenticationTests.TC06_NewPatientRegistersAndSignsIn | Pass | Pass |  |
| TH-01 | EP-01 | US-03 | Register as a patient | AC-03.1, AC-03.2, AC-03.3 | TC-07 | Registration with an existing email is rejected | Negative | Medium | Yes | AuthenticationTests.TC07_RegistrationWithExistingEmailRejected | Pass | Pass |  |
| TH-01 | EP-01 | US-03 | Register as a patient | AC-03.1, AC-03.2, AC-03.3 | TC-08 | Password of 7 characters is rejected (boundary) | Edge | Low | Yes | AuthenticationTests.TC08_PasswordShorterThan8CharsRejected | Pass | Pass |  |
| **EP-02 Role-Based Access** | | | | | | | | | | | | | |
| TH-01 | EP-02 | US-04 | Role-specific home page | AC-04.1, AC-04.2, AC-04.3 | TC-09 | Doctor lands on My schedule after sign in | Positive | High | Yes | RoleAccessTests.TC09_DoctorLandsOnMySchedule | Pass | Pass |  |
| TH-01 | EP-02 | US-04 | Role-specific home page | AC-04.1, AC-04.2, AC-04.3 | TC-10 | Admin lands on Admin dashboard after sign in | Positive | High | Yes | RoleAccessTests.TC10_AdminLandsOnAdminDashboard | Pass | Pass |  |
| TH-01 | EP-02 | US-05 | Protect pages by role | AC-05.1, AC-05.2, AC-05.3 | TC-11 | Anonymous user is sent to Sign in and returned to the requested page | Negative | High | Yes | RoleAccessTests.TC11_AnonymousUserRedirectedAndReturned | Pass | Pass |  |
| TH-01 | EP-02 | US-05 | Protect pages by role | AC-05.1, AC-05.2, AC-05.3 | TC-12 | Patient cannot open the Admin dashboard | Negative | Critical | Yes | RoleAccessTests.TC12_PatientCannotOpenAdminDashboard | Pass | Pass |  |
| TH-01 | EP-02 | US-05 | Protect pages by role | AC-05.1, AC-05.2, AC-05.3 | TC-13 | Patient cannot open the Doctor schedule | Negative | High | Yes | RoleAccessTests.TC13_PatientCannotOpenDoctorSchedule | Pass | Pass |  |
| **EP-03 Doctor Search** | | | | | | | | | | | | | |
| TH-02 | EP-03 | US-06 | Search by specialty | AC-06.1, AC-06.2 | TC-14 | Search by specialty returns only matching doctors | Positive | High | Yes | DoctorSearchTests.TC14_SearchBySpecialtyReturnsOnlyMatchingDoctors | Pass | Pass |  |
| TH-02 | EP-03 | US-07 | Search by date | AC-07.1, AC-07.2 | TC-15 | Search on the last day of the 7-day booking window | Edge | Medium | Yes | DoctorSearchTests.TC15_SearchOnLastDayOfBookingWindow | Pass | Pass |  |
| TH-02 | EP-03 | US-08 | Handle empty and invalid searches | AC-08.1, AC-08.2 | TC-16 | Search beyond the booking window shows no results | Edge | Medium | Yes | DoctorSearchTests.TC16_SearchBeyondWindowShowsNoResults | Pass | Pass |  |
| TH-02 | EP-03 | US-08 | Handle empty and invalid searches | AC-08.1, AC-08.2 | TC-17 | Search for a past date is rejected | Negative | Medium | Yes | DoctorSearchTests.TC17_SearchForPastDateRejected | Pass | Pass |  |
| **EP-04 Slot Viewing** | | | | | | | | | | | | | |
| TH-02 | EP-04 | US-09 | View open time slots | AC-09.1, AC-09.2 | TC-18 | Open slots are listed in time order | Positive | High | Yes | SlotViewingTests.TC18_OpenSlotsListedInTimeOrder | Pass | Pass |  |
| TH-02 | EP-04 | US-10 | Hide unavailable slots | AC-10.1, AC-10.2 | TC-19 | A booked slot is hidden from other patients | Positive | High | Yes | SlotViewingTests.TC19_BookedSlotHiddenFromOtherPatients | Pass | Pass |  |
| TH-02 | EP-04 | US-10 | Hide unavailable slots | AC-10.1, AC-10.2 | TC-20 | Today's slots that already started are hidden | Edge | Medium | Yes | SlotViewingTests.TC20_SlotsThatAlreadyStartedAreHiddenToday | Pass | Pass |  |
| **EP-05 Appointment Booking** | | | | | | | | | | | | | |
| TH-03 | EP-05 | US-11 | Book a slot | AC-11.1, AC-11.2 | TC-21 | Patient books an open slot and sees the confirmation | Positive | Critical | Yes | BookingTests.TC21_PatientBooksOpenSlotAndSeesConfirmation | Pass | Pass |  |
| TH-03 | EP-05 | US-11 | Book a slot | AC-11.1, AC-11.2 | TC-27 | Booking flow is completable with the keyboard only | Positive | Medium | Yes | BookingTests.TC27_BookingFlowCompletableWithKeyboardOnly | Pass | Pass |  |
| TH-03 | EP-05 | US-12 | Prevent double booking of a slot | AC-12.1, AC-12.2 | TC-22 | Second patient confirming a slot just taken is rejected (slot conflict) | Negative | Critical | Yes | BookingTests.TC22_ConcurrentBookingOfSameSlotRejected | Pass | Fail | DEF-001 |
| TH-03 | EP-05 | US-12 | Prevent double booking of a slot | AC-12.1, AC-12.2 | TC-23 | Opening the confirmation page of a booked slot warns and rejects | Negative | High | Yes | BookingTests.TC23_DirectConfirmOfBookedSlotRejected | Pass | Fail | DEF-001, DEF-002 |
| TH-03 | EP-05 | US-13 | Prevent overlapping appointments for a patient | AC-13.1 | TC-24 | Patient cannot book two doctors at the same time | Negative | High | Yes | BookingTests.TC24_PatientCannotDoubleBookSameTime | Pass | Pass |  |
| TH-03 | EP-05 | US-14 | Optional reason for visit | AC-14.1, AC-14.2 | TC-25 | Reason of exactly 200 characters is accepted (boundary) | Edge | Low | Yes | BookingTests.TC25_ReasonOf200CharsAccepted | Pass | Pass |  |
| TH-03 | EP-05 | US-14 | Optional reason for visit | AC-14.1, AC-14.2 | TC-26 | Reason of 201 characters is rejected (boundary) | Edge | Medium | Yes | BookingTests.TC26_ReasonOf201CharsRejected | Pass | Pass |  |
| **EP-06 Cancellation & My Appointments** | | | | | | | | | | | | | |
| TH-03 | EP-06 | US-15 | View my appointments | AC-15.1, AC-15.2, AC-15.3 | TC-28 | My appointments shows details and statuses | Positive | High | Yes | CancellationTests.TC28_MyAppointmentsShowsDetailsAndStatuses | Pass | Pass |  |
| TH-03 | EP-06 | US-15 | View my appointments | AC-15.1, AC-15.2, AC-15.3 | TC-29 | Patient with no appointments sees an empty-state message | Edge | Low | Yes | CancellationTests.TC29_NoAppointmentsShowsEmptyState | Pass | Pass |  |
| TH-03 | EP-06 | US-15 | View my appointments | AC-15.1, AC-15.2, AC-15.3 | TC-30 | Past appointment shows as Completed | Edge | Medium | Yes | CancellationTests.TC30_PastAppointmentShowsAsCompleted | Pass | Pass |  |
| TH-03 | EP-06 | US-16 | Cancel an appointment in time | AC-16.1, AC-16.2 | TC-31 | Patient cancels an appointment more than 2 hours ahead | Positive | Critical | Yes | CancellationTests.TC31_CancelMoreThanTwoHoursAhead | Pass | Pass |  |
| TH-03 | EP-06 | US-16 | Cancel an appointment in time | AC-16.1, AC-16.2 | TC-32 | Cancel just over the 2-hour cutoff is allowed (boundary) | Edge | High | Yes | CancellationTests.TC32_CancelJustOverTwoHourCutoffAllowed | Pass | Pass |  |
| TH-03 | EP-06 | US-16 | Cancel an appointment in time | AC-16.1, AC-16.2 | TC-33 | Cancelled slot becomes available again | Positive | Medium | Yes | CancellationTests.TC33_CancelledSlotBecomesAvailableAgain | Pass | Pass |  |
| TH-03 | EP-06 | US-17 | Block late cancellation | AC-17.1 | TC-34 | Cancel 90 minutes before start is blocked | Negative | Critical | Yes | CancellationTests.TC34_CancelNinetyMinutesBeforeBlocked | Pass | Pass |  |
| TH-03 | EP-06 | US-17 | Block late cancellation | AC-17.1 | TC-35 | Cancel just under the 2-hour cutoff is blocked (boundary) | Edge | High | Yes | CancellationTests.TC35_CancelJustUnderTwoHourCutoffBlocked | Pass | Pass |  |
| **EP-07 Doctor Schedule** | | | | | | | | | | | | | |
| TH-04 | EP-07 | US-18 | View my schedule | AC-18.1 | TC-36 | Doctor sees own bookings with patient and reason only | Positive | High | Yes | DoctorScheduleTests.TC36_DoctorSeesOwnBookingsOnly | Pass | Pass |  |
| TH-04 | EP-07 | US-19 | Add availability | AC-19.1, AC-19.2, AC-19.3 | TC-37 | Doctor adds an extra slot that patients can see | Positive | Medium | Yes | DoctorScheduleTests.TC37_DoctorAddsSlotVisibleToPatients | Pass | Pass |  |
| TH-04 | EP-07 | US-19 | Add availability | AC-19.1, AC-19.2, AC-19.3 | TC-38 | Adding a duplicate slot is rejected | Negative | Medium | Yes | DoctorScheduleTests.TC38_DuplicateSlotRejected | Pass | Pass |  |
| **EP-08 Admin Dashboard** | | | | | | | | | | | | | |
| TH-04 | EP-08 | US-20 | Monitor all appointments | AC-20.1, AC-20.2 | TC-39 | Admin sees all appointments and summary counts | Positive | High | Yes | AdminDashboardTests.TC39_AdminSeesAllAppointmentsAndCounts | Pass | Pass |  |
| TH-04 | EP-08 | US-20 | Monitor all appointments | AC-20.1, AC-20.2 | TC-40 | Admin filters appointments by status | Positive | Medium | Yes | AdminDashboardTests.TC40_AdminFiltersByStatus | Pass | Pass |  |
