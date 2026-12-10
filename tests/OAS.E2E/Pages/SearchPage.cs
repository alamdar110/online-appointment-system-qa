namespace OAS.E2E.Pages;

/// <summary>"Find a provider" screen.</summary>
public class SearchPage : BasePage
{
    public SearchPage(IPage page) : base(page) { }

    public ILocator SpecialtySelect => Page.GetByLabel("Specialty");
    public ILocator DateInput => Page.GetByLabel("Date");
    public ILocator SearchButton => Page.GetByRole(AriaRole.Button, new() { Name = "Search" });
    public ILocator Results => Page.GetByRole(AriaRole.Region, new() { Name = "Search results" });
    public ILocator ProviderCards => Results.GetByRole(AriaRole.Article);

    public ILocator ProviderCard(string providerName) => Results.GetByRole(AriaRole.Article, new() { Name = providerName });
    public ILocator ViewSlotsLink(string providerName) => Page.GetByRole(AriaRole.Link, new() { Name = $"View slots for {providerName}" });

    public Task GotoAsync(string? query = null) => Page.GotoAsync("/search" + (query is null ? "" : "?" + query));

    /// <param name="specialty">Specialty label, or null for "All specialties".</param>
    public async Task SearchAsync(string? specialty, string date)
    {
        await SpecialtySelect.SelectOptionAsync(new SelectOptionValue { Label = specialty ?? "All specialties" });
        await DateInput.FillAsync(date);
        await SearchButton.ClickAsync();
    }

    public async Task<SlotPickerPage> OpenSlotsAsync(string providerName)
    {
        await ViewSlotsLink(providerName).ClickAsync();
        await Assertions.Expect(Page).ToHaveURLAsync(new System.Text.RegularExpressions.Regex(@"/slots\?"));
        return new SlotPickerPage(Page);
    }
}
