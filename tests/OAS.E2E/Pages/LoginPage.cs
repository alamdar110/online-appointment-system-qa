namespace OAS.E2E.Pages;

public class LoginPage : BasePage
{
    public LoginPage(IPage page) : base(page) { }

    public ILocator EmailInput => Page.GetByLabel("Email");
    public ILocator PasswordInput => Page.GetByLabel("Password");
    public ILocator SignInButton => Page.GetByRole(AriaRole.Button, new() { Name = "Sign in" });
    public ILocator CreateAccountLink => Page.GetByRole(AriaRole.Main).GetByRole(AriaRole.Link, new() { Name = "Create an account" });

    public Task GotoAsync() => Page.GotoAsync("/login");

    public async Task SignInAsync(string email, string password)
    {
        await EmailInput.FillAsync(email);
        await PasswordInput.FillAsync(password);
        await SignInButton.ClickAsync();
    }
}
