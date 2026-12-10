using OAS.E2E.Infrastructure;
using OAS.E2E.Pages;

namespace OAS.E2E.Tests;

/// <summary>EP-07 Provider Schedule (US-18, US-19).</summary>
[TestFixture]
[Category("EP-07")]
public class ProviderScheduleTests : BaseTest
{
    [Test, Property("TestCase", "TC-36"), Property("Story", "US-18")]
    public async Task TC36_ProviderSeesOwnBookingsOnly()
    {
        await Api.BookAsync(Accounts.Patient1, Providers.SlotId(Providers.SmithId, Day(1), "09:00"), "Annual check-up");
        await Api.BookAsync(Accounts.Patient2, Providers.SlotId(Providers.LeeId, Day(1), "10:00"), "Rash");
        await SignInAsync(Accounts.DrSmith);

        var schedule = new ProviderSchedulePage(Page);
        await Expect(schedule.DataRows).ToHaveCountAsync(1);
        var row = schedule.DataRows.First;
        await Expect(row).ToContainTextAsync("Ali Khan");
        await Expect(row).ToContainTextAsync(Day(1));
        await Expect(row).ToContainTextAsync("09:00");
        await Expect(row).ToContainTextAsync("Booked");
        await Expect(row).ToContainTextAsync("Annual check-up");
        await Expect(schedule.ScheduleTable).Not.ToContainTextAsync("Sara Ahmed");
    }

    [Test, Property("TestCase", "TC-37"), Property("Story", "US-19")]
    public async Task TC37_ProviderAddsSlotVisibleToPatients()
    {
        await SignInAsync(Accounts.DrSmith);
        var schedule = new ProviderSchedulePage(Page);
        await schedule.AddSlotAsync(Day(1), "17:00");
        await Expect(schedule.StatusMessage).ToHaveTextAsync($"Slot added for {Day(1)} at 17:00.");

        await schedule.LogOutAsync();
        await SignInAsync(Accounts.Patient1);
        var slots = new SlotPickerPage(Page);
        await slots.GotoAsync(Providers.SmithId, Day(1));
        var times = await slots.SlotTimesAsync();
        Assert.That(times, Has.Count.EqualTo(9));
        Assert.That(times.Last(), Is.EqualTo("17:00"));
    }

    [Test, Property("TestCase", "TC-38"), Property("Story", "US-19")]
    public async Task TC38_DuplicateSlotRejected()
    {
        await SignInAsync(Accounts.DrSmith);
        var schedule = new ProviderSchedulePage(Page);
        await schedule.AddSlotAsync(Day(1), "09:00");
        await Expect(schedule.ErrorAlert).ToHaveTextAsync("A slot already exists at this date and time");
    }
}
