using Microsoft.EntityFrameworkCore;
using Quartz;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Jobs
{
    [DisallowConcurrentExecution]
    public class FailedByAbsenceUpdateJob : IJob
    {
        private readonly ApplicationDbContext _context;
        private readonly IAbsenceLimitService _absenceService;
        private readonly ILogger<FailedByAbsenceUpdateJob> _logger;

        public FailedByAbsenceUpdateJob(
            ApplicationDbContext context,
            IAbsenceLimitService absenceService,
            ILogger<FailedByAbsenceUpdateJob> logger)
        {
            _context = context;
            _absenceService = absenceService;
            _logger = logger;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            var ct = context.CancellationToken;

            var activeSemesterIds = await _context.Semesters
                .Where(s => s.IsCurrent && s.IsActive)
                .Select(s => s.Id)
                .ToListAsync(ct);

            if (activeSemesterIds.Count == 0)
            {
                _logger.LogInformation("FailedByAbsenceUpdateJob: aktif donem yok, atlandi");
                return;
            }

            var enrollments = await _context.StudentCourses
                .AsNoTracking()
                .Where(sc => sc.IsActive
                            && !sc.IsFailedByAbsence
                            && activeSemesterIds.Contains(sc.SemesterId))
                .Select(sc => new { sc.StudentId, sc.CourseId, sc.SemesterId })
                .ToListAsync(ct);

            int newlyFlagged = 0;
            int errors = 0;

            foreach (var e in enrollments)
            {
                ct.ThrowIfCancellationRequested();

                try
                {
                    var limit = await _absenceService.GetStudentAbsenceLimitAsync(
                        e.StudentId, e.CourseId, e.SemesterId);

                    if (limit.IsFailedByAbsence)
                        newlyFlagged++;
                }
                catch (Exception ex)
                {
                    errors++;
                    _logger.LogWarning(ex,
                        "FailedByAbsenceUpdateJob: StudentId={StudentId} CourseId={CourseId} kontrol basarisiz",
                        e.StudentId, e.CourseId);
                }
            }

            _logger.LogInformation(
                "FailedByAbsenceUpdateJob: {Scanned} kayit tarandi, {Failed} yeni IsFailedByAbsence, {Errors} hata",
                enrollments.Count, newlyFlagged, errors);
        }
    }
}
