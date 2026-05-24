using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services.Schedule;

public static class SessionOverrideScopePolicy
{
    public static IQueryable<SessionTemplateOverride> ApplyScope(
        IQueryable<SessionTemplateOverride> q, string role, int userId, int? deptId, int? facId)
        => role switch
        {
            "SuperAdmin" or "Admin" => q,
            "AlfaAdmin" => q.Where(o => o.SessionTemplate.Course.Department.FacultyId == facId),
            "Dean" => q.Where(o => o.SessionTemplate.Course.DepartmentId == deptId),
            "Teacher" => q.Where(o => o.SessionTemplate.Course.TeacherId == userId),
            _ => q.Where(o => false)
        };

    public static async Task<bool> CanModifyAsync(
        SessionTemplateOverride entity,
        string role,
        int userId,
        int? deptId,
        int? facId,
        ApplicationDbContext ctx)
    {
        if (role is "SuperAdmin" or "Admin") return true;

        var course = await ctx.SessionTemplates
            .Where(t => t.Id == entity.SessionTemplateId)
            .Select(t => new { t.Course.TeacherId, t.Course.DepartmentId, t.Course.Department.FacultyId })
            .FirstOrDefaultAsync();

        if (course == null) return false;

        return role switch
        {
            "AlfaAdmin" => course.FacultyId == facId,
            "Dean" => course.DepartmentId == deptId,
            "Teacher" => course.TeacherId == userId,
            _ => false
        };
    }

    public static async Task<bool> CanCreateForTemplateAsync(
        int sessionTemplateId,
        string role,
        int userId,
        int? deptId,
        int? facId,
        ApplicationDbContext ctx)
    {
        if (role is "SuperAdmin" or "Admin") return true;

        var course = await ctx.SessionTemplates
            .Where(t => t.Id == sessionTemplateId)
            .Select(t => new { t.Course.TeacherId, t.Course.DepartmentId, t.Course.Department.FacultyId })
            .FirstOrDefaultAsync();

        if (course == null) return false;

        return role switch
        {
            "AlfaAdmin" => course.FacultyId == facId,
            "Dean" => course.DepartmentId == deptId,
            "Teacher" => course.TeacherId == userId,
            _ => false
        };
    }
}
