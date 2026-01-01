using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// Oturum süresi biten yoklamaları otomatik sonlandıran background service
    /// - Süresi biten aktif oturumları bulur
    /// - Katılmayan öğrenciler için "Absent" kaydı oluşturur
    /// - Oturumu pasif yapar
    /// </summary>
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
            // ✅ FIX: Use DateTime.UtcNow for timezone safety
            var now = DateTime.UtcNow;

            // Süresi bitmiş aktif oturumları bul
            var expiredSessions = await context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.StudentCourses.Where(sc => sc.IsActive))
                .Where(s => s.IsActive && s.EndTime < now)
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
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, $"Error finalizing session {session.Id}");
                }
            }
        }

        private async Task FinalizeSessionAsync(ApplicationDbContext context, AttendanceSession session, DateTime now)
        {
            // Kayıtlı öğrencileri al
            var enrolledStudentIds = session.Course.StudentCourses
                .Where(sc => sc.IsActive)
                .Select(sc => sc.StudentId)
                .ToList();

            if (!enrolledStudentIds.Any())
            {
                // Kayıtlı öğrenci yoksa sadece oturumu pasif yap
                session.IsActive = false;
                await context.SaveChangesAsync();
                _logger.LogInformation($"Session {session.Id} finalized (no enrolled students).");
                return;
            }

            // Mevcut yoklama kayıtları olan öğrencileri bul
            var existingRecordStudentIds = await context.AttendanceRecords
                .Where(ar => ar.SessionId == session.Id)
                .Select(ar => ar.StudentId)
                .ToListAsync();

            // Yoklama kaydı olmayan öğrencileri bul
            var missingStudentIds = enrolledStudentIds
                .Except(existingRecordStudentIds)
                .ToList();

            var newRecordsCount = 0;

            // Katılmayan öğrenciler için kayıt oluştur
            foreach (var studentId in missingStudentIds)
            {
                // ✅ LATE ARRIVAL: Yoklama kaydı oluştur (Absent - hiç katılmadı)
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
                    Status = AttendanceStatus.Absent  // ✅ NEW: Hiç katılmadı
                };

                context.AttendanceRecords.Add(attendanceRecord);

                // Başarısız deneme kaydı oluştur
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
                    FailureReason = "Yoklamaya hiç katılmadı (Otomatik kayıt)"
                };

                context.AttendanceAttempts.Add(attempt);
                newRecordsCount++;
            }

            // Oturumu pasif yap
            session.IsActive = false;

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