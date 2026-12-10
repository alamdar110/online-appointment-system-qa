namespace OAS.E2E.Infrastructure;

public static class TestSettings
{
    /// <summary>Base URL of the system under test. Defaults to the docker-compose service name.</summary>
    public static string BaseUrl => Environment.GetEnvironmentVariable("BASE_URL")?.TrimEnd('/') ?? "http://localhost:3300";

    /// <summary>Where screenshots and traces of failed tests are written.</summary>
    public static string ArtifactsDir =>
        Environment.GetEnvironmentVariable("TEST_ARTIFACTS_DIR") ?? Path.Combine(TestContext.CurrentContext.WorkDirectory, "artifacts");
}
