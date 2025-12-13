using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// Oturum süresi biten yoklamaları otomatik sonlandıran servis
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
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await FinalizeExpiredSessions();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error in SessionFinalizationService");
                }

                await Task.Delay(_checkInterval, stoppingToken);
            }
        }

        private async Task FinalizeExpiredSessions()
        {
            using (var scope = _serviceProvider.CreateScope())
            {
                var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                var now = DateTime.Now;

                // Süresi bitmiş aktif oturumları bul
                var expiredSessions = await context.AttendanceSessions
                    .Include(s => s.Course)
                        .ThenInclude(c => c.StudentCourses)
                    .Where(s => s.IsActive && s.EndTime < now)
                    .ToListAsync();

                foreach (var session in expiredSessions)
                {
                    try
                    {
                        // Kayıtlı öğrencileri al
                        var enrolledStudentIds = session.Course.StudentCourses
                            .Where(sc => sc.IsActive)
                            .Select(sc => sc.StudentId)
                            .ToList();

                        // Yoklama kaydı olmayanları bul
                        var existingRecordStudentIds = await context.AttendanceRecords
                            .Where(ar => ar.SessionId == session.Id)
                            .Select(ar => ar.StudentId)
                            .ToListAsync();

                        var missingStudentIds = enrolledStudentIds.Except(existingRecordStudentIds).ToList();

                        // Katılmayan öğrenciler için kayıt oluştur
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
                                IsExcused = false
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
                                FailureReason = "Yoklamaya hiç katılmadı"
                            };

                            context.AttendanceAttempts.Add(attempt);
                        }

                        // Oturumu pasif yap (opsiyonel - yoklama kodu geçersiz olsun)
                        session.IsActive = false;

                        await context.SaveChangesAsync();

                        _logger.LogInformation($"Session {session.Id} finalized. {missingStudentIds.Count} absent records created.");
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, $"Error finalizing session {session.Id}");
                    }
                }
            }
        }
    }
}
