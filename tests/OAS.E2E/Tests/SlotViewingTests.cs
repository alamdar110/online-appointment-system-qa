using OAS.E2E.Infrastructure;
using OAS.E2E.Pages;

namespace OAS.E2E.Tests;

/// <summary>EP-04 Slot Viewing (US-09, US-10).</summary>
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

    [Test, Property("TestCase", "TC-20"), Property("Story", "US-10")]
    public async Task TC20_SlotsThatAlreadyStartedAreHiddenToday()
    {
        await SignInAsync(Accounts.Patient1);
        var slots = new SlotPickerPage(Page);
        await slots.GotoAsync(Providers.SmithId, Today);
        await Page.WaitForLoadStateAsync(LoadState.NetworkIdle);

        // Browser and server both run in Asia/Karachi inside the containers, so compare against the browser clock.
        var now = await Page.EvaluateAsync<string>("(() => { const d = new Date(); return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); })()");
        var times = (await slots.SlotButtons.AllInnerTextsAsync()).Select(t => t.Trim()).ToList();
        Assert.That(times.All(t => string.CompareOrdinal(t, now) > 0), Is.True,
            $"slots listed for today must start after now ({now}); got: {string.Join(", ", times)}");
        if (times.Count == 0) await Expect(slots.StatusMessage).ToContainTextAsync("No open slots on this date");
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
