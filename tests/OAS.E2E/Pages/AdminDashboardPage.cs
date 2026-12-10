namespace OAS.E2E.Pages;

public class AdminDashboardPage : BasePage
{
    public AdminDashboardPage(IPage page) : base(page) { }

    public ILocator Table => Page.GetByRole(AriaRole.Table, new() { Name = "All appointments" });
    public ILocator DataRows => Table.GetByRole(AriaRole.Row).Filter(new() { Has = Page.GetByRole(AriaRole.Cell) });
    public ILocator StatusFilter => Page.GetByLabel("Status");
    public ILocator ApplyFilterButton => Page.GetByRole(AriaRole.Button, new() { Name = "Apply filter" });

    /// <summary>Summary tile value: Total, Booked, Cancelled or Completed.</summary>
    public ILocator SummaryCount(string kind) => Page.GetByLabel($"{kind} appointments", new() { Exact = true });

    public Task GotoAsync() => Page.GotoAsync("/admin");

    public async Task FilterByStatusAsync(string status)
    {
        await StatusFilter.SelectOptionAsync(new SelectOptionValue { Label = status });
        await ApplyFilterButton.ClickAsync();
    }
}
