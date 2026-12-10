using NUnit.Framework.Interfaces;
using OAS.E2E.Pages;

namespace OAS.E2E.Infrastructure;

/// <summary>
/// Common fixture: resets server data before every test, exposes the API helper and dates,
/// and captures a screenshot + Playwright trace when a test fails.
/// </summary>
public abstract class BaseTest : PageTest
{
    protected ApiClient Api = null!;
    protected string Today = null!;

    public override BrowserNewContextOptions ContextOptions() => new()
    {
        BaseURL = TestSettings.BaseUrl,
        ViewportSize = new() { Width = 1280, Height = 800 },
        Locale = "en-US",
    };

    [SetUp]
    public async Task BaseSetUp()
    {
        Api = new ApiClient(Playwright);
        await Api.ResetAsync();
        Today = await Api.TodayAsync();
        await Context.Tracing.StartAsync(new() { Screenshots = true, Snapshots = true, Sources = false });
    }

    [TearDown]
    public async Task BaseTearDown()
    {
        var failed = TestContext.CurrentContext.Result.Outcome.Status == TestStatus.Failed;
        var name = TestContext.CurrentContext.Test.MethodName ?? TestContext.CurrentContext.Test.Name;
        if (failed)
        {
            Directory.CreateDirectory(TestSettings.ArtifactsDir);
            var shot = Path.Combine(TestSettings.ArtifactsDir, $"{name}.png");
            var trace = Path.Combine(TestSettings.ArtifactsDir, $"{name}.trace.zip");
            await Page.ScreenshotAsync(new() { Path = shot, FullPage = true });
            await Context.Tracing.StopAsync(new() { Path = trace });
            TestContext.AddTestAttachment(shot, "Screenshot at failure");
            TestContext.AddTestAttachment(trace, "Playwright trace (npx playwright show-trace)");
            TestContext.Out.WriteLine($"SCREENSHOT: {shot}");
            TestContext.Out.WriteLine($"TRACE: {trace}");
            TestContext.Out.WriteLine($"URL AT FAILURE: {Page.Url}");
        }
        else
        {
            await Context.Tracing.StopAsync();
        }
        await Api.DisposeAsync();
    }

    /// <summary>Date string D+n (yyyy-MM-dd) relative to the server's today.</summary>
    protected string Day(int offset) => DateOnly.ParseExact(Today, "yyyy-MM-dd").AddDays(offset).ToString("yyyy-MM-dd");

    /// <summary>Presses Tab until the focused element satisfies the JS predicate (keyboard-only navigation).</summary>
    protected async Task TabToAsync(string jsPredicate, int maxTabs = 40)
    {
        for (var i = 0; i < maxTabs; i++)
        {
            await Page.Keyboard.PressAsync("Tab");
            if (await Page.EvaluateAsync<bool>($"(() => {{ try {{ return !!({jsPredicate}); }} catch {{ return false; }} }})()")) return;
        }
        Assert.Fail($"Keyboard focus never reached the target within {maxTabs} Tab presses: {jsPredicate}");
    }

    protected async Task SignInAsync(Accounts.Account account)
    {
        var login = new LoginPage(Page);
        await login.GotoAsync();
        await login.SignInAsync(account.Email, account.Password);
        await Expect(new BasePage(Page).SignedInAs).ToContainTextAsync(account.Name);
    }
}
