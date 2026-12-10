namespace OAS.E2E.Pages;

/// <summary>"Available slots" screen for one provider and date.</summary>
public class SlotPickerPage : BasePage
{
    public SlotPickerPage(IPage page) : base(page) { }

    public ILocator DateInput => Page.GetByLabel("Date");
    public ILocator ShowSlotsButton => Page.GetByRole(AriaRole.Button, new() { Name = "Show slots" });
    public ILocator SlotList => Page.GetByRole(AriaRole.List, new() { Name = "Open time slots" });
    public ILocator SlotButtons => SlotList.GetByRole(AriaRole.Link);

    public ILocator SlotButton(string time) => SlotList.GetByRole(AriaRole.Link, new() { Name = $"Book {time} on" });

    public Task GotoAsync(string providerId, string date) => Page.GotoAsync($"/slots?providerId={providerId}&date={date}");

    public async Task<BookingConfirmationPage> PickSlotAsync(string time)
    {
        await SlotButton(time).ClickAsync();
        await Assertions.Expect(Page).ToHaveURLAsync(new System.Text.RegularExpressions.Regex(@"/confirm\?"));
        return new BookingConfirmationPage(Page);
    }

    public async Task<IReadOnlyList<string>> SlotTimesAsync()
    {
        await Assertions.Expect(MainHeading).ToHaveTextAsync("Available slots");
        await Assertions.Expect(SlotButtons.First).ToBeVisibleAsync();
        return (await SlotButtons.AllInnerTextsAsync()).Select(t => t.Trim()).ToList();
    }
}
