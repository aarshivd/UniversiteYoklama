using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public interface IScheduleConflictService
    {
        Task<(bool HasConflict, string Message)> CheckTeacherConflictAsync(
            int teacherId, int dayOfWeek, TimeSpan startTime, TimeSpan endTime, 
            int? excludeSessionTemplateId = null, int? excludeSingleSessionId = null);
            
        Task<(bool HasConflict, string Message)> CheckClassroomConflictAsync(
            int classroomId, int dayOfWeek, TimeSpan startTime, TimeSpan endTime, 
            int? excludeSessionTemplateId = null, int? excludeSingleSessionId = null);
            
        Task<(bool HasConflict, string Message)> CheckSingleSessionTeacherConflictAsync(
            int teacherId, DateTime startDateTime, DateTime endDateTime, int? excludeSingleSessionId = null);
            
        Task<(bool HasConflict, string Message)> CheckSingleSessionClassroomConflictAsync(
            int classroomId, DateTime startDateTime, DateTime endDateTime, int? excludeSingleSessionId = null);
            
        Task<(bool HasConflict, string Message)> CheckAttendanceSessionConflictAsync(
            int teacherId, int classroomId, DateTime startDateTime, DateTime endDateTime);
    }

    public class ScheduleConflictService : IScheduleConflictService
    {
        private readonly ApplicationDbContext _context;

        public ScheduleConflictService(ApplicationDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Öğretmenin haftalık program şablonlarında çakışma kontrolü
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckTeacherConflictAsync(
            int teacherId, int dayOfWeek, TimeSpan startTime, TimeSpan endTime, 
            int? excludeSessionTemplateId = null, int? excludeSingleSessionId = null)
        {
            // Öğretmenin bu gün için mevcut oturum şablonlarını kontrol et
            var conflictingTemplates = await _context.SessionTemplates
                .Include(st => st.Course)
                .ThenInclude(c => c.Classroom)
                .Where(st => st.Course.TeacherId == teacherId &&
                            st.DayOfWeek == dayOfWeek &&
                            st.IsActive &&
                            (!excludeSessionTemplateId.HasValue || st.Id != excludeSessionTemplateId.Value) &&
                            ((st.StartTime < endTime && st.EndTime > startTime))) // Zaman çakışması
                .ToListAsync();

            if (conflictingTemplates.Any())
            {
                var conflict = conflictingTemplates.First();
                return (true, $"Öğretmen '{conflict.Course.CourseName}' dersi için aynı gün ve saatte başka bir oturuma sahip. " +
                             $"Sınıf: {conflict.Classroom.Name}, Saat: {conflict.StartTime:hh\\:mm}-{conflict.EndTime:hh\\:mm}");
            }

            return (false, string.Empty);
        }

        /// <summary>
        /// Sınıfın haftalık program şablonlarında çakışma kontrolü
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckClassroomConflictAsync(
            int classroomId, int dayOfWeek, TimeSpan startTime, TimeSpan endTime, 
            int? excludeSessionTemplateId = null, int? excludeSingleSessionId = null)
        {
            // Bu sınıfın bu gün için mevcut oturum şablonlarını kontrol et
            var conflictingTemplates = await _context.SessionTemplates
                .Include(st => st.Course)
                .ThenInclude(c => c.Teacher)
                .Where(st => st.ClassroomId == classroomId &&
                            st.DayOfWeek == dayOfWeek &&
                            st.IsActive &&
                            (!excludeSessionTemplateId.HasValue || st.Id != excludeSessionTemplateId.Value) &&
                            ((st.StartTime < endTime && st.EndTime > startTime)))
                .ToListAsync();

            if (conflictingTemplates.Any())
            {
                var conflict = conflictingTemplates.First();
                return (true, $"Sınıf '{conflict.Course.CourseName}' dersi için aynı gün ve saatte başka bir oturumda kullanılıyor. " +
                             $"Öğretmen: {conflict.Course.Teacher.FirstName} {conflict.Course.Teacher.LastName}, " +
                             $"Saat: {conflict.StartTime:hh\\:mm}-{conflict.EndTime:hh\\:mm}");
            }

            return (false, string.Empty);
        }

        /// <summary>
        /// Öğretmenin tek seferlik oturumlarında çakışma kontrolü
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckSingleSessionTeacherConflictAsync(
            int teacherId, DateTime startDateTime, DateTime endDateTime, int? excludeSingleSessionId = null)
        {
            var dayOfWeek = (int)startDateTime.DayOfWeek;
            var timeStart = startDateTime.TimeOfDay;
            var timeEnd = endDateTime.TimeOfDay;

            // Haftalık şablonlarda çakışma var mı?
            var templateConflict = await CheckTeacherConflictAsync(
                teacherId, dayOfWeek, timeStart, timeEnd, null, excludeSingleSessionId);
            
            if (templateConflict.HasConflict)
            {
                return templateConflict;
            }

            // Tek seferlik oturumlarda çakışma var mı?
            var conflictingSingleSessions = await _context.SingleSessions
                .Include(ss => ss.Course)
                .ThenInclude(c => c.Classroom)
                .Where(ss => ss.Course.TeacherId == teacherId &&
                            ss.IsActive &&
                            (!excludeSingleSessionId.HasValue || ss.Id != excludeSingleSessionId.Value) &&
                            ss.StartDateTime.Date == startDateTime.Date &&
                            ((ss.StartDateTime < endDateTime && ss.EndDateTime > startDateTime)))
                .ToListAsync();

            if (conflictingSingleSessions.Any())
            {
                var conflict = conflictingSingleSessions.First();
                return (true, $"Öğretmen '{conflict.Course.CourseName}' dersi için aynı tarih ve saatte başka bir oturuma sahip. " +
                             $"Sınıf: {conflict.Classroom.Name}, " +
                             $"Tarih: {conflict.StartDateTime:dd.MM.yyyy HH:mm}-{conflict.EndDateTime:HH:mm}");
            }

            // Aktif yoklama oturumlarında çakışma var mı?
            var conflictingAttendanceSessions = await _context.AttendanceSessions
                .Include(ats => ats.Course)
                .Include(ats => ats.Classroom)
                .Where(ats => ats.TeacherId == teacherId &&
                             ats.IsActive &&
                             ats.StartTime.Date == startDateTime.Date &&
                             ((ats.StartTime < endDateTime && ats.EndTime > startDateTime)))
                .ToListAsync();

            if (conflictingAttendanceSessions.Any())
            {
                var conflict = conflictingAttendanceSessions.First();
                return (true, $"Öğretmen '{conflict.Course.CourseName}' dersi için aynı tarih ve saatte aktif bir yoklama oturumuna sahip. " +
                             $"Sınıf: {conflict.Classroom.Name}, " +
                             $"Tarih: {conflict.StartTime:dd.MM.yyyy HH:mm}-{conflict.EndTime:HH:mm}");
            }

            return (false, string.Empty);
        }

        /// <summary>
        /// Sınıfın tek seferlik oturumlarında çakışma kontrolü
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckSingleSessionClassroomConflictAsync(
            int classroomId, DateTime startDateTime, DateTime endDateTime, int? excludeSingleSessionId = null)
        {
            var dayOfWeek = (int)startDateTime.DayOfWeek;
            var timeStart = startDateTime.TimeOfDay;
            var timeEnd = endDateTime.TimeOfDay;

            // Haftalık şablonlarda çakışma var mı?
            var templateConflict = await CheckClassroomConflictAsync(
                classroomId, dayOfWeek, timeStart, timeEnd, null, excludeSingleSessionId);
            
            if (templateConflict.HasConflict)
            {
                return templateConflict;
            }

            // Tek seferlik oturumlarda çakışma var mı?
            var conflictingSingleSessions = await _context.SingleSessions
                .Include(ss => ss.Course)
                .ThenInclude(c => c.Teacher)
                .Where(ss => ss.ClassroomId == classroomId &&
                            ss.IsActive &&
                            (!excludeSingleSessionId.HasValue || ss.Id != excludeSingleSessionId.Value) &&
                            ss.StartDateTime.Date == startDateTime.Date &&
                            ((ss.StartDateTime < endDateTime && ss.EndDateTime > startDateTime)))
                .ToListAsync();

            if (conflictingSingleSessions.Any())
            {
                var conflict = conflictingSingleSessions.First();
                return (true, $"Sınıf '{conflict.Course.CourseName}' dersi için aynı tarih ve saatte başka bir oturumda kullanılıyor. " +
                             $"Öğretmen: {conflict.Course.Teacher.FirstName} {conflict.Course.Teacher.LastName}, " +
                             $"Tarih: {conflict.StartDateTime:dd.MM.yyyy HH:mm}-{conflict.EndDateTime:HH:mm}");
            }

            // Aktif yoklama oturumlarında çakışma var mı?
            var conflictingAttendanceSessions = await _context.AttendanceSessions
                .Include(ats => ats.Course)
                .ThenInclude(c => c.Teacher)
                .Where(ats => ats.ClassroomId == classroomId &&
                             ats.IsActive &&
                             ats.StartTime.Date == startDateTime.Date &&
                             ((ats.StartTime < endDateTime && ats.EndTime > startDateTime)))
                .ToListAsync();

            if (conflictingAttendanceSessions.Any())
            {
                var conflict = conflictingAttendanceSessions.First();
                return (true, $"Sınıf '{conflict.Course.CourseName}' dersi için aynı tarih ve saatte aktif bir yoklama oturumunda kullanılıyor. " +
                             $"Öğretmen: {conflict.Course.Teacher.FirstName} {conflict.Course.Teacher.LastName}, " +
                             $"Tarih: {conflict.StartTime:dd.MM.yyyy HH:mm}-{conflict.EndTime:HH:mm}");
            }

            return (false, string.Empty);
        }

        /// <summary>
        /// Yoklama oturumu başlatırken öğretmen ve sınıf çakışma kontrolü
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckAttendanceSessionConflictAsync(
            int teacherId, int classroomId, DateTime startDateTime, DateTime endDateTime)
        {
            // Öğretmen kontrolü
            var teacherConflict = await CheckSingleSessionTeacherConflictAsync(teacherId, startDateTime, endDateTime);
            if (teacherConflict.HasConflict)
            {
                return teacherConflict;
            }

            // Sınıf kontrolü
            var classroomConflict = await CheckSingleSessionClassroomConflictAsync(classroomId, startDateTime, endDateTime);
            if (classroomConflict.HasConflict)
            {
                return classroomConflict;
            }

            return (false, string.Empty);
        }
    }
}