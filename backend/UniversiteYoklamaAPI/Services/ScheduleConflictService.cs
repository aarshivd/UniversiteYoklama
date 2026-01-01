using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Helpers;

namespace UniversiteYoklamaAPI.Services
{
    public interface IScheduleConflictService
    {
        /// <summary>
        /// Öğretmenin haftalık program şablonlarında çakışma kontrolü
        /// </summary>
        Task<(bool HasConflict, string Message)> CheckTeacherConflictAsync(
            int teacherId, int dayOfWeek, TimeSpan startTime, TimeSpan endTime, 
            int? excludeCourseId = null, int? excludeSessionTemplateId = null);
            
        /// <summary>
        /// Sınıfın haftalık program şablonlarında çakışma kontrolü
        /// </summary>
        Task<(bool HasConflict, string Message)> CheckClassroomConflictAsync(
            int classroomId, int dayOfWeek, TimeSpan startTime, TimeSpan endTime, 
            int? excludeCourseId = null, int? excludeSessionTemplateId = null);
            
        /// <summary>
        /// Öğretmenin tek seferlik oturumlarında çakışma kontrolü
        /// </summary>
        Task<(bool HasConflict, string Message)> CheckSingleSessionTeacherConflictAsync(
            int teacherId, DateTime startDateTime, DateTime endDateTime, 
            int? excludeCourseId = null, int? excludeSingleSessionId = null);
            
        /// <summary>
        /// Sınıfın tek seferlik oturumlarında çakışma kontrolü
        /// </summary>
        Task<(bool HasConflict, string Message)> CheckSingleSessionClassroomConflictAsync(
            int classroomId, DateTime startDateTime, DateTime endDateTime, 
            int? excludeCourseId = null, int? excludeSingleSessionId = null);
            
        /// <summary>
        /// Yoklama oturumu başlatırken öğretmen ve sınıf çakışma kontrolü
        /// </summary>
        Task<(bool HasConflict, string Message)> CheckAttendanceSessionConflictAsync(
            int teacherId, int classroomId, DateTime startDateTime, DateTime endDateTime);
    }

    public class ScheduleConflictService : IScheduleConflictService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<ScheduleConflictService> _logger;

        public ScheduleConflictService(ApplicationDbContext context, ILogger<ScheduleConflictService> logger)
        {
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Öğretmenin haftalık program şablonlarında çakışma kontrolü
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckTeacherConflictAsync(
            int teacherId, int dayOfWeek, TimeSpan startTime, TimeSpan endTime, 
            int? excludeCourseId = null, int? excludeSessionTemplateId = null)
        {
            var conflictingTemplate = await _context.SessionTemplates
                .Include(st => st.Course)
                .Include(st => st.Classroom)
                .Where(st => st.Course.TeacherId == teacherId &&
                            st.DayOfWeek == dayOfWeek &&
                            st.IsActive &&
                            st.Course.IsActive &&
                            (!excludeCourseId.HasValue || st.CourseId != excludeCourseId.Value) &&
                            (!excludeSessionTemplateId.HasValue || st.Id != excludeSessionTemplateId.Value) &&
                            ScheduleHelper.TimesOverlap(st.StartTime, st.EndTime, startTime, endTime))
                .FirstOrDefaultAsync();

            if (conflictingTemplate != null)
            {
                var dayName = ScheduleHelper.GetDayOfWeekName(dayOfWeek);
                var message = $"Öğretmen '{conflictingTemplate.Course.CourseName}' dersi için " +
                             $"{dayName} günü {conflictingTemplate.StartTime:hh\\:mm}-{conflictingTemplate.EndTime:hh\\:mm} " +
                             $"saatlerinde başka bir oturuma sahip. " +
                             $"Sınıf: {conflictingTemplate.Classroom?.Name ?? "Belirtilmemiş"}";
                return (true, message);
            }

            return (false, string.Empty);
        }

        /// <summary>
        /// Sınıfın haftalık program şablonlarında çakışma kontrolü
        /// NOT: SessionTemplate.ClassroomId kullanılıyor (Course.ClassroomId DEĞİL!)
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckClassroomConflictAsync(
            int classroomId, int dayOfWeek, TimeSpan startTime, TimeSpan endTime, 
            int? excludeCourseId = null, int? excludeSessionTemplateId = null)
        {
            var conflictingTemplate = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Classroom)
                .Where(st => st.ClassroomId == classroomId && // SessionTemplate'in ClassroomId'si
                            st.DayOfWeek == dayOfWeek &&
                            st.IsActive &&
                            st.Course.IsActive &&
                            (!excludeCourseId.HasValue || st.CourseId != excludeCourseId.Value) &&
                            (!excludeSessionTemplateId.HasValue || st.Id != excludeSessionTemplateId.Value) &&
                            ScheduleHelper.TimesOverlap(st.StartTime, st.EndTime, startTime, endTime))
                .FirstOrDefaultAsync();

            if (conflictingTemplate != null)
            {
                var dayName = ScheduleHelper.GetDayOfWeekName(dayOfWeek);
                var teacherName = conflictingTemplate.Course.Teacher != null 
                    ? $"{conflictingTemplate.Course.Teacher.FirstName} {conflictingTemplate.Course.Teacher.LastName}"
                    : "Bilinmiyor";
                var message = $"'{conflictingTemplate.Classroom?.Name ?? "Sınıf"}' sınıfı " +
                             $"'{conflictingTemplate.Course.CourseName}' dersi tarafından " +
                             $"{dayName} günü {conflictingTemplate.StartTime:hh\\:mm}-{conflictingTemplate.EndTime:hh\\:mm} " +
                             $"saatlerinde kullanılıyor. Öğretmen: {teacherName}";
                return (true, message);
            }

            return (false, string.Empty);
        }

