using System.Text.RegularExpressions;
using OAS.E2E.Infrastructure;
using OAS.E2E.Pages;

namespace OAS.E2E.Tests;

/// <summary>EP-02 Role-Based Access (US-04, US-05).</summary>
[TestFixture]
[Category("EP-02")]
public class RoleAccessTests : BaseTest
{
    [Test, Property("TestCase", "TC-09"), Property("Story", "US-04")]
    public async Task TC09_DoctorLandsOnMySchedule()
    {
        await SignInAsync(Accounts.DrSmith);
        var page = new DoctorSchedulePage(Page);
        await Expect(Page).ToHaveURLAsync(new Regex("/doctor$"));
        await Expect(page.MainHeading).ToHaveTextAsync("My schedule");
        await Expect(page.NavLink("My schedule")).ToBeVisibleAsync();
        await Expect(page.NavLink("Admin dashboard")).ToHaveCountAsync(0);
        await Expect(page.NavLink("Find a doctor")).ToHaveCountAsync(0);
    }

    [Test, Property("TestCase", "TC-10"), Property("Story", "US-04")]
    public async Task TC10_AdminLandsOnAdminDashboard()
    {
        await SignInAsync(Accounts.Admin);
        var page = new AdminDashboardPage(Page);
        await Expect(Page).ToHaveURLAsync(new Regex("/admin$"));
        await Expect(page.MainHeading).ToHaveTextAsync("Admin dashboard");
    }

    [Test, Property("TestCase", "TC-11"), Property("Story", "US-05")]
    public async Task TC11_AnonymousUserRedirectedAndReturned()
    {
        await new MyAppointmentsPage(Page).GotoAsync();
        await Expect(Page).ToHaveURLAsync(new Regex(@"/login\?next=%2Fmy-appointments"));

        var login = new LoginPage(Page);
        await login.SignInAsync(Accounts.Patient1.Email, Accounts.Patient1.Password);
        await Expect(Page).ToHaveURLAsync(new Regex("/my-appointments$"));
        await Expect(login.MainHeading).ToHaveTextAsync("My appointments");
    }

    [Test, Property("TestCase", "TC-12"), Property("Story", "US-05")]
    public async Task TC12_PatientCannotOpenAdminDashboard()
    {
        await Api.BookAsync(Accounts.Patient2, Doctors.SlotId(Doctors.SmithId, Day(1), "09:00"));
        await SignInAsync(Accounts.Patient1);

        var admin = new AdminDashboardPage(Page);
        await admin.GotoAsync();
        await Expect(Page).ToHaveURLAsync(new Regex("/search$")); // redirected to the patient's own home page
        await Expect(admin.Table).ToHaveCountAsync(0);
        await Expect(Page.GetByText("Sara Ahmed")).ToHaveCountAsync(0);
    }

    [Test, Property("TestCase", "TC-13"), Property("Story", "US-05")]
    public async Task TC13_PatientCannotOpenDoctorSchedule()
    {
        await SignInAsync(Accounts.Patient1);
        var schedule = new DoctorSchedulePage(Page);
        await schedule.GotoAsync();
        await Expect(Page).ToHaveURLAsync(new Regex("/search$")); // redirected to the patient's own home page
        await Expect(schedule.ScheduleTable).ToHaveCountAsync(0);
        await Expect(schedule.AddSlotButton).ToHaveCountAsync(0);
    }
}
