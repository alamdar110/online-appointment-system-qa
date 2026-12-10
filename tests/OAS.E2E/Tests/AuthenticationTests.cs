using OAS.E2E.Infrastructure;
using OAS.E2E.Pages;

namespace OAS.E2E.Tests;

/// <summary>EP-01 Authentication (US-01, US-02, US-03).</summary>
[TestFixture]
[Category("EP-01")]
public class AuthenticationTests : BaseTest
{
    [Test, Property("TestCase", "TC-01"), Property("Story", "US-01")]
    public async Task TC01_PatientSignsInWithValidCredentials()
    {
        var login = new LoginPage(Page);
        await login.GotoAsync();
        await login.SignInAsync(Accounts.Patient1.Email, Accounts.Patient1.Password);

        await Expect(Page).ToHaveURLAsync(new System.Text.RegularExpressions.Regex("/search$"));
        await Expect(login.MainHeading).ToHaveTextAsync("Find a provider");
        await Expect(login.SignedInAs).ToHaveTextAsync("Signed in as Ali Khan (Patient)");
    }

    [Test, Property("TestCase", "TC-02"), Property("Story", "US-01")]
    public async Task TC02_SignInRejectedWithWrongPassword()
    {
        var login = new LoginPage(Page);
        await login.GotoAsync();
        await login.SignInAsync(Accounts.Patient1.Email, "WrongPass1");

        await Expect(login.ErrorAlert).ToHaveTextAsync("Invalid email or password");
        await Expect(login.MainHeading).ToHaveTextAsync("Sign in");
    }

    [Test, Property("TestCase", "TC-03"), Property("Story", "US-01")]
    public async Task TC03_SignInWithEmptyFieldsShowsValidation()
    {
        var login = new LoginPage(Page);
        await login.GotoAsync();
        await login.SignInButton.ClickAsync();

        await Expect(login.ErrorAlert).ToHaveTextAsync("Email and password are required");
    }

    [Test, Property("TestCase", "TC-04"), Property("Story", "US-02")]
    public async Task TC04_SignOutEndsSession()
    {
        await SignInAsync(Accounts.Patient1);
        var basePage = new BasePage(Page);
        await basePage.LogOutAsync();
        await Expect(basePage.MainHeading).ToHaveTextAsync("Sign in");

        await new MyAppointmentsPage(Page).GotoAsync();
        await Expect(Page).ToHaveURLAsync(new System.Text.RegularExpressions.Regex(@"/login\?next="));
        await Expect(basePage.MainHeading).ToHaveTextAsync("Sign in");
    }

    [Test, Property("TestCase", "TC-05"), Property("Story", "US-02")]
    public async Task TC05_SessionCookieIsHttpOnlyAndClearedOnSignOut()
    {
        await SignInAsync(Accounts.Patient1);

        var cookie = (await Context.CookiesAsync()).Single(c => c.Name == "oas_session");
        Assert.That(cookie.HttpOnly, Is.True, "session cookie must be HttpOnly");
        Assert.That(cookie.SameSite, Is.EqualTo(SameSiteAttribute.Lax));
        Assert.That(await Page.EvaluateAsync<string>("document.cookie"), Does.Not.Contain("oas_session"),
            "HttpOnly cookie must not be readable from JavaScript");

        await new BasePage(Page).LogOutAsync();
        Assert.That((await Context.CookiesAsync()).Any(c => c.Name == "oas_session"), Is.False, "cookie must be removed on sign out");
    }

    [Test, Property("TestCase", "TC-06"), Property("Story", "US-03")]
    public async Task TC06_NewPatientRegistersAndSignsIn()
    {
        var email = $"new.patient+{DateTime.UtcNow.Ticks}@demo.test";
        var register = new RegisterPage(Page);
        await register.GotoAsync();
        await register.RegisterAsync("Test Patient", email, "Secret123");
        await Expect(register.StatusMessage).ToHaveTextAsync("Account created. You can now sign in.");

        await SignInAsync(new Accounts.Account(email, "Secret123", "Test Patient", "Patient"));
        await Expect(register.MainHeading).ToHaveTextAsync("Find a provider");
    }

    [Test, Property("TestCase", "TC-07"), Property("Story", "US-03")]
    public async Task TC07_RegistrationWithExistingEmailRejected()
    {
        var register = new RegisterPage(Page);
        await register.GotoAsync();
        await register.RegisterAsync("Duplicate User", Accounts.Patient1.Email, "Secret123");

        await Expect(register.ErrorAlert).ToHaveTextAsync("An account with this email already exists");
    }

    [Test, Property("TestCase", "TC-08"), Property("Story", "US-03")]
    public async Task TC08_PasswordShorterThan8CharsRejected()
    {
        var register = new RegisterPage(Page);
        await register.GotoAsync();
        await register.RegisterAsync("Short Pw", "short.pw@demo.test", "Abc1234");

        await Expect(register.ErrorAlert).ToHaveTextAsync("Password must be at least 8 characters");
        // account must not exist: signing in fails
        var login = new LoginPage(Page);
        await login.GotoAsync();
        await login.SignInAsync("short.pw@demo.test", "Abc1234");
        await Expect(login.ErrorAlert).ToHaveTextAsync("Invalid email or password");
    }
}