        /// <summary>
        /// Öğretmenin tek seferlik oturumlarında çakışma kontrolü
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckSingleSessionTeacherConflictAsync(
            int teacherId, DateTime startDateTime, DateTime endDateTime, 
            int? excludeCourseId = null, int? excludeSingleSessionId = null)
        {
            var dayOfWeek = (int)startDateTime.DayOfWeek;
            var timeStart = startDateTime.TimeOfDay;
            var timeEnd = endDateTime.TimeOfDay;

            // Haftalık şablonlarda çakışma var mı?
            var templateConflict = await CheckTeacherConflictAsync(
                teacherId, dayOfWeek, timeStart, timeEnd, excludeCourseId, null);
            
            if (templateConflict.HasConflict)
            {
                return templateConflict;
            }

            // Tek seferlik oturumlarda çakışma var mı?
            var conflictingSingleSession = await _context.SingleSessions
                .Include(ss => ss.Course)
                .Include(ss => ss.Classroom)
                .Where(ss => ss.Course.TeacherId == teacherId &&
                            ss.IsActive &&
                            ss.Course.IsActive &&
                            (!excludeCourseId.HasValue || ss.CourseId != excludeCourseId.Value) &&
                            (!excludeSingleSessionId.HasValue || ss.Id != excludeSingleSessionId.Value) &&
                            ss.StartDateTime.Date == startDateTime.Date &&
                            ScheduleHelper.DateTimesOverlap(ss.StartDateTime, ss.EndDateTime, startDateTime, endDateTime))
                .FirstOrDefaultAsync();

            if (conflictingSingleSession != null)
            {
                var message = $"Öğretmen '{conflictingSingleSession.Course.CourseName}' dersi için " +
                             $"{conflictingSingleSession.StartDateTime:dd.MM.yyyy HH:mm}-{conflictingSingleSession.EndDateTime:HH:mm} " +
                             $"saatlerinde başka bir oturuma sahip. " +
                             $"Sınıf: {conflictingSingleSession.Classroom?.Name ?? "Belirtilmemiş"}";
                return (true, message);
            }

            // Aktif yoklama oturumlarında çakışma var mı?
            var conflictingAttendance = await _context.AttendanceSessions
                .Include(ats => ats.Course)
                .Include(ats => ats.Classroom)
                .Where(ats => ats.TeacherId == teacherId &&
                             ats.IsActive &&
                             ats.StartTime.Date == startDateTime.Date &&
                             ScheduleHelper.DateTimesOverlap(ats.StartTime, ats.EndTime, startDateTime, endDateTime))
                .FirstOrDefaultAsync();

            if (conflictingAttendance != null)
            {
                var message = $"Öğretmen '{conflictingAttendance.Course.CourseName}' dersi için " +
                             $"{conflictingAttendance.StartTime:dd.MM.yyyy HH:mm}-{conflictingAttendance.EndTime:HH:mm} " +
                             $"saatlerinde aktif bir yoklama oturumuna sahip. " +
                             $"Sınıf: {conflictingAttendance.Classroom?.Name ?? "Belirtilmemiş"}";
                return (true, message);
            }

            return (false, string.Empty);
        }

