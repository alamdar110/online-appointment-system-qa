using OAS.E2E.Infrastructure;
using OAS.E2E.Pages;

namespace OAS.E2E.Tests;

/// <summary>EP-03 Provider Search (US-06, US-07, US-08).</summary>
[TestFixture]
[Category("EP-03")]
public class ProviderSearchTests : BaseTest
{
    private SearchPage _search = null!;

    [SetUp]
    public async Task SignIn()
    {
        await SignInAsync(Accounts.Patient1);
        _search = new SearchPage(Page);
    }

    [Test, Property("TestCase", "TC-14"), Property("Story", "US-06")]
    public async Task TC14_SearchBySpecialtyReturnsOnlyMatchingProviders()
    {
        await _search.SearchAsync("Cardiology", Day(1));

        await Expect(_search.ProviderCards).ToHaveCountAsync(2);
        await Expect(_search.ProviderCard("Dr. John Smith")).ToContainTextAsync("8 open slots");
        await Expect(_search.ProviderCard("Dr. Raj Patel")).ToContainTextAsync("8 open slots");
        await Expect(_search.ProviderCards).ToContainTextAsync(new[] { "Cardiology", "Cardiology" });
    }

    [Test, Property("TestCase", "TC-15"), Property("Story", "US-07")]
    public async Task TC15_SearchOnLastDayOfBookingWindow()
    {
        await _search.SearchAsync("Dermatology", Day(7));

        await Expect(_search.ProviderCards).ToHaveCountAsync(1);
        await Expect(_search.ProviderCard("Dr. Emily Lee")).ToContainTextAsync("8 open slots");
    }

    [Test, Property("TestCase", "TC-16"), Property("Story", "US-08")]
    public async Task TC16_SearchBeyondWindowShowsNoResults()
    {
        await _search.SearchAsync(null, Day(8));

        await Expect(_search.StatusMessage).ToContainTextAsync("No providers found for your search");
        await Expect(_search.ProviderCards).ToHaveCountAsync(0);
    }

    [Test, Property("TestCase", "TC-17"), Property("Story", "US-08")]
    public async Task TC17_SearchForPastDateRejected()
    {
        await _search.GotoAsync($"date={Day(-1)}&specialty=Cardiology");

        await Expect(_search.ErrorAlert).ToHaveTextAsync("Date cannot be in the past");
        await Expect(_search.ProviderCards).ToHaveCountAsync(0);
    }
}
