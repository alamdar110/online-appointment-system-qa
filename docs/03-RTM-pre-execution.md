# Requirements Traceability Matrix

Generated before execution - Status and Defect ID intentionally blank.

| Theme | Epic | User Story ID | User Story | Acceptance Criteria | Test Case ID | Test Scenario | Type | Priority | Automated (Yes/No) | Automated Test | Status | Defect ID |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **EP-01 Authentication** | | | | | | | | | | | | |
| TH-01 | EP-01 | US-01 | Sign in | AC-01.1, AC-01.2, AC-01.3 | TC-01 | Patient signs in with valid credentials | Positive | High | Yes | AuthenticationTests.TC01_PatientSignsInWithValidCredentials |  |  |
| TH-01 | EP-01 | US-01 | Sign in | AC-01.1, AC-01.2, AC-01.3 | TC-02 | Sign in is rejected with a wrong password | Negative | High | Yes | AuthenticationTests.TC02_SignInRejectedWithWrongPassword |  |  |
| TH-01 | EP-01 | US-01 | Sign in | AC-01.1, AC-01.2, AC-01.3 | TC-03 | Sign in with empty email and password | Edge | Medium | Yes | AuthenticationTests.TC03_SignInWithEmptyFieldsShowsValidation |  |  |
| TH-01 | EP-01 | US-02 | Sign out | AC-02.1, AC-02.2 | TC-04 | Sign out ends the session | Positive | Medium | Yes | AuthenticationTests.TC04_SignOutEndsSession |  |  |
| TH-01 | EP-01 | US-02 | Sign out | AC-02.1, AC-02.2 | TC-05 | Session cookie is HttpOnly, SameSite=Lax and removed on sign out | Negative | Medium | Yes | AuthenticationTests.TC05_SessionCookieIsHttpOnlyAndClearedOnSignOut |  |  |
| TH-01 | EP-01 | US-03 | Register as a patient | AC-03.1, AC-03.2, AC-03.3 | TC-06 | New patient registers and signs in | Positive | Medium | Yes | AuthenticationTests.TC06_NewPatientRegistersAndSignsIn |  |  |
| TH-01 | EP-01 | US-03 | Register as a patient | AC-03.1, AC-03.2, AC-03.3 | TC-07 | Registration with an existing email is rejected | Negative | Medium | Yes | AuthenticationTests.TC07_RegistrationWithExistingEmailRejected |  |  |
| TH-01 | EP-01 | US-03 | Register as a patient | AC-03.1, AC-03.2, AC-03.3 | TC-08 | Password of 7 characters is rejected (boundary) | Edge | Low | Yes | AuthenticationTests.TC08_PasswordShorterThan8CharsRejected |  |  |
| **EP-02 Role-Based Access** | | | | | | | | | | | | |
| TH-01 | EP-02 | US-04 | Role-specific home page | AC-04.1, AC-04.2, AC-04.3 | TC-09 | Provider lands on My schedule after sign in | Positive | High | Yes | RoleAccessTests.TC09_ProviderLandsOnMySchedule |  |  |
| TH-01 | EP-02 | US-04 | Role-specific home page | AC-04.1, AC-04.2, AC-04.3 | TC-10 | Admin lands on Admin dashboard after sign in | Positive | High | Yes | RoleAccessTests.TC10_AdminLandsOnAdminDashboard |  |  |
| TH-01 | EP-02 | US-05 | Protect pages by role | AC-05.1, AC-05.2, AC-05.3 | TC-11 | Anonymous user is sent to Sign in and returned to the requested page | Negative | High | Yes | RoleAccessTests.TC11_AnonymousUserRedirectedAndReturned |  |  |
| TH-01 | EP-02 | US-05 | Protect pages by role | AC-05.1, AC-05.2, AC-05.3 | TC-12 | Patient cannot open the Admin dashboard | Negative | Critical | Yes | RoleAccessTests.TC12_PatientCannotOpenAdminDashboard |  |  |
| TH-01 | EP-02 | US-05 | Protect pages by role | AC-05.1, AC-05.2, AC-05.3 | TC-13 | Patient cannot open the Provider schedule | Negative | High | Yes | RoleAccessTests.TC13_PatientCannotOpenProviderSchedule |  |  |
| **EP-03 Provider Search** | | | | | | | | | | | | |
| TH-02 | EP-03 | US-06 | Search by specialty | AC-06.1, AC-06.2 | TC-14 | Search by specialty returns only matching providers | Positive | High | Yes | ProviderSearchTests.TC14_SearchBySpecialtyReturnsOnlyMatchingProviders |  |  |
| TH-02 | EP-03 | US-07 | Search by date | AC-07.1, AC-07.2 | TC-15 | Search on the last day of the 7-day booking window | Edge | Medium | Yes | ProviderSearchTests.TC15_SearchOnLastDayOfBookingWindow |  |  |
| TH-02 | EP-03 | US-08 | Handle empty and invalid searches | AC-08.1, AC-08.2 | TC-16 | Search beyond the booking window shows no results | Edge | Medium | Yes | ProviderSearchTests.TC16_SearchBeyondWindowShowsNoResults |  |  |
| TH-02 | EP-03 | US-08 | Handle empty and invalid searches | AC-08.1, AC-08.2 | TC-17 | Search for a past date is rejected | Negative | Medium | Yes | ProviderSearchTests.TC17_SearchForPastDateRejected |  |  |
| **EP-04 Slot Viewing** | | | | | | | | | | | | |
| TH-02 | EP-04 | US-09 | View open time slots | AC-09.1, AC-09.2 | TC-18 | Open slots are listed in time order | Positive | High | Yes | SlotViewingTests.TC18_OpenSlotsListedInTimeOrder |  |  |
| TH-02 | EP-04 | US-10 | Hide unavailable slots | AC-10.1, AC-10.2 | TC-19 | A booked slot is hidden from other patients | Positive | High | Yes | SlotViewingTests.TC19_BookedSlotHiddenFromOtherPatients |  |  |
| TH-02 | EP-04 | US-10 | Hide unavailable slots | AC-10.1, AC-10.2 | TC-20 | Today's slots that already started are hidden | Edge | Medium | Yes | SlotViewingTests.TC20_SlotsThatAlreadyStartedAreHiddenToday |  |  |
| **EP-05 Appointment Booking** | | | | | | | | | | | | |
| TH-03 | EP-05 | US-11 | Book a slot | AC-11.1, AC-11.2 | TC-21 | Patient books an open slot and sees the confirmation | Positive | Critical | Yes | BookingTests.TC21_PatientBooksOpenSlotAndSeesConfirmation |  |  |
| TH-03 | EP-05 | US-11 | Book a slot | AC-11.1, AC-11.2 | TC-27 | Booking flow is completable with the keyboard only | Positive | Medium | Yes | BookingTests.TC27_BookingFlowCompletableWithKeyboardOnly |  |  |
| TH-03 | EP-05 | US-12 | Prevent double booking of a slot | AC-12.1, AC-12.2 | TC-22 | Second patient confirming a slot just taken is rejected (slot conflict) | Negative | Critical | Yes | BookingTests.TC22_ConcurrentBookingOfSameSlotRejected |  |  |
| TH-03 | EP-05 | US-12 | Prevent double booking of a slot | AC-12.1, AC-12.2 | TC-23 | Opening the confirmation page of a booked slot warns and rejects | Negative | High | Yes | BookingTests.TC23_DirectConfirmOfBookedSlotRejected |  |  |
| TH-03 | EP-05 | US-13 | Prevent overlapping appointments for a patient | AC-13.1 | TC-24 | Patient cannot book two providers at the same time | Negative | High | Yes | BookingTests.TC24_PatientCannotDoubleBookSameTime |  |  |
| TH-03 | EP-05 | US-14 | Optional reason for visit | AC-14.1, AC-14.2 | TC-25 | Reason of exactly 200 characters is accepted (boundary) | Edge | Low | Yes | BookingTests.TC25_ReasonOf200CharsAccepted |  |  |
| TH-03 | EP-05 | US-14 | Optional reason for visit | AC-14.1, AC-14.2 | TC-26 | Reason of 201 characters is rejected (boundary) | Edge | Medium | Yes | BookingTests.TC26_ReasonOf201CharsRejected |  |  |
| **EP-06 Cancellation & My Appointments** | | | | | | | | | | | | |
| TH-03 | EP-06 | US-15 | View my appointments | AC-15.1, AC-15.2, AC-15.3 | TC-28 | My appointments shows details and statuses | Positive | High | Yes | CancellationTests.TC28_MyAppointmentsShowsDetailsAndStatuses |  |  |
| TH-03 | EP-06 | US-15 | View my appointments | AC-15.1, AC-15.2, AC-15.3 | TC-29 | Patient with no appointments sees an empty-state message | Edge | Low | Yes | CancellationTests.TC29_NoAppointmentsShowsEmptyState |  |  |
| TH-03 | EP-06 | US-15 | View my appointments | AC-15.1, AC-15.2, AC-15.3 | TC-30 | Past appointment shows as Completed | Edge | Medium | Yes | CancellationTests.TC30_PastAppointmentShowsAsCompleted |  |  |
| TH-03 | EP-06 | US-16 | Cancel an appointment in time | AC-16.1, AC-16.2 | TC-31 | Patient cancels an appointment more than 2 hours ahead | Positive | Critical | Yes | CancellationTests.TC31_CancelMoreThanTwoHoursAhead |  |  |
| TH-03 | EP-06 | US-16 | Cancel an appointment in time | AC-16.1, AC-16.2 | TC-32 | Cancel just over the 2-hour cutoff is allowed (boundary) | Edge | High | Yes | CancellationTests.TC32_CancelJustOverTwoHourCutoffAllowed |  |  |
| TH-03 | EP-06 | US-16 | Cancel an appointment in time | AC-16.1, AC-16.2 | TC-33 | Cancelled slot becomes available again | Positive | Medium | Yes | CancellationTests.TC33_CancelledSlotBecomesAvailableAgain |  |  |
| TH-03 | EP-06 | US-17 | Block late cancellation | AC-17.1 | TC-34 | Cancel 90 minutes before start is blocked | Negative | Critical | Yes | CancellationTests.TC34_CancelNinetyMinutesBeforeBlocked |  |  |
| TH-03 | EP-06 | US-17 | Block late cancellation | AC-17.1 | TC-35 | Cancel just under the 2-hour cutoff is blocked (boundary) | Edge | High | Yes | CancellationTests.TC35_CancelJustUnderTwoHourCutoffBlocked |  |  |
| **EP-07 Provider Schedule** | | | | | | | | | | | | |
| TH-04 | EP-07 | US-18 | View my schedule | AC-18.1 | TC-36 | Provider sees own bookings with patient and reason only | Positive | High | Yes | ProviderScheduleTests.TC36_ProviderSeesOwnBookingsOnly |  |  |
| TH-04 | EP-07 | US-19 | Add availability | AC-19.1, AC-19.2, AC-19.3 | TC-37 | Provider adds an extra slot that patients can see | Positive | Medium | Yes | ProviderScheduleTests.TC37_ProviderAddsSlotVisibleToPatients |  |  |
| TH-04 | EP-07 | US-19 | Add availability | AC-19.1, AC-19.2, AC-19.3 | TC-38 | Adding a duplicate slot is rejected | Negative | Medium | Yes | ProviderScheduleTests.TC38_DuplicateSlotRejected |  |  |
| **EP-08 Admin Dashboard** | | | | | | | | | | | | |
| TH-04 | EP-08 | US-20 | Monitor all appointments | AC-20.1, AC-20.2 | TC-39 | Admin sees all appointments and summary counts | Positive | High | Yes | AdminDashboardTests.TC39_AdminSeesAllAppointmentsAndCounts |  |  |
| TH-04 | EP-08 | US-20 | Monitor all appointments | AC-20.1, AC-20.2 | TC-40 | Admin filters appointments by status | Positive | Medium | Yes | AdminDashboardTests.TC40_AdminFiltersByStatus |  |  |
