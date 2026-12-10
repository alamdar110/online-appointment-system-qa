using OAS.E2E.Infrastructure;
using OAS.E2E.Pages;

namespace OAS.E2E.Tests;

/// <summary>EP-04 Slot Viewing (US-09, US-10). TC-20 is manual (depends on wall-clock time).</summary>
[TestFixture]
[Category("EP-04")]
public class SlotViewingTests : BaseTest
{
    private static readonly string[] AllDaySlots = { "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00" };

    [Test, Property("TestCase", "TC-18"), Property("Story", "US-09")]
    public async Task TC18_OpenSlotsListedInTimeOrder()
    {
        await SignInAsync(Accounts.Patient1);
        var search = new SearchPage(Page);
        await search.SearchAsync("Cardiology", Day(1));
        var slots = await search.OpenSlotsAsync("Dr. John Smith");

        await Expect(slots.MainHeading).ToHaveTextAsync("Available slots");
        await Expect(Page.GetByText("Dr. John Smith — Cardiology")).ToBeVisibleAsync();
        Assert.That(await slots.SlotTimesAsync(), Is.EqualTo(AllDaySlots));
    }

    [Test, Property("TestCase", "TC-19"), Property("Story", "US-10")]
    public async Task TC19_BookedSlotHiddenFromOtherPatients()
    {
        await Api.BookAsync(Accounts.Patient2, Providers.SlotId(Providers.SmithId, Day(1), "10:00"));
        await SignInAsync(Accounts.Patient1);

        var slots = new SlotPickerPage(Page);
        await slots.GotoAsync(Providers.SmithId, Day(1));
        var times = await slots.SlotTimesAsync();

        Assert.That(times, Has.Count.EqualTo(7));
        Assert.That(times, Does.Not.Contain("10:00"));
        await Expect(slots.SlotButton("10:00")).ToHaveCountAsync(0);
    }
}
