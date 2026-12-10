using System.Text.RegularExpressions;
using OAS.E2E.Infrastructure;
using OAS.E2E.Pages;

namespace OAS.E2E.Tests;

/// <summary>EP-05 Appointment Booking (US-11 .. US-14).</summary>
[TestFixture]
[Category("EP-05")]
public class BookingTests : BaseTest
{
    [Test, Property("TestCase", "TC-21"), Property("Story", "US-11")]
    public async Task TC21_PatientBooksOpenSlotAndSeesConfirmation()
    {
        await SignInAsync(Accounts.Patient1);
        var search = new SearchPage(Page);
        await search.SearchAsync("Cardiology", Day(1));
        var slots = await search.OpenSlotsAsync("Dr. John Smith");
        var confirm = await slots.PickSlotAsync("11:00");

        await Expect(confirm.MainHeading).ToHaveTextAsync("Confirm your booking");
        await Expect(confirm.Details).ToContainTextAsync("Dr. John Smith");
        await Expect(confirm.Details).ToContainTextAsync(Day(1));
        await confirm.ConfirmAsync("Chest pain follow-up");

        await Expect(confirm.ConfirmedHeading).ToBeVisibleAsync();
        var reference = await confirm.BookingReferenceAsync();
        Assert.That(reference, Does.Match(@"^APT-\d+$"));
        await Expect(confirm.BookedDetails).ToContainTextAsync("11:00");
        await Expect(confirm.BookedDetails).ToContainTextAsync("Booked");

        await confirm.ViewMyAppointmentsLink.ClickAsync();
        var mine = new MyAppointmentsPage(Page);
        await Expect(mine.Row(reference)).ToContainTextAsync("Dr. John Smith");
        await Expect(mine.StatusCell(reference)).ToHaveTextAsync("Booked");
    }

    [Test, Property("TestCase", "TC-22"), Property("Story", "US-12")]
    public async Task TC22_ConcurrentBookingOfSameSlotRejected()
    {
        var slotId = Providers.SlotId(Providers.SmithId, Day(1), "09:00");
        await SignInAsync(Accounts.Patient1);
        var confirm = new BookingConfirmationPage(Page);
        await confirm.GotoAsync(slotId);
        await Expect(confirm.Details).ToContainTextAsync("09:00");
        await Expect(confirm.ErrorAlert).ToHaveCountAsync(0); // slot is open when the page is loaded

        // Another patient takes the slot while patient1 is still on the confirmation page.
        await Api.BookAsync(Accounts.Patient2, slotId);

        await confirm.ConfirmAsync();
        await Expect(confirm.ErrorAlert).ToHaveTextAsync("This slot is no longer available. Please choose another time.");
        await Expect(confirm.ConfirmedHeading).ToHaveCountAsync(0);
        Assert.That(await Api.CountAppointmentsForSlotAsync(slotId), Is.EqualTo(1), "slot must hold exactly one active appointment");
    }

    [Test, Property("TestCase", "TC-23"), Property("Story", "US-12")]
    public async Task TC23_DirectConfirmOfBookedSlotRejected()
    {
        var slotId = Providers.SlotId(Providers.SmithId, Day(1), "09:00");
        await Api.BookAsync(Accounts.Patient2, slotId);
        await SignInAsync(Accounts.Patient1);

        var confirm = new BookingConfirmationPage(Page);
        await confirm.GotoAsync(slotId);
        await Expect(confirm.ErrorAlert).ToContainTextAsync("This slot is no longer available");

        await confirm.ConfirmAsync();
        await Expect(confirm.ErrorAlert).ToContainTextAsync("This slot is no longer available");
        await Expect(confirm.ConfirmedHeading).ToHaveCountAsync(0);
        Assert.That(await Api.CountAppointmentsForSlotAsync(slotId), Is.EqualTo(1));
    }

    [Test, Property("TestCase", "TC-24"), Property("Story", "US-13")]
    public async Task TC24_PatientCannotDoubleBookSameTime()
    {
        await Api.BookAsync(Accounts.Patient1, Providers.SlotId(Providers.SmithId, Day(1), "09:00"));
        await SignInAsync(Accounts.Patient1);

        var slots = new SlotPickerPage(Page);
        await slots.GotoAsync(Providers.LeeId, Day(1));
        var confirm = await slots.PickSlotAsync("09:00");
        await confirm.ConfirmAsync();

        await Expect(confirm.ErrorAlert).ToHaveTextAsync("You already have an appointment at this time");
        await Expect(confirm.ConfirmedHeading).ToHaveCountAsync(0);
    }

    [Test, Property("TestCase", "TC-25"), Property("Story", "US-14")]
    public async Task TC25_ReasonOf200CharsAccepted()
    {
        await SignInAsync(Accounts.Patient1);
        var confirm = new BookingConfirmationPage(Page);
        await confirm.GotoAsync(Providers.SlotId(Providers.PatelId, Day(2), "14:00"));
        await confirm.ConfirmAsync(new string('R', 200));

        await Expect(confirm.ConfirmedHeading).ToBeVisibleAsync();
        await Expect(confirm.StatusMessage).ToContainTextAsync(new Regex(@"APT-\d+"));
    }

    [Test, Property("TestCase", "TC-26"), Property("Story", "US-14")]
    public async Task TC26_ReasonOf201CharsRejected()
    {
        await SignInAsync(Accounts.Patient1);
        var confirm = new BookingConfirmationPage(Page);
        await confirm.GotoAsync(Providers.SlotId(Providers.PatelId, Day(2), "14:00"));
        await confirm.ConfirmAsync(new string('R', 201));

        await Expect(confirm.ErrorAlert).ToHaveTextAsync("Reason must be 200 characters or fewer");
        await Expect(confirm.ConfirmedHeading).ToHaveCountAsync(0);
    }

    [Test, Property("TestCase", "TC-27"), Property("Story", "US-11")]
    public async Task TC27_BookingFlowCompletableWithKeyboardOnly()
    {
        await SignInAsync(Accounts.Patient1);
        var slots = new SlotPickerPage(Page);
        await slots.GotoAsync(Providers.SmithId, Day(1));
        await Expect(slots.SlotButtons.First).ToBeVisibleAsync();

        // Reach the 11:00 slot using only Tab / Enter.
        await TabToAsync("document.activeElement.getAttribute('aria-label') && document.activeElement.getAttribute('aria-label').startsWith('Book 11:00')");
        await Page.Keyboard.PressAsync("Enter");
        var confirm = new BookingConfirmationPage(Page);
        await Expect(confirm.MainHeading).ToHaveTextAsync("Confirm your booking");
        await Expect(confirm.Details).ToContainTextAsync("Provider");

        await TabToAsync("document.activeElement.id === 'reason'");
        await Page.Keyboard.TypeAsync("Keyboard-only booking");
        await TabToAsync("document.activeElement.innerText.trim() === 'Confirm booking'");
        await Page.Keyboard.PressAsync("Enter");

        await Expect(confirm.ConfirmedHeading).ToBeVisibleAsync();
        // The result is exposed as role=status so assistive technology announces it.
        await Expect(confirm.StatusMessage).ToContainTextAsync("Your appointment is booked");
    }
}