        /// <summary>
        /// Sınıfın tek seferlik oturumlarında çakışma kontrolü
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckSingleSessionClassroomConflictAsync(
            int classroomId, DateTime startDateTime, DateTime endDateTime, 
            int? excludeCourseId = null, int? excludeSingleSessionId = null)
        {
            var dayOfWeek = (int)startDateTime.DayOfWeek;
            var timeStart = startDateTime.TimeOfDay;
            var timeEnd = endDateTime.TimeOfDay;

            // Haftalık şablonlarda çakışma var mı?
            var templateConflict = await CheckClassroomConflictAsync(
                classroomId, dayOfWeek, timeStart, timeEnd, excludeCourseId, null);
            
            if (templateConflict.HasConflict)
            {
                return templateConflict;
            }

            // Tek seferlik oturumlarda çakışma var mı?
            var conflictingSingleSession = await _context.SingleSessions
                .Include(ss => ss.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(ss => ss.Classroom)
                .Where(ss => ss.ClassroomId == classroomId &&
                            ss.IsActive &&
                            ss.Course.IsActive &&
                            (!excludeCourseId.HasValue || ss.CourseId != excludeCourseId.Value) &&
                            (!excludeSingleSessionId.HasValue || ss.Id != excludeSingleSessionId.Value) &&
                            ss.StartDateTime.Date == startDateTime.Date &&
                            ScheduleHelper.DateTimesOverlap(ss.StartDateTime, ss.EndDateTime, startDateTime, endDateTime))
                .FirstOrDefaultAsync();

            if (conflictingSingleSession != null)
            {
                var teacherName = conflictingSingleSession.Course.Teacher != null 
                    ? $"{conflictingSingleSession.Course.Teacher.FirstName} {conflictingSingleSession.Course.Teacher.LastName}"
                    : "Bilinmiyor";
                var message = $"'{conflictingSingleSession.Classroom?.Name ?? "Sınıf"}' sınıfı " +
                             $"'{conflictingSingleSession.Course.CourseName}' dersi tarafından " +
                             $"{conflictingSingleSession.StartDateTime:dd.MM.yyyy HH:mm}-{conflictingSingleSession.EndDateTime:HH:mm} " +
                             $"saatlerinde kullanılıyor. Öğretmen: {teacherName}";
                return (true, message);
            }

            // Aktif yoklama oturumlarında çakışma var mı?
            var conflictingAttendance = await _context.AttendanceSessions
                .Include(ats => ats.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(ats => ats.Classroom)
                .Where(ats => ats.ClassroomId == classroomId &&
                             ats.IsActive &&
                             ats.StartTime.Date == startDateTime.Date &&
                             ScheduleHelper.DateTimesOverlap(ats.StartTime, ats.EndTime, startDateTime, endDateTime))
                .FirstOrDefaultAsync();

            if (conflictingAttendance != null)
            {
                var teacherName = conflictingAttendance.Course.Teacher != null 
                    ? $"{conflictingAttendance.Course.Teacher.FirstName} {conflictingAttendance.Course.Teacher.LastName}"
                    : "Bilinmiyor";
                var message = $"'{conflictingAttendance.Classroom?.Name ?? "Sınıf"}' sınıfı " +
                             $"'{conflictingAttendance.Course.CourseName}' dersi için " +
                             $"{conflictingAttendance.StartTime:dd.MM.yyyy HH:mm}-{conflictingAttendance.EndTime:HH:mm} " +
                             $"saatlerinde aktif yoklama oturumunda kullanılıyor. Öğretmen: {teacherName}";
                return (true, message);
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
            var teacherConflict = await CheckSingleSessionTeacherConflictAsync(
                teacherId, startDateTime, endDateTime);
            if (teacherConflict.HasConflict)
            {
                return teacherConflict;
            }

            // Sınıf kontrolü
            var classroomConflict = await CheckSingleSessionClassroomConflictAsync(
                classroomId, startDateTime, endDateTime);
            if (classroomConflict.HasConflict)
            {
                return classroomConflict;
            }

            return (false, string.Empty);
        }
    }
}