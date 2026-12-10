namespace OAS.E2E.Pages;

/// <summary>Provider's "My schedule" screen (booked appointments + add availability).</summary>
public class ProviderSchedulePage : BasePage
{
    public ProviderSchedulePage(IPage page) : base(page) { }

    public ILocator SlotDateInput => Page.GetByLabel("Slot date");
    public ILocator SlotTimeInput => Page.GetByLabel("Slot time");
    public ILocator AddSlotButton => Page.GetByRole(AriaRole.Button, new() { Name = "Add slot" });
    public ILocator ScheduleTable => Page.GetByRole(AriaRole.Table, new() { Name = "Schedule" });
    public ILocator DataRows => ScheduleTable.GetByRole(AriaRole.Row).Filter(new() { Has = Page.GetByRole(AriaRole.Cell) });

    public Task GotoAsync() => Page.GotoAsync("/provider");

    public async Task AddSlotAsync(string date, string time)
    {
        await SlotDateInput.FillAsync(date);
        await SlotTimeInput.FillAsync(time);
        await AddSlotButton.ClickAsync();
    }
}
