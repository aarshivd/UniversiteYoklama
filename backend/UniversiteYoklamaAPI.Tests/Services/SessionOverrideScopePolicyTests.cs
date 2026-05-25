using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services.Schedule;
using Xunit;

namespace UniversiteYoklamaAPI.Tests.Services;

public class SessionOverrideScopePolicyTests
{
    private static ApplicationDbContext CreateInMemoryContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        return new ApplicationDbContext(options);
    }

    private static async Task<(SessionTemplateOverride Override, int TeacherId, int DeptId, int FacId)>
        SeedOverrideAsync(ApplicationDbContext ctx, string suffix)
    {
        var faculty = new Faculty { Name = $"Fac{suffix}" };
        ctx.Faculties.Add(faculty);
        await ctx.SaveChangesAsync();

        var dept = new Department { Name = $"Dept{suffix}", FacultyId = faculty.Id };
        ctx.Departments.Add(dept);
        await ctx.SaveChangesAsync();

        var semester = new Semester
        {
            SemesterCode = $"S-{suffix}",
            Name = $"Semester {suffix}",
            AcademicYear = "2025",
            StartDate = new DateTime(2025, 9, 1),
            EndDate = new DateTime(2026, 1, 15),
            IsActive = true,
            DepartmentId = dept.Id
        };
        ctx.Semesters.Add(semester);
        await ctx.SaveChangesAsync();

        var teacher = new User
        {
            Email = $"teacher{suffix}@test.com",
            PasswordHash = "hash",
            FirstName = "T",
            LastName = suffix,
            UserType = "Teacher"
        };
        ctx.Users.Add(teacher);
        await ctx.SaveChangesAsync();

        var course = new Course
        {
            CourseCode = $"C{suffix}",
            CourseName = $"Course {suffix}",
            SemesterId = semester.Id,
            DepartmentId = dept.Id,
            TeacherId = teacher.Id
        };
        ctx.Courses.Add(course);
        await ctx.SaveChangesAsync();

        var template = new SessionTemplate
        {
            CourseId = course.Id,
            ClassroomId = 1,
            DayOfWeek = 1,
            StartTime = TimeSpan.FromHours(9),
            EndTime = TimeSpan.FromHours(11),
            SessionType = "Theoretical",
            IsActive = true
        };
        ctx.SessionTemplates.Add(template);
        await ctx.SaveChangesAsync();

        var creator = new User
        {
            Email = $"admin{suffix}@test.com",
            PasswordHash = "hash",
            FirstName = "A",
            LastName = suffix,
            UserType = "Admin"
        };
        ctx.Users.Add(creator);
        await ctx.SaveChangesAsync();

        var overrideEntity = new SessionTemplateOverride
        {
            SessionTemplateId = template.Id,
            OverrideDate = new DateTime(2025, 11, 15),
            IsCancelled = false,
            IsActive = true,
            CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
            CreatedBy = creator.Id
        };
        ctx.SessionTemplateOverrides.Add(overrideEntity);
        await ctx.SaveChangesAsync();

        return (overrideEntity, teacher.Id, dept.Id, faculty.Id);
    }

    [Theory]
    [InlineData("SuperAdmin")]
    [InlineData("Admin")]
    public async Task CanModify_SuperAdminAndAdmin_AlwaysTrue(string role)
    {
        using var ctx = CreateInMemoryContext($"Scope_Admin_{role}");
        var (entity, _, _, _) = await SeedOverrideAsync(ctx, role);

        var result = await SessionOverrideScopePolicy.CanModifyAsync(entity, role, 999, null, null, ctx);

        Assert.True(result);
    }

    [Fact]
    public async Task CanModify_TeacherOwnsTemplate_ReturnsTrue()
    {
        using var ctx = CreateInMemoryContext(nameof(CanModify_TeacherOwnsTemplate_ReturnsTrue));
        var (entity, teacherId, _, _) = await SeedOverrideAsync(ctx, "TeacherOwn");

        var result = await SessionOverrideScopePolicy.CanModifyAsync(entity, "Teacher", teacherId, null, null, ctx);

        Assert.True(result);
    }

    [Fact]
    public async Task CanModify_TeacherDoesNotOwnTemplate_ReturnsFalse()
    {
        using var ctx = CreateInMemoryContext(nameof(CanModify_TeacherDoesNotOwnTemplate_ReturnsFalse));
        var (entity, _, _, _) = await SeedOverrideAsync(ctx, "TeacherOther");

        var result = await SessionOverrideScopePolicy.CanModifyAsync(entity, "Teacher", 9999, null, null, ctx);

        Assert.False(result);
    }

    [Fact]
    public async Task CanModify_DeanOwnsDepartment_ReturnsTrue()
    {
        using var ctx = CreateInMemoryContext(nameof(CanModify_DeanOwnsDepartment_ReturnsTrue));
        var (entity, _, deptId, _) = await SeedOverrideAsync(ctx, "DeanOwn");

        var result = await SessionOverrideScopePolicy.CanModifyAsync(entity, "Dean", 1, deptId, null, ctx);

        Assert.True(result);
    }

    [Fact]
    public async Task CanModify_AlfaAdminOwnsFaculty_ReturnsTrue()
    {
        using var ctx = CreateInMemoryContext(nameof(CanModify_AlfaAdminOwnsFaculty_ReturnsTrue));
        var (entity, _, _, facId) = await SeedOverrideAsync(ctx, "AlfaOwn");

        var result = await SessionOverrideScopePolicy.CanModifyAsync(entity, "AlfaAdmin", 1, null, facId, ctx);

        Assert.True(result);
    }

    [Fact]
    public async Task CanModify_AlfaAdminWrongFaculty_ReturnsFalse()
    {
        using var ctx = CreateInMemoryContext(nameof(CanModify_AlfaAdminWrongFaculty_ReturnsFalse));
        var (entity, _, _, _) = await SeedOverrideAsync(ctx, "AlfaWrong");

        var result = await SessionOverrideScopePolicy.CanModifyAsync(entity, "AlfaAdmin", 1, null, 9999, ctx);

        Assert.False(result);
    }
}
