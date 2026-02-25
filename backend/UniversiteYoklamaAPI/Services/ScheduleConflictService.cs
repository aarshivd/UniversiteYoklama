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
            int teacherId, int classroomId, DateTime startDateTime, DateTime endDateTime,
            int? excludeCourseId = null);
    }

    public class ScheduleConflictService : IScheduleConflictService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<ScheduleConflictService> _logger;
        private readonly ISystemTimeService _timeService;

        public ScheduleConflictService(ApplicationDbContext context, ILogger<ScheduleConflictService> logger, ISystemTimeService timeService)
        {
            _context = context;
            _logger = logger;
            _timeService = timeService;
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
                            st.StartTime < endTime && st.EndTime > startTime)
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
                            st.StartTime < endTime && st.EndTime > startTime)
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
        /// Öğretmenin tek seferlik oturumlarında çakışma kontrolü (Override-Aware)
        /// Belirli bir tarihte override varsa: iptal edilmişse atla, farklı saat/öğretmen varsa override değerlerini kullan
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckSingleSessionTeacherConflictAsync(
            int teacherId, DateTime startDateTime, DateTime endDateTime,
            int? excludeCourseId = null, int? excludeSingleSessionId = null)
        {
            var dayOfWeek = (int)startDateTime.DayOfWeek;
            var timeStart = startDateTime.TimeOfDay;
            var timeEnd = endDateTime.TimeOfDay;
            var checkDate = startDateTime.Date;

            // ── Haftalık şablonlarda çakışma (Override-Aware) ──────────────────────
            var potentialTemplates = await _context.SessionTemplates
                .Include(st => st.Course)
                .Include(st => st.Classroom)
                .Where(st => st.Course.TeacherId == teacherId &&
                            st.DayOfWeek == dayOfWeek &&
                            st.IsActive &&
                            st.Course.IsActive &&
                            (!excludeCourseId.HasValue || st.CourseId != excludeCourseId.Value))
                .ToListAsync();

            foreach (var template in potentialTemplates)
            {
                // Bu şablon için bu tarihte aktif override var mı?
                var overrideForDate = await _context.SessionTemplateOverrides
                    .FirstOrDefaultAsync(o => o.SessionTemplateId == template.Id
                                             && o.OverrideDate.Date == checkDate
                                             && o.IsActive);

                if (overrideForDate != null)
                {
                    // İptal edilmişse çakışma yok, atla
                    if (overrideForDate.IsCancelled)
                        continue;

                    // Override'da farklı öğretmen varsa, bu öğretmeni etkilemiyor → atla
                    if (overrideForDate.OverrideTeacherId.HasValue && overrideForDate.OverrideTeacherId != teacherId)
                        continue;

                    // Override saatlerini kullan (varsa)
                    var effectiveStart = overrideForDate.OverrideStartTime ?? template.StartTime;
                    var effectiveEnd = overrideForDate.OverrideEndTime ?? template.EndTime;

                    if (effectiveStart < timeEnd && effectiveEnd > timeStart)
                    {
                        var dayName = ScheduleHelper.GetDayOfWeekName(dayOfWeek);
                        var message = $"Öğretmen '{template.Course.CourseName}' dersi için " +
                                     $"{dayName} günü {effectiveStart:hh\\:mm}-{effectiveEnd:hh\\:mm} " +
                                     $"saatlerinde başka bir oturuma sahip (düzenlenmiş). " +
                                     $"Sınıf: {template.Classroom?.Name ?? "Belirtilmemiş"}";
                        return (true, message);
                    }
                }
                else
                {
                    // Override yok, template değerlerini kullan
                    if (template.StartTime < timeEnd && template.EndTime > timeStart)
                    {
                        var dayName = ScheduleHelper.GetDayOfWeekName(dayOfWeek);
                        var message = $"Öğretmen '{template.Course.CourseName}' dersi için " +
                                     $"{dayName} günü {template.StartTime:hh\\:mm}-{template.EndTime:hh\\:mm} " +
                                     $"saatlerinde başka bir oturuma sahip. " +
                                     $"Sınıf: {template.Classroom?.Name ?? "Belirtilmemiş"}";
                        return (true, message);
                    }
                }
            }

            // ── Override ile öğretmen değişmiş şablonlar (farklı öğretmenden bu öğretmene) ──
            var overridesAssignedToTeacher = await _context.SessionTemplateOverrides
                .Include(o => o.SessionTemplate)
                    .ThenInclude(st => st.Course)
                .Include(o => o.SessionTemplate)
                    .ThenInclude(st => st.Classroom)
                .Where(o => o.OverrideTeacherId == teacherId &&
                           o.OverrideDate.Date == checkDate &&
                           o.IsActive &&
                           !o.IsCancelled &&
                           o.SessionTemplate.IsActive &&
                           o.SessionTemplate.Course.IsActive &&
                           o.SessionTemplate.Course.TeacherId != teacherId && // farklı öğretmenin şablonu
                           (!excludeCourseId.HasValue || o.SessionTemplate.CourseId != excludeCourseId.Value))
                .ToListAsync();

            foreach (var ov in overridesAssignedToTeacher)
            {
                var effectiveStart = ov.OverrideStartTime ?? ov.SessionTemplate.StartTime;
                var effectiveEnd = ov.OverrideEndTime ?? ov.SessionTemplate.EndTime;

                if (effectiveStart < timeEnd && effectiveEnd > timeStart)
                {
                    var dayName = ScheduleHelper.GetDayOfWeekName(dayOfWeek);
                    var message = $"Öğretmen '{ov.SessionTemplate.Course.CourseName}' dersi için " +
                                 $"{dayName} günü {effectiveStart:hh\\:mm}-{effectiveEnd:hh\\:mm} " +
                                 $"saatlerinde başka bir oturuma sahip (override ile atanmış). " +
                                 $"Sınıf: {ov.SessionTemplate.Classroom?.Name ?? "Belirtilmemiş"}";
                    return (true, message);
                }
            }

            // ── Tek seferlik oturumlarda çakışma ──────────────────────────────────
            var conflictingSingleSession = await _context.SingleSessions
                .Include(ss => ss.Course)
                .Include(ss => ss.Classroom)
                .Where(ss => (ss.TeacherId == teacherId || (ss.TeacherId == null && ss.Course.TeacherId == teacherId)) &&
                            ss.IsActive &&
                            ss.Course.IsActive &&
                            (!excludeCourseId.HasValue || ss.CourseId != excludeCourseId.Value) &&
                            (!excludeSingleSessionId.HasValue || ss.Id != excludeSingleSessionId.Value) &&
                            ss.StartDateTime.Date == startDateTime.Date &&
                            ss.StartDateTime < endDateTime && ss.EndDateTime > startDateTime)
                .FirstOrDefaultAsync();

            if (conflictingSingleSession != null)
            {
                var localStart1 = _timeService.ToLocalTime(conflictingSingleSession.StartDateTime);
                var localEnd1 = _timeService.ToLocalTime(conflictingSingleSession.EndDateTime);
                var message = $"Öğretmen '{conflictingSingleSession.Course.CourseName}' dersi için " +
                             $"{localStart1:dd.MM.yyyy HH:mm}-{localEnd1:HH:mm} " +
                             $"saatlerinde başka bir oturuma sahip. " +
                             $"Sınıf: {conflictingSingleSession.Classroom?.Name ?? "Belirtilmemiş"}";
                return (true, message);
            }

            // ── Aktif yoklama oturumlarında çakışma ───────────────────────────────
            var conflictingAttendance = await _context.AttendanceSessions
                .Include(ats => ats.Course)
                .Include(ats => ats.Classroom)
                .Where(ats => ats.TeacherId == teacherId &&
                             ats.IsActive &&
                             ats.StartTime.Date == startDateTime.Date &&
                             ats.StartTime < endDateTime && ats.EndTime > startDateTime)
                .FirstOrDefaultAsync();

            if (conflictingAttendance != null)
            {
                var localStart2 = _timeService.ToLocalTime(conflictingAttendance.StartTime);
                var localEnd2 = _timeService.ToLocalTime(conflictingAttendance.EndTime);
                var message = $"Öğretmen '{conflictingAttendance.Course.CourseName}' dersi için " +
                             $"{localStart2:dd.MM.yyyy HH:mm}-{localEnd2:HH:mm} " +
                             $"saatlerinde aktif bir yoklama oturumuna sahip. " +
                             $"Sınıf: {conflictingAttendance.Classroom?.Name ?? "Belirtilmemiş"}";
                return (true, message);
            }

            return (false, string.Empty);
        }

        /// <summary>
        /// Sınıfın tek seferlik oturumlarında çakışma kontrolü (Override-Aware)
        /// Belirli bir tarihte override varsa: iptal edilmişse atla, farklı saat/sınıf varsa override değerlerini kullan
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckSingleSessionClassroomConflictAsync(
            int classroomId, DateTime startDateTime, DateTime endDateTime,
            int? excludeCourseId = null, int? excludeSingleSessionId = null)
        {
            var dayOfWeek = (int)startDateTime.DayOfWeek;
            var timeStart = startDateTime.TimeOfDay;
            var timeEnd = endDateTime.TimeOfDay;
            var checkDate = startDateTime.Date;

            // ── Haftalık şablonlarda çakışma (Override-Aware) ──────────────────────
            var potentialTemplates = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Classroom)
                .Where(st => st.ClassroomId == classroomId &&
                            st.DayOfWeek == dayOfWeek &&
                            st.IsActive &&
                            st.Course.IsActive &&
                            (!excludeCourseId.HasValue || st.CourseId != excludeCourseId.Value))
                .ToListAsync();

            foreach (var template in potentialTemplates)
            {
                var overrideForDate = await _context.SessionTemplateOverrides
                    .FirstOrDefaultAsync(o => o.SessionTemplateId == template.Id
                                             && o.OverrideDate.Date == checkDate
                                             && o.IsActive);

                if (overrideForDate != null)
                {
                    // İptal edilmişse çakışma yok, atla
                    if (overrideForDate.IsCancelled)
                        continue;

                    // Override'da farklı sınıf varsa, bu sınıfı etkilemiyor → atla
                    if (overrideForDate.OverrideClassroomId.HasValue && overrideForDate.OverrideClassroomId != classroomId)
                        continue;

                    var effectiveStart = overrideForDate.OverrideStartTime ?? template.StartTime;
                    var effectiveEnd = overrideForDate.OverrideEndTime ?? template.EndTime;

                    if (effectiveStart < timeEnd && effectiveEnd > timeStart)
                    {
                        var dayName = ScheduleHelper.GetDayOfWeekName(dayOfWeek);
                        var teacherName = template.Course.Teacher != null
                            ? $"{template.Course.Teacher.FirstName} {template.Course.Teacher.LastName}"
                            : "Bilinmiyor";
                        var message = $"'{template.Classroom?.Name ?? "Sınıf"}' sınıfı " +
                                     $"'{template.Course.CourseName}' dersi tarafından " +
                                     $"{dayName} günü {effectiveStart:hh\\:mm}-{effectiveEnd:hh\\:mm} " +
                                     $"saatlerinde kullanılıyor (düzenlenmiş). Öğretmen: {teacherName}";
                        return (true, message);
                    }
                }
                else
                {
                    if (template.StartTime < timeEnd && template.EndTime > timeStart)
                    {
                        var dayName = ScheduleHelper.GetDayOfWeekName(dayOfWeek);
                        var teacherName = template.Course.Teacher != null
                            ? $"{template.Course.Teacher.FirstName} {template.Course.Teacher.LastName}"
                            : "Bilinmiyor";
                        var message = $"'{template.Classroom?.Name ?? "Sınıf"}' sınıfı " +
                                     $"'{template.Course.CourseName}' dersi tarafından " +
                                     $"{dayName} günü {template.StartTime:hh\\:mm}-{template.EndTime:hh\\:mm} " +
                                     $"saatlerinde kullanılıyor. Öğretmen: {teacherName}";
                        return (true, message);
                    }
                }
            }

            // ── Override ile sınıf değişmiş şablonlar (farklı sınıftan bu sınıfa) ──
            var overridesAssignedToClassroom = await _context.SessionTemplateOverrides
                .Include(o => o.SessionTemplate)
                    .ThenInclude(st => st.Course)
                        .ThenInclude(c => c.Teacher)
                .Include(o => o.SessionTemplate)
                    .ThenInclude(st => st.Classroom)
                .Where(o => o.OverrideClassroomId == classroomId &&
                           o.OverrideDate.Date == checkDate &&
                           o.IsActive &&
                           !o.IsCancelled &&
                           o.SessionTemplate.IsActive &&
                           o.SessionTemplate.Course.IsActive &&
                           o.SessionTemplate.ClassroomId != classroomId && // farklı sınıfın şablonu
                           (!excludeCourseId.HasValue || o.SessionTemplate.CourseId != excludeCourseId.Value))
                .ToListAsync();

            foreach (var ov in overridesAssignedToClassroom)
            {
                var effectiveStart = ov.OverrideStartTime ?? ov.SessionTemplate.StartTime;
                var effectiveEnd = ov.OverrideEndTime ?? ov.SessionTemplate.EndTime;

                if (effectiveStart < timeEnd && effectiveEnd > timeStart)
                {
                    var dayName = ScheduleHelper.GetDayOfWeekName(dayOfWeek);
                    var classroomName = _context.Classrooms.Find(classroomId)?.Name ?? "Sınıf";
                    var teacherName = ov.SessionTemplate.Course.Teacher != null
                        ? $"{ov.SessionTemplate.Course.Teacher.FirstName} {ov.SessionTemplate.Course.Teacher.LastName}"
                        : "Bilinmiyor";
                    var message = $"'{classroomName}' sınıfı " +
                                 $"'{ov.SessionTemplate.Course.CourseName}' dersi tarafından " +
                                 $"{dayName} günü {effectiveStart:hh\\:mm}-{effectiveEnd:hh\\:mm} " +
                                 $"saatlerinde kullanılıyor (override ile atanmış). Öğretmen: {teacherName}";
                    return (true, message);
                }
            }

            // ── Tek seferlik oturumlarda çakışma ──────────────────────────────────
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
                            ss.StartDateTime < endDateTime && ss.EndDateTime > startDateTime)
                .FirstOrDefaultAsync();

            if (conflictingSingleSession != null)
            {
                var teacherName = conflictingSingleSession.Course.Teacher != null
                    ? $"{conflictingSingleSession.Course.Teacher.FirstName} {conflictingSingleSession.Course.Teacher.LastName}"
                    : "Bilinmiyor";
                var localStart3 = _timeService.ToLocalTime(conflictingSingleSession.StartDateTime);
                var localEnd3 = _timeService.ToLocalTime(conflictingSingleSession.EndDateTime);
                var message = $"'{conflictingSingleSession.Classroom?.Name ?? "Sınıf"}' sınıfı " +
                             $"'{conflictingSingleSession.Course.CourseName}' dersi tarafından " +
                             $"{localStart3:dd.MM.yyyy HH:mm}-{localEnd3:HH:mm} " +
                             $"saatlerinde kullanılıyor. Öğretmen: {teacherName}";
                return (true, message);
            }

            // ── Aktif yoklama oturumlarında çakışma ───────────────────────────────
            var conflictingAttendance = await _context.AttendanceSessions
                .Include(ats => ats.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(ats => ats.Classroom)
                .Where(ats => ats.ClassroomId == classroomId &&
                             ats.IsActive &&
                             ats.StartTime.Date == startDateTime.Date &&
                             ats.StartTime < endDateTime && ats.EndTime > startDateTime)
                .FirstOrDefaultAsync();

            if (conflictingAttendance != null)
            {
                var teacherName = conflictingAttendance.Course.Teacher != null
                    ? $"{conflictingAttendance.Course.Teacher.FirstName} {conflictingAttendance.Course.Teacher.LastName}"
                    : "Bilinmiyor";
                var localStart4 = _timeService.ToLocalTime(conflictingAttendance.StartTime);
                var localEnd4 = _timeService.ToLocalTime(conflictingAttendance.EndTime);
                var message = $"'{conflictingAttendance.Classroom?.Name ?? "Sınıf"}' sınıfı " +
                             $"'{conflictingAttendance.Course.CourseName}' dersi için " +
                             $"{localStart4:dd.MM.yyyy HH:mm}-{localEnd4:HH:mm} " +
                             $"saatlerinde aktif yoklama oturumunda kullanılıyor. Öğretmen: {teacherName}";
                return (true, message);
            }

            return (false, string.Empty);
        }

        /// <summary>
        /// Yoklama oturumu başlatırken öğretmen ve sınıf çakışma kontrolü
        /// </summary>
        public async Task<(bool HasConflict, string Message)> CheckAttendanceSessionConflictAsync(
            int teacherId, int classroomId, DateTime startDateTime, DateTime endDateTime,
            int? excludeCourseId = null)
        {
            // Öğretmen kontrolü - kendi dersini hariç tut
            var teacherConflict = await CheckSingleSessionTeacherConflictAsync(
                teacherId, startDateTime, endDateTime, excludeCourseId);
            if (teacherConflict.HasConflict)
            {
                return teacherConflict;
            }

            // Sınıf kontrolü - kendi dersini hariç tut
            var classroomConflict = await CheckSingleSessionClassroomConflictAsync(
                classroomId, startDateTime, endDateTime, excludeCourseId);
            if (classroomConflict.HasConflict)
            {
                return classroomConflict;
            }

            return (false, string.Empty);
        }
    }
}