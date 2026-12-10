using System.Text.RegularExpressions;

namespace OAS.E2E.Pages;

/// <summary>"Confirm your booking" screen, which turns into "Booking confirmed" on success.</summary>
public class BookingConfirmationPage : BasePage
{
    public BookingConfirmationPage(IPage page) : base(page) { }

    public ILocator Details => Page.GetByLabel("Appointment details");
    public ILocator ReasonInput => Page.GetByLabel("Reason for visit (optional)");
    public ILocator ConfirmButton => Page.GetByRole(AriaRole.Button, new() { Name = "Confirm booking" });
    public ILocator ConfirmedHeading => Page.GetByRole(AriaRole.Heading, new() { Name = "Booking confirmed" });
    public ILocator BookedDetails => Page.GetByLabel("Booked appointment");
    public ILocator ViewMyAppointmentsLink => Page.GetByRole(AriaRole.Link, new() { Name = "View my appointments" });

    public Task GotoAsync(string slotId) => Page.GotoAsync($"/confirm?slotId={slotId}");

    public async Task ConfirmAsync(string? reason = null)
    {
        await Assertions.Expect(Details).ToContainTextAsync("Provider");
        if (reason is not null) await ReasonInput.FillAsync(reason);
        await ConfirmButton.ClickAsync();
    }

    /// <summary>Reads the APT-nnnn reference from the success status message.</summary>
    public async Task<string> BookingReferenceAsync()
    {
        await Assertions.Expect(StatusMessage).ToContainTextAsync("Reference:");
        var text = await StatusMessage.InnerTextAsync();
        return Regex.Match(text, @"APT-\d+").Value;
    }
}
