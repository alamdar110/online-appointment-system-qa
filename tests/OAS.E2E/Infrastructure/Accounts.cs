namespace OAS.E2E.Infrastructure;

/// <summary>Seeded test accounts (see app/src/store.js). Test values only.</summary>
public static class Accounts
{
    public record Account(string Email, string Password, string Name, string Role);

    public static readonly Account Patient1 = new("patient1@demo.test", "Passw0rd!", "Ali Khan", "Patient");
    public static readonly Account Patient2 = new("patient2@demo.test", "Passw0rd!", "Sara Ahmed", "Patient");
    public static readonly Account DrSmith = new("dr.smith@demo.test", "Passw0rd!", "Dr. John Smith", "Provider");
    public static readonly Account Admin = new("admin@demo.test", "Admin#2026", "Site Admin", "Admin");
}

/// <summary>Seeded providers.</summary>
public static class Providers
{
    public const string SmithId = "p-1";   // Dr. John Smith - Cardiology
    public const string LeeId = "p-2";     // Dr. Emily Lee - Dermatology
    public const string PatelId = "p-3";   // Dr. Raj Patel - Cardiology
    public const string KhanId = "p-4";    // Dr. Ayesha Khan - Pediatrics

    public static string SlotId(string providerId, string date, string time) => $"{providerId}_{date}_{time.Replace(":", "")}";
}
