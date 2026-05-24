using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services.Schedule;
using Xunit;

namespace UniversiteYoklamaAPI.Tests.Services;

public class SessionOverrideValidatorTests
{
    private static ApplicationDbContext CreateInMemoryContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        return new ApplicationDbContext(options);
    }

    private static async Task<(int TemplateId, int SemesterId)> SeedBasicTemplateAsync(
        ApplicationDbContext ctx, string suffix,
        DateTime semesterStart, DateTime semesterEnd)
    {
        var dept = new Department { Name = $"Dept{suffix}", FacultyId = 1 };
        ctx.Departments.Add(dept);
        await ctx.SaveChangesAsync();

        var semester = new Semester
        {
            SemesterCode = $"SEM-{suffix}",
            Name = $"Semester {suffix}",
            AcademicYear = "2025",
            StartDate = semesterStart,
            EndDate = semesterEnd,
            IsActive = true,
            IsCurrent = false,
            DepartmentId = dept.Id
        };
        ctx.Semesters.Add(semester);
        await ctx.SaveChangesAsync();

        var course = new Course
        {
            CourseCode = $"CS{suffix}",
            CourseName = $"Course {suffix}",
            SemesterId = semester.Id,
            DepartmentId = dept.Id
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

        return (template.Id, semester.Id);
    }

    [Fact]
    public void ValidateTimeOrder_EndBeforeStart_ReturnsInvalid()
    {
        var result = SessionOverrideValidator.ValidateTimeOrder(
            TimeSpan.FromHours(10),
            TimeSpan.FromHours(9));

        Assert.False(result.IsValid);
        Assert.Equal(SessionOverrideMessageKeys.InvalidTime, result.MessageKey);
    }

    [Fact]
    public void ValidateTimeOrder_EndEqualsStart_ReturnsInvalid()
    {
        var result = SessionOverrideValidator.ValidateTimeOrder(
            TimeSpan.FromHours(10),
            TimeSpan.FromHours(10));

        Assert.False(result.IsValid);
    }

    [Fact]
    public void ValidateTimeOrder_ValidRange_ReturnsValid()
    {
        var result = SessionOverrideValidator.ValidateTimeOrder(
            TimeSpan.FromHours(9),
            TimeSpan.FromHours(11));

        Assert.True(result.IsValid);
    }

    [Fact]
    public void ValidateTimeOrder_NullBothTimes_ReturnsValid()
    {
        var result = SessionOverrideValidator.ValidateTimeOrder(null, null);
        Assert.True(result.IsValid);
    }

    [Fact]
    public async Task ValidateSemesterBoundary_DateBeforeStart_ReturnsInvalid()
    {
        using var ctx = CreateInMemoryContext(nameof(ValidateSemesterBoundary_DateBeforeStart_ReturnsInvalid));
        var (templateId, _) = await SeedBasicTemplateAsync(ctx, "A",
            new DateTime(2025, 9, 1), new DateTime(2026, 1, 15));

        var result = await SessionOverrideValidator.ValidateSemesterBoundaryAsync(
            ctx, templateId, new DateTime(2025, 8, 31));

        Assert.False(result.IsValid);
        Assert.Equal(SessionOverrideMessageKeys.BoundaryViolation, result.MessageKey);
    }

    [Fact]
    public async Task ValidateSemesterBoundary_DateAfterEnd_ReturnsInvalid()
    {
        using var ctx = CreateInMemoryContext(nameof(ValidateSemesterBoundary_DateAfterEnd_ReturnsInvalid));
        var (templateId, _) = await SeedBasicTemplateAsync(ctx, "B",
            new DateTime(2025, 9, 1), new DateTime(2026, 1, 15));

        var result = await SessionOverrideValidator.ValidateSemesterBoundaryAsync(
            ctx, templateId, new DateTime(2026, 1, 16));

        Assert.False(result.IsValid);
        Assert.Equal(SessionOverrideMessageKeys.BoundaryViolation, result.MessageKey);
    }

    [Fact]
    public async Task ValidateSemesterBoundary_DateInRange_ReturnsValid()
    {
        using var ctx = CreateInMemoryContext(nameof(ValidateSemesterBoundary_DateInRange_ReturnsValid));
        var (templateId, _) = await SeedBasicTemplateAsync(ctx, "C",
            new DateTime(2025, 9, 1), new DateTime(2026, 1, 15));

        var result = await SessionOverrideValidator.ValidateSemesterBoundaryAsync(
            ctx, templateId, new DateTime(2025, 11, 15));

        Assert.True(result.IsValid);
    }
}
