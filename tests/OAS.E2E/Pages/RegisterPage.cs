namespace OAS.E2E.Pages;

public class RegisterPage : BasePage
{
    public RegisterPage(IPage page) : base(page) { }

    public ILocator FullNameInput => Page.GetByLabel("Full name");
    public ILocator EmailInput => Page.GetByLabel("Email");
    public ILocator PasswordInput => Page.GetByLabel("Password");
    public ILocator CreateAccountButton => Page.GetByRole(AriaRole.Button, new() { Name = "Create account" });

    public Task GotoAsync() => Page.GotoAsync("/register");

    public async Task RegisterAsync(string name, string email, string password)
    {
        await FullNameInput.FillAsync(name);
        await EmailInput.FillAsync(email);
        await PasswordInput.FillAsync(password);
        await CreateAccountButton.ClickAsync();
    }
}
