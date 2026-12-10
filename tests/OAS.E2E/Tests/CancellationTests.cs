using OAS.E2E.Infrastructure;
using OAS.E2E.Pages;

namespace OAS.E2E.Tests;

/// <summary>EP-06 Cancellation &amp; My Appointments (US-15, US-16, US-17).</summary>
[TestFixture]
[Category("EP-06")]
public class CancellationTests : BaseTest
{
    private const string LateCancelMessage = "Appointments can only be cancelled at least 2 hours before the start time";

    [Test, Property("TestCase", "TC-28"), Property("Story", "US-15")]
    public async Task TC28_MyAppointmentsShowsDetailsAndStatuses()
    {
        var booked = await Api.BookAsync(Accounts.Patient1, Providers.SlotId(Providers.SmithId, Day(1), "09:00"));
        var toCancel = await Api.BookAsync(Accounts.Patient1, Providers.SlotId(Providers.LeeId, Day(2), "10:00"));
        await Api.CancelAsync(Accounts.Patient1, toCancel.GetProperty("id").GetString()!);
        var bookedRef = booked.GetProperty("reference").GetString()!;
        var cancelledRef = toCancel.GetProperty("reference").GetString()!;

        await SignInAsync(Accounts.Patient1);
        var mine = new MyAppointmentsPage(Page);
        await mine.GotoAsync();

        await Expect(mine.ColumnHeaders).ToHaveTextAsync(new[] { "Reference", "Provider", "Specialty", "Date", "Time", "Status", "Actions" });
        await Expect(mine.DataRows).ToHaveCountAsync(2);
        await Expect(mine.Row(bookedRef)).ToContainTextAsync("Dr. John Smith");
        await Expect(mine.Row(bookedRef)).ToContainTextAsync(Day(1));
        await Expect(mine.StatusCell(bookedRef)).ToHaveTextAsync("Booked");
        await Expect(mine.StatusCell(cancelledRef)).ToHaveTextAsync("Cancelled");
        await Expect(mine.CancelButton(bookedRef)).ToBeVisibleAsync();
        await Expect(mine.CancelButton(cancelledRef)).ToHaveCountAsync(0);
    }

    [Test, Property("TestCase", "TC-29"), Property("Story", "US-15")]
    public async Task TC29_NoAppointmentsShowsEmptyState()
    {
        await SignInAsync(Accounts.Patient2);
        var mine = new MyAppointmentsPage(Page);
        await mine.GotoAsync();
        await Expect(mine.EmptyState).ToBeVisibleAsync();
        await Expect(mine.Table).ToHaveCountAsync(0);
    }

    [Test, Property("TestCase", "TC-30"), Property("Story", "US-15")]
    public async Task TC30_PastAppointmentShowsAsCompleted()
    {
        // Test-support hook creates a booked appointment whose start time was 5 minutes ago.
        var appt = await Api.CreateAppointmentInMinutesAsync(Accounts.Patient1, Providers.KhanId, -5);
        var reference = appt.GetProperty("reference").GetString()!;
        await SignInAsync(Accounts.Patient1);
        var mine = new MyAppointmentsPage(Page);
        await mine.GotoAsync();

        await Expect(mine.StatusCell(reference)).ToHaveTextAsync("Completed");
        await Expect(mine.CancelButton(reference)).ToHaveCountAsync(0);
    }

    [Test, Property("TestCase", "TC-31"), Property("Story", "US-16")]
    public async Task TC31_CancelMoreThanTwoHoursAhead()
    {
        var appt = await Api.BookAsync(Accounts.Patient1, Providers.SlotId(Providers.SmithId, Day(1), "09:00"));
        var reference = appt.GetProperty("reference").GetString()!;
        await SignInAsync(Accounts.Patient1);
        var mine = new MyAppointmentsPage(Page);
        await mine.GotoAsync();

        await mine.CancelAsync(reference);
        await Expect(mine.StatusMessage).ToHaveTextAsync($"Appointment {reference} cancelled.");
        await Expect(mine.StatusCell(reference)).ToHaveTextAsync("Cancelled");
        await Expect(mine.CancelButton(reference)).ToHaveCountAsync(0);
    }

    [Test, Property("TestCase", "TC-32"), Property("Story", "US-16")]
    public async Task TC32_CancelJustOverTwoHourCutoffAllowed()
    {
        var appt = await Api.CreateAppointmentInMinutesAsync(Accounts.Patient1, Providers.KhanId, 121);
        var reference = appt.GetProperty("reference").GetString()!;
        await SignInAsync(Accounts.Patient1);
        var mine = new MyAppointmentsPage(Page);
        await mine.GotoAsync();

        await mine.CancelAsync(reference);
        await Expect(mine.StatusCell(reference)).ToHaveTextAsync("Cancelled");
    }

    [Test, Property("TestCase", "TC-33"), Property("Story", "US-16")]
    public async Task TC33_CancelledSlotBecomesAvailableAgain()
    {
        var appt = await Api.BookAsync(Accounts.Patient1, Providers.SlotId(Providers.SmithId, Day(1), "09:00"));
        var reference = appt.GetProperty("reference").GetString()!;
        await SignInAsync(Accounts.Patient1);

        var slots = new SlotPickerPage(Page);
        await slots.GotoAsync(Providers.SmithId, Day(1));
        Assert.That(await slots.SlotTimesAsync(), Does.Not.Contain("09:00"));

        var mine = new MyAppointmentsPage(Page);
        await mine.GotoAsync();
        await mine.CancelAsync(reference);
        await Expect(mine.StatusCell(reference)).ToHaveTextAsync("Cancelled");

        await slots.GotoAsync(Providers.SmithId, Day(1));
        var times = await slots.SlotTimesAsync();
        Assert.That(times, Does.Contain("09:00"));
        Assert.That(times, Has.Count.EqualTo(8));
    }

    [Test, Property("TestCase", "TC-34"), Property("Story", "US-17")]
    public async Task TC34_CancelNinetyMinutesBeforeBlocked()
    {
        var appt = await Api.CreateAppointmentInMinutesAsync(Accounts.Patient1, Providers.KhanId, 90);
        var reference = appt.GetProperty("reference").GetString()!;
        await SignInAsync(Accounts.Patient1);
        var mine = new MyAppointmentsPage(Page);
        await mine.GotoAsync();

        await mine.CancelAsync(reference);
        await Expect(mine.ErrorAlert).ToHaveTextAsync(LateCancelMessage);
        await Page.ReloadAsync();
        await Expect(mine.StatusCell(reference)).ToHaveTextAsync("Booked");
    }

    [Test, Property("TestCase", "TC-35"), Property("Story", "US-17")]
    public async Task TC35_CancelJustUnderTwoHourCutoffBlocked()
    {
        var appt = await Api.CreateAppointmentInMinutesAsync(Accounts.Patient1, Providers.KhanId, 119);
        var reference = appt.GetProperty("reference").GetString()!;
        await SignInAsync(Accounts.Patient1);
        var mine = new MyAppointmentsPage(Page);
        await mine.GotoAsync();

        await mine.CancelAsync(reference);
        await Expect(mine.ErrorAlert).ToHaveTextAsync(LateCancelMessage);
        await Expect(mine.StatusCell(reference)).ToHaveTextAsync("Booked");
    }
}
