using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class SessionFinalizationService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<SessionFinalizationService> _logger;
        private readonly TimeSpan _checkInterval = TimeSpan.FromMinutes(5);

        public SessionFinalizationService(
            IServiceProvider serviceProvider,
            ILogger<SessionFinalizationService> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("SessionFinalizationService started.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await FinalizeExpiredSessionsAsync();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error in SessionFinalizationService main loop.");
                }

                await Task.Delay(_checkInterval, stoppingToken);
            }

            _logger.LogInformation("SessionFinalizationService stopped.");
        }

        private async Task FinalizeExpiredSessionsAsync()
        {
            using var scope = _serviceProvider.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

            var expiredSessions = await context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.StudentCourses.Where(sc => sc.IsActive))
                .Where(s => s.IsActive && s.EndTime < now &&
                            (s.BlockGroupId == null || s.Id == s.BlockOwnerSessionId))
                .ToListAsync();

            if (!expiredSessions.Any())
            {
                return;
            }

            _logger.LogInformation($"Found {expiredSessions.Count} expired sessions to finalize.");

            foreach (var session in expiredSessions)
            {
                try
                {
                    await FinalizeSessionAsync(context, session, now);

                    if (session.BlockGroupId.HasValue && session.Id == session.BlockOwnerSessionId)
                    {
                        try
                        {
                            var attendanceService = scope.ServiceProvider.GetRequiredService<IAttendanceService>();
                            await attendanceService.AutoFinalizeBlockAsync(session.Id);
                            _logger.LogInformation(
                                "Block auto-finalize triggered for owner session {SessionId} (BlockGroupId={BlockId}).",
                                session.Id, session.BlockGroupId);
                        }
                        catch (Exception innerEx)
                        {
                            _logger.LogError(innerEx, "Block auto-finalize failed for owner session {SessionId}.", session.Id);
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, $"Error finalizing session {session.Id}");
                }
            }
        }

        private async Task FinalizeSessionAsync(ApplicationDbContext context, AttendanceSession session, DateTime now)
        {
            var enrolledStudentIds = session.Course.StudentCourses
                .Where(sc => sc.IsActive)
                .Select(sc => sc.StudentId)
                .ToList();

            if (!enrolledStudentIds.Any())
            {
                session.IsActive = false;
                session.IsFinalized = true;
                await context.SaveChangesAsync();
                _logger.LogInformation($"Session {session.Id} finalized (no enrolled students).");
                return;
            }

            var existingRecordStudentIds = await context.AttendanceRecords
                .Where(ar => ar.SessionId == session.Id)
                .Select(ar => ar.StudentId)
                .ToListAsync();

            var missingStudentIds = enrolledStudentIds
                .Except(existingRecordStudentIds)
                .ToList();

            var pendingRecords = await context.AttendanceRecords
                .Where(ar => ar.SessionId == session.Id && ar.Status == AttendanceStatus.Pending)
                .ToListAsync();

            foreach (var pendingRecord in pendingRecords)
            {
                pendingRecord.Status = AttendanceStatus.PresentInvalidLocation;
                pendingRecord.IsPresent = false;
            }

            var newRecordsCount = 0;

            foreach (var studentId in missingStudentIds)
            {
                var attendanceRecord = new AttendanceRecord
                {
                    SessionId = session.Id,
                    StudentId = studentId,
                    Timestamp = session.EndTime,
                    IsPresent = false,
                    LocationLatitude = null,
                    LocationLongitude = null,
                    DistanceFromClassroom = null,
                    IsLocationValid = false,
                    IsExcused = false,
                    Status = AttendanceStatus.Absent
                };

                context.AttendanceRecords.Add(attendanceRecord);

                var attempt = new AttendanceAttempt
                {
                    SessionId = session.Id,
                    StudentId = studentId,
                    AttemptTime = session.EndTime,
                    LocationLatitude = null,
                    LocationLongitude = null,
                    DistanceFromClassroom = null,
                    IsLocationValid = false,
                    IsSuccessful = false,
                    FailureReason = "Yoklamaya hiÃ§ katÄ±lmadÄ± (Otomatik kayÄ±t)"
                };

                context.AttendanceAttempts.Add(attempt);
                newRecordsCount++;
            }

            session.IsActive = false;
            session.IsFinalized = true;

            await context.SaveChangesAsync();

            _logger.LogInformation(
                $"Session {session.Id} finalized. " +
                $"Course: {session.Course.CourseName}, " +
                $"Enrolled: {enrolledStudentIds.Count}, " +
                $"Attended: {existingRecordStudentIds.Count}, " +
                $"New absent records: {newRecordsCount}");
        }
    }
}
