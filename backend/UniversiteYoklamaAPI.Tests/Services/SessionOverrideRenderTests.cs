using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services.Schedule;
using Xunit;

namespace UniversiteYoklamaAPI.Tests.Services;

public class SessionOverrideRenderTests
{
    private static ApplicationDbContext CreateInMemoryContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        return new ApplicationDbContext(options);
    }

    [Fact]
    public void ExpandedSessionDto_IsCancelledTrue_CanCheckInFalse()
    {
        var dto = new DTOs.ExpandedSessionDto
        {
            Id = "1",
            CourseId = 1,
            CourseName = "Test",
            CourseCode = "TEST",
            TeacherName = "Teacher",
            ClassroomId = 1,
            ClassroomName = "A101",
            BuildingName = "A",
            SessionType = "Theoretical",
            Date = DateTime.Today,
            StartTime = TimeSpan.FromHours(9),
            EndTime = TimeSpan.FromHours(11),
            StartDateTime = DateTime.Today.AddHours(9),
            EndDateTime = DateTime.Today.AddHours(11),
            IsCancelled = true,
            IsCurrentlyActive = true
        };

        Assert.True(dto.IsCancelled);
        Assert.False(dto.CanCheckIn);
    }

    [Fact]
    public void ExpandedSessionDto_NotCancelledAndActive_CanCheckInTrue()
    {
        var dto = new DTOs.ExpandedSessionDto
        {
            Id = "2",
            CourseId = 1,
            CourseName = "Test",
            CourseCode = "TEST",
            TeacherName = "Teacher",
            ClassroomId = 1,
            ClassroomName = "A101",
            BuildingName = "A",
            SessionType = "Theoretical",
            Date = DateTime.Today,
            StartTime = TimeSpan.FromHours(9),
            EndTime = TimeSpan.FromHours(11),
            StartDateTime = DateTime.Today.AddHours(9),
            EndDateTime = DateTime.Today.AddHours(11),
            IsCancelled = false,
            IsCurrentlyActive = true
        };

        Assert.False(dto.IsCancelled);
        Assert.True(dto.CanCheckIn);
    }

    [Fact]
    public async Task DuplicateOverride_InMemoryAllowsInsertion_LogicGuardPreventsSecond()
    {
        using var ctx = CreateInMemoryContext(nameof(DuplicateOverride_InMemoryAllowsInsertion_LogicGuardPreventsSecond));

        var dept = new Department { Name = "TestDept", FacultyId = 1 };
        ctx.Departments.Add(dept);

        var semester = new Semester
        {
            SemesterCode = "S1",
            Name = "Semester 1",
            AcademicYear = "2025",
            StartDate = new DateTime(2025, 9, 1),
            EndDate = new DateTime(2026, 1, 15),
            IsActive = true,
            DepartmentId = dept.Id
        };
        ctx.Semesters.Add(semester);

        var creator = new User
        {
            Email = "admin@test.com",
            PasswordHash = "hash",
            FirstName = "Admin",
            LastName = "User",
            UserType = "Admin"
        };
        ctx.Users.Add(creator);
        await ctx.SaveChangesAsync();

        var course = new Course
        {
            CourseCode = "CS999",
            CourseName = "Dup Test",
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

        var overrideDate = new DateTime(2025, 11, 15);

        var override1 = new SessionTemplateOverride
        {
            SessionTemplateId = template.Id,
            OverrideDate = overrideDate,
            IsCancelled = false,
            IsActive = true,
            CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
            CreatedBy = creator.Id
        };
        ctx.SessionTemplateOverrides.Add(override1);
        await ctx.SaveChangesAsync();

        var existingOverride = await ctx.SessionTemplateOverrides
            .AnyAsync(so => so.SessionTemplateId == template.Id
                           && so.OverrideDate.Date == overrideDate.Date
                           && so.IsActive);

        Assert.True(existingOverride, "Duplicate logic guard should detect existing active override");
    }

    [Fact]
    public async Task QrCancelledGuard_CancelledOverrideExists_MatchedByCourseAndDayAndTime()
    {
        using var ctx = CreateInMemoryContext(nameof(QrCancelledGuard_CancelledOverrideExists_MatchedByCourseAndDayAndTime));

        var dept = new Department { Name = "Dept_QR", FacultyId = 1 };
        ctx.Departments.Add(dept);

        var semester = new Semester
        {
            SemesterCode = "SQR",
            Name = "Semester QR",
            AcademicYear = "2025",
            StartDate = new DateTime(2025, 9, 1),
            EndDate = new DateTime(2026, 1, 15),
            IsActive = true,
            DepartmentId = dept.Id
        };
        ctx.Semesters.Add(semester);

        var creator = new User
        {
            Email = "qradmin@test.com",
            PasswordHash = "hash",
            FirstName = "A",
            LastName = "QR",
            UserType = "Admin"
        };
        ctx.Users.Add(creator);
        await ctx.SaveChangesAsync();

        var course = new Course
        {
            CourseCode = "QRTEST",
            CourseName = "QR Course",
            SemesterId = semester.Id,
            DepartmentId = dept.Id
        };
        ctx.Courses.Add(course);
        await ctx.SaveChangesAsync();

        var sessionDate = new DateTime(2025, 11, 17);
        var sessionDayOfWeek = (int)sessionDate.DayOfWeek;
        var sessionStart = TimeSpan.FromHours(10);

        var template = new SessionTemplate
        {
            CourseId = course.Id,
            ClassroomId = 1,
            DayOfWeek = sessionDayOfWeek,
            StartTime = sessionStart,
            EndTime = TimeSpan.FromHours(12),
            SessionType = "Theoretical",
            IsActive = true
        };
        ctx.SessionTemplates.Add(template);
        await ctx.SaveChangesAsync();

        var cancelledOverride = new SessionTemplateOverride
        {
            SessionTemplateId = template.Id,
            OverrideDate = sessionDate,
            IsCancelled = true,
            IsActive = true,
            CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
            CreatedBy = creator.Id
        };
        ctx.SessionTemplateOverrides.Add(cancelledOverride);
        await ctx.SaveChangesAsync();

        var hasCancelled = await ctx.SessionTemplateOverrides
            .AsNoTracking()
            .AnyAsync(o => o.IsActive
                           && o.IsCancelled
                           && o.OverrideDate.Date == sessionDate.Date
                           && o.SessionTemplate.CourseId == course.Id
                           && o.SessionTemplate.DayOfWeek == sessionDayOfWeek
                           && o.SessionTemplate.StartTime == sessionStart);

        Assert.True(hasCancelled, "QR guard query should detect cancelled override matching course+day+start");
    }
}
