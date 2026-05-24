using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services.Schedule;

public sealed record OverrideValidationResult(bool IsValid, string? MessageKey, string? Message);

public static class SessionOverrideValidator
{
    public static OverrideValidationResult ValidateTimeOrder(TimeSpan? start, TimeSpan? end)
    {
        if (start.HasValue && end.HasValue && end <= start)
        {
            return new OverrideValidationResult(false,
                SessionOverrideMessageKeys.InvalidTime,
                "Bitiş saati başlangıç saatinden sonra olmalıdır");
        }
        return new OverrideValidationResult(true, null, null);
    }

    public static async Task<OverrideValidationResult> ValidateSemesterBoundaryAsync(
        ApplicationDbContext ctx, int sessionTemplateId, DateTime overrideDate)
    {
        var semester = await ctx.SessionTemplates
            .Where(st => st.Id == sessionTemplateId)
            .Select(st => st.Course != null ? st.Course.Semester : null)
            .FirstOrDefaultAsync();

        if (semester == null)
        {
            return new OverrideValidationResult(true, null, null);
        }

        if (overrideDate.Date < semester.StartDate.Date || overrideDate.Date > semester.EndDate.Date)
        {
            return new OverrideValidationResult(false,
                SessionOverrideMessageKeys.BoundaryViolation,
                $"Override tarihi dönem aralığı dışında ({semester.StartDate:yyyy-MM-dd} - {semester.EndDate:yyyy-MM-dd})");
        }
        return new OverrideValidationResult(true, null, null);
    }
}
