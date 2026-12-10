using OAS.E2E.Infrastructure;
using OAS.E2E.Pages;

namespace OAS.E2E.Tests;

/// <summary>EP-08 Admin Dashboard (US-20).</summary>
[TestFixture]
[Category("EP-08")]
public class AdminDashboardTests : BaseTest
{
    private string _cancelledRef = null!;

    [SetUp]
    public async Task ArrangeAppointments()
    {
        await Api.BookAsync(Accounts.Patient1, Providers.SlotId(Providers.SmithId, Day(1), "09:00"));
        await Api.BookAsync(Accounts.Patient2, Providers.SlotId(Providers.LeeId, Day(1), "10:00"));
        var c = await Api.BookAsync(Accounts.Patient1, Providers.SlotId(Providers.KhanId, Day(2), "11:00"));
        await Api.CancelAsync(Accounts.Patient1, c.GetProperty("id").GetString()!);
        _cancelledRef = c.GetProperty("reference").GetString()!;
    }

    [Test, Property("TestCase", "TC-39"), Property("Story", "US-20")]
    public async Task TC39_AdminSeesAllAppointmentsAndCounts()
    {
        await SignInAsync(Accounts.Admin);
        var admin = new AdminDashboardPage(Page);

        await Expect(admin.DataRows).ToHaveCountAsync(3);
        await Expect(admin.Table).ToContainTextAsync("Ali Khan");
        await Expect(admin.Table).ToContainTextAsync("Sara Ahmed");
        await Expect(admin.Table).ToContainTextAsync("Dr. Ayesha Khan");
        await Expect(admin.SummaryCount("Total")).ToHaveTextAsync("3");
        await Expect(admin.SummaryCount("Booked")).ToHaveTextAsync("2");
        await Expect(admin.SummaryCount("Cancelled")).ToHaveTextAsync("1");
        await Expect(admin.SummaryCount("Completed")).ToHaveTextAsync("0");
    }

    [Test, Property("TestCase", "TC-40"), Property("Story", "US-20")]
    public async Task TC40_AdminFiltersByStatus()
    {
        await SignInAsync(Accounts.Admin);
        var admin = new AdminDashboardPage(Page);
        await Expect(admin.DataRows).ToHaveCountAsync(3);

        await admin.FilterByStatusAsync("Cancelled");
        await Expect(admin.DataRows).ToHaveCountAsync(1);
        await Expect(admin.DataRows.First).ToContainTextAsync(_cancelledRef);
        await Expect(admin.DataRows.First).ToContainTextAsync("Cancelled");
    }
}
