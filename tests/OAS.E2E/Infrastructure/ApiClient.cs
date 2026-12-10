using System.Text.Json;

namespace OAS.E2E.Infrastructure;

/// <summary>
/// Thin wrapper over the app's HTTP API used to arrange test preconditions
/// (reset data, create bookings as another patient) so UI tests stay focused on the behaviour under test.
/// </summary>
public sealed class ApiClient : IAsyncDisposable
{
    private readonly IPlaywright _playwright;
    private readonly List<IAPIRequestContext> _contexts = new();

    public ApiClient(IPlaywright playwright) => _playwright = playwright;

    private async Task<IAPIRequestContext> NewContextAsync()
    {
        var ctx = await _playwright.APIRequest.NewContextAsync(new() { BaseURL = TestSettings.BaseUrl });
        _contexts.Add(ctx);
        return ctx;
    }

    private static async Task<JsonElement> ReadAsync(IAPIResponse res, string what)
    {
        var body = await res.TextAsync();
        if (!res.Ok) throw new InvalidOperationException($"{what} failed: {res.Status} {body}");
        return JsonDocument.Parse(body).RootElement;
    }

    public async Task ResetAsync()
    {
        var ctx = await NewContextAsync();
        await ReadAsync(await ctx.PostAsync("/api/test/reset"), "reset");
    }

    public async Task<string> TodayAsync()
    {
        var ctx = await NewContextAsync();
        return (await ReadAsync(await ctx.GetAsync("/api/meta"), "meta")).GetProperty("today").GetString()!;
    }

    /// <summary>Signs in through the API and returns an authenticated request context.</summary>
    public async Task<IAPIRequestContext> SignInAsync(Accounts.Account account)
    {
        var ctx = await NewContextAsync();
        await ReadAsync(await ctx.PostAsync("/api/login", new() { DataObject = new { email = account.Email, password = account.Password } }), "login");
        return ctx;
    }

    /// <summary>Books a slot as the given patient. Returns the appointment JSON.</summary>
    public async Task<JsonElement> BookAsync(Accounts.Account patient, string slotId, string reason = "")
    {
        var ctx = await SignInAsync(patient);
        var json = await ReadAsync(await ctx.PostAsync("/api/appointments", new() { DataObject = new { slotId, reason } }), "book");
        return json.GetProperty("appointment");
    }

    /// <summary>Raw booking attempt (does not throw) - used to observe conflicts.</summary>
    public async Task<IAPIResponse> TryBookAsync(Accounts.Account patient, string slotId)
    {
        var ctx = await SignInAsync(patient);
        return await ctx.PostAsync("/api/appointments", new() { DataObject = new { slotId, reason = "" } });
    }

    public async Task CancelAsync(Accounts.Account patient, string appointmentId)
    {
        var ctx = await SignInAsync(patient);
        await ReadAsync(await ctx.PostAsync($"/api/appointments/{appointmentId}/cancel"), "cancel");
    }

    /// <summary>Test-support hook: creates a booked appointment starting N minutes from now.</summary>
    public async Task<JsonElement> CreateAppointmentInMinutesAsync(Accounts.Account patient, string providerId, int minutesFromNow)
    {
        var ctx = await NewContextAsync();
        var json = await ReadAsync(await ctx.PostAsync("/api/test/appointments",
            new() { DataObject = new { patientEmail = patient.Email, providerId, minutesFromNow } }), "create appointment");
        return json.GetProperty("appointment");
    }

    public async Task<int> CountAppointmentsForSlotAsync(string slotId)
    {
        var ctx = await SignInAsync(Accounts.Admin);
        var json = await ReadAsync(await ctx.GetAsync("/api/admin/appointments?status=Booked"), "admin list");
        var (providerId, date, time) = ParseSlot(slotId);
        return json.GetProperty("appointments").EnumerateArray()
            .Count(a => a.GetProperty("providerId").GetString() == providerId && a.GetProperty("date").GetString() == date && a.GetProperty("time").GetString() == time);
    }

    private static (string, string, string) ParseSlot(string slotId)
    {
        var p = slotId.Split('_');
        return (p[0], p[1], $"{p[2][..2]}:{p[2][2..]}");
    }

    public async ValueTask DisposeAsync()
    {
        foreach (var c in _contexts) await c.DisposeAsync();
        _contexts.Clear();
    }
}
