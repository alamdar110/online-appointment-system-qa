namespace OAS.E2E.Pages;

public class MyAppointmentsPage : BasePage
{
    public MyAppointmentsPage(IPage page) : base(page) { }

    public ILocator Table => Page.GetByRole(AriaRole.Table, new() { Name = "My appointments" });
    public ILocator ColumnHeaders => Table.GetByRole(AriaRole.Columnheader);
    public ILocator DataRows => Table.GetByRole(AriaRole.Row).Filter(new() { Has = Page.GetByRole(AriaRole.Cell) });
    public ILocator EmptyState => Page.GetByText("You have no appointments yet");

    public ILocator Row(string reference) => DataRows.Filter(new() { HasText = reference });
    public ILocator StatusCell(string reference) => Row(reference).GetByRole(AriaRole.Cell).Nth(5);
    public ILocator CancelButton(string reference) => Page.GetByRole(AriaRole.Button, new() { Name = $"Cancel {reference}", Exact = true });

    public Task GotoAsync() => Page.GotoAsync("/my-appointments");

    public async Task CancelAsync(string reference)
    {
        await CancelButton(reference).ClickAsync();
    }
}
