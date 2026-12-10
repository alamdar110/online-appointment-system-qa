namespace OAS.E2E.Pages;

/// <summary>
/// Elements shared by every screen: page heading, main navigation and alert/status messages.
/// All locators are ARIA-role / accessible-name based.
/// </summary>
public class BasePage
{
    protected readonly IPage Page;

    public BasePage(IPage page) => Page = page;

    public ILocator MainHeading => Page.GetByRole(AriaRole.Heading, new() { Level = 1 });
    public ILocator MainNav => Page.GetByRole(AriaRole.Navigation, new() { Name = "Main" });
    public ILocator SignedInAs => MainNav.GetByText("Signed in as");
    public ILocator LogOutButton => MainNav.GetByRole(AriaRole.Button, new() { Name = "Log out" });

    /// <summary>Error messages (role=alert).</summary>
    public ILocator ErrorAlert => Page.GetByRole(AriaRole.Alert);

    /// <summary>Success / info messages (role=status).</summary>
    public ILocator StatusMessage => Page.GetByRole(AriaRole.Status);

    public ILocator NavLink(string name) => MainNav.GetByRole(AriaRole.Link, new() { Name = name, Exact = true });

    public Task GotoPathAsync(string path) => Page.GotoAsync(path);

    public async Task LogOutAsync()
    {
        await LogOutButton.ClickAsync();
        // Polling assertion (not WaitForURL): the redirect happens asynchronously after the logout request.
        await Assertions.Expect(Page).ToHaveURLAsync(new System.Text.RegularExpressions.Regex("/login$"));
    }
}
