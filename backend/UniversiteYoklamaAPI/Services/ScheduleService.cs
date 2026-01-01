using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public interface IScheduleService
    {
        // Genişletilmiş oturum listesi
        Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate, DateTime endDate, List<Course> courses);

        Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate, DateTime endDate, int? courseId, 
            int userId, string? userRole, int? departmentId = null);

        // Çakışma kontrolleri
        Task<bool> CheckSessionConflictAsync(
            int courseId, DateTime date, TimeSpan startTime, TimeSpan endTime);

        Task<ConflictCheckResult> CheckSessionTemplateConflictAsync(
            int courseId, int teacherId, int classroomId,
            int dayOfWeek, TimeSpan startTime, TimeSpan endTime,
            int? excludeTemplateId = null);

        Task<ConflictCheckResult> CheckSingleSessionConflictAsync(
            int courseId, int teacherId, int classroomId,
            DateTime startDateTime, DateTime endDateTime,
            int? excludeSingleSessionId = null);

        // Kullanıcı dersleri
        Task<List<Course>> GetTeacherCoursesAsync(int teacherId, DateTime startDate, DateTime endDate);
        Task<List<Course>> GetStudentCoursesAsync(int studentId, DateTime startDate, DateTime endDate);

        // Haftalık program
        Task<WeeklyScheduleDto> GetStudentWeeklyScheduleAsync(int studentId);
        Task<WeeklyScheduleDto> GetTeacherWeeklyScheduleAsync(int teacherId);
        Task<WeeklyScheduleDto> GetDepartmentWeeklyScheduleAsync(int departmentId);
    }

    public class ScheduleService : IScheduleService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<ScheduleService> _logger;

        public ScheduleService(ApplicationDbContext context, ILogger<ScheduleService> logger)
        {
            _context = context;
            _logger = logger;
        }

        #region Genişletilmiş Oturum Listesi

        public Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate, DateTime endDate, List<Course> courses)
        {
            var expandedSessions = new List<ExpandedSessionDto>();

            foreach (var course in courses)
            {
                // SessionTemplate'lardan oturumlar oluştur
                if (course.SessionTemplates != null)
                {
                    foreach (var template in course.SessionTemplates.Where(st => st.IsActive))
                    {
                        var sessionsFromTemplate = GenerateSessionsFromTemplate(
                            template, course, startDate, endDate);
                        expandedSessions.AddRange(sessionsFromTemplate);
                    }
                }

                // SingleSession'ları ekle
                if (course.SingleSessions != null)
                {
                    var singleSessions = course.SingleSessions
                        .Where(ss => ss.IsActive &&
                                    ss.StartDateTime >= startDate &&
                                    ss.EndDateTime <= endDate.AddDays(1));

                    foreach (var single in singleSessions)
                    {
                        expandedSessions.Add(new ExpandedSessionDto
                        {
                            Id = $"single_{single.Id}",
                            CourseId = course.Id,
                            CourseName = course.CourseName,
                            CourseCode = course.CourseCode,
                            TeacherId = course.TeacherId,
                            TeacherName = course.Teacher != null 
                                ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" 
                                : "Bilinmiyor",
                            ClassroomId = single.ClassroomId,
                            ClassroomName = single.Classroom?.Name ?? "Belirtilmemiş",
                            BuildingName = single.Classroom?.BuildingName ?? "",
                            SessionType = single.SessionType,
                            Date = single.StartDateTime.Date,
                            StartTime = single.StartDateTime.TimeOfDay,
                            EndTime = single.EndDateTime.TimeOfDay,
                            StartDateTime = single.StartDateTime,
                            EndDateTime = single.EndDateTime,
                            IsOneTime = true,
                            SingleSessionId = single.Id,
                            Notes = single.Notes
                        });
                    }
                }
            }

            return Task.FromResult(expandedSessions.OrderBy(s => s.StartDateTime).ToList());
        }

        public async Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate, DateTime endDate, int? courseId,
            int userId, string? userRole, int? departmentId = null)
        {
            List<Course> courses;

            if (userRole == "Teacher")
            {
                courses = await GetTeacherCoursesAsync(userId, startDate, endDate);
            }
            else if (userRole == "Student")
            {
                courses = await GetStudentCoursesAsync(userId, startDate, endDate);
            }
            else if (userRole == "Admin")
            {
                // Admin sadece kendi bölümündeki dersleri görür
                var query = _context.Courses
                    .Include(c => c.Teacher)
                    .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                        .ThenInclude(st => st.Classroom)
                    .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                        .ThenInclude(ss => ss.Classroom)
                    .Where(c => c.IsActive);

                // Bölüm filtresi
                if (departmentId.HasValue)
                {
                    query = query.Where(c => c.DepartmentId == departmentId.Value);
                }

                // Ders filtresi
                if (courseId.HasValue)
                {
                    query = query.Where(c => c.Id == courseId.Value);
                }

                courses = await query.ToListAsync();
            }
            else
            {
                courses = new List<Course>();
            }

            // Ders filtresi (diğer roller için)
            if (courseId.HasValue && userRole != "Admin")
            {
                courses = courses.Where(c => c.Id == courseId.Value).ToList();
            }

            return await GetExpandedScheduleAsync(startDate, endDate, courses);
        }

        private List<ExpandedSessionDto> GenerateSessionsFromTemplate(
            SessionTemplate template, Course course, DateTime startDate, DateTime endDate)
        {
            var sessions = new List<ExpandedSessionDto>();

            // Başlangıç tarihinden itibaren ilk uygun günü bul
            var current = startDate;
            while ((int)current.DayOfWeek != template.DayOfWeek && current <= endDate)
            {
                current = current.AddDays(1);
            }

            // Her hafta için oturum oluştur
            while (current <= endDate)
            {
                sessions.Add(new ExpandedSessionDto
                {
                    Id = $"template_{template.Id}_{current:yyyyMMdd}",
                    CourseId = course.Id,
                    CourseName = course.CourseName,
                    CourseCode = course.CourseCode,
                    TeacherId = course.TeacherId,
                    TeacherName = course.Teacher != null 
                        ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" 
                        : "Bilinmiyor",
                    ClassroomId = template.ClassroomId,
                    ClassroomName = template.Classroom?.Name ?? "Belirtilmemiş",
                    BuildingName = template.Classroom?.BuildingName ?? "",
                    SessionType = template.SessionType,
                    Date = current.Date,
                    StartTime = template.StartTime,
                    EndTime = template.EndTime,
                    StartDateTime = current.Date.Add(template.StartTime),
                    EndDateTime = current.Date.Add(template.EndTime),
                    IsOneTime = false,
                    TemplateId = template.Id,
                    Notes = null
                });

                current = current.AddDays(7);
            }

            return sessions;
        }

        #endregion

        #region Çakışma Kontrolleri

        public async Task<bool> CheckSessionConflictAsync(
            int courseId, DateTime date, TimeSpan startTime, TimeSpan endTime)
        {
            var startDateTime = date.Add(startTime);
            var endDateTime = date.Add(endTime);

            var course = await _context.Courses.FindAsync(courseId);
            if (course == null)
                return false;

            // Öğretmen çakışması - SingleSession
            var teacherConflict = await _context.SingleSessions
                .Include(ss => ss.Course)
                .AnyAsync(ss => ss.IsActive &&
                               ss.Course.TeacherId == course.TeacherId &&
                               ss.CourseId != courseId &&
                               ss.StartDateTime < endDateTime && 
                               ss.EndDateTime > startDateTime);

            if (teacherConflict)
                return true;

            // Öğretmen çakışması - SessionTemplate (aynı gün)
            var dayOfWeek = (int)date.DayOfWeek;
            var templateTeacherConflict = await _context.SessionTemplates
                .Include(st => st.Course)
                .AnyAsync(st => st.IsActive &&
                               st.Course.TeacherId == course.TeacherId &&
                               st.CourseId != courseId &&
                               st.DayOfWeek == dayOfWeek &&
                               st.StartTime < endTime && 
                               st.EndTime > startTime);

            return templateTeacherConflict;
        }

        public async Task<ConflictCheckResult> CheckSessionTemplateConflictAsync(
            int courseId, int teacherId, int classroomId,
            int dayOfWeek, TimeSpan startTime, TimeSpan endTime,
            int? excludeTemplateId = null)
        {
            var result = new ConflictCheckResult();

            // Öğretmen çakışması
            var teacherConflict = await _context.SessionTemplates
                .Include(st => st.Course)
                .Include(st => st.Classroom)
                .Where(st => st.IsActive &&
                            st.Course.TeacherId == teacherId &&
                            st.CourseId != courseId &&
                            st.DayOfWeek == dayOfWeek &&
                            (!excludeTemplateId.HasValue || st.Id != excludeTemplateId.Value) &&
                            st.StartTime < endTime && st.EndTime > startTime)
                .FirstOrDefaultAsync();

            if (teacherConflict != null)
            {
                result.HasConflict = true;
                result.ConflictMessages.Add(
                    $"Öğretmen çakışması: {teacherConflict.Course.CourseName} dersi ile " +
                    $"({teacherConflict.StartTime:hh\\:mm}-{teacherConflict.EndTime:hh\\:mm})");
                result.ConflictDetails.Add(new ConflictDetailDto
                {
                    ConflictType = "Teacher",
                    ConflictingCourseId = teacherConflict.CourseId,
                    ConflictingCourseName = teacherConflict.Course.CourseName,
                    ConflictingTime = $"{teacherConflict.StartTime:hh\\:mm}-{teacherConflict.EndTime:hh\\:mm}",
                    Message = result.ConflictMessages.Last()
                });
            }

            // Sınıf çakışması
            var classroomConflict = await _context.SessionTemplates
                .Include(st => st.Course)
                .Include(st => st.Classroom)
                .Where(st => st.IsActive &&
                            st.ClassroomId == classroomId &&
                            st.CourseId != courseId &&
                            st.DayOfWeek == dayOfWeek &&
                            (!excludeTemplateId.HasValue || st.Id != excludeTemplateId.Value) &&
                            st.StartTime < endTime && st.EndTime > startTime)
                .FirstOrDefaultAsync();

            if (classroomConflict != null)
            {
                result.HasConflict = true;
                result.ConflictMessages.Add(
                    $"Sınıf çakışması: {classroomConflict.Classroom?.Name} sınıfı " +
                    $"{classroomConflict.Course.CourseName} dersi tarafından kullanılıyor " +
                    $"({classroomConflict.StartTime:hh\\:mm}-{classroomConflict.EndTime:hh\\:mm})");
                result.ConflictDetails.Add(new ConflictDetailDto
                {
                    ConflictType = "Classroom",
                    ConflictingCourseId = classroomConflict.CourseId,
                    ConflictingCourseName = classroomConflict.Course.CourseName,
                    ConflictingTime = $"{classroomConflict.StartTime:hh\\:mm}-{classroomConflict.EndTime:hh\\:mm}",
                    Message = result.ConflictMessages.Last()
                });
            }

            return result;
        }

        public async Task<ConflictCheckResult> CheckSingleSessionConflictAsync(
            int courseId, int teacherId, int classroomId,
            DateTime startDateTime, DateTime endDateTime,
            int? excludeSingleSessionId = null)
        {
            var result = new ConflictCheckResult();
            var dayOfWeek = (int)startDateTime.DayOfWeek;
            var startTime = startDateTime.TimeOfDay;
            var endTime = endDateTime.TimeOfDay;

            // SessionTemplate'lerde çakışma kontrolü
            var templateResult = await CheckSessionTemplateConflictAsync(
                courseId, teacherId, classroomId, dayOfWeek, startTime, endTime);

            if (templateResult.HasConflict)
            {
                result.HasConflict = true;
                result.ConflictMessages.AddRange(templateResult.ConflictMessages);
                result.ConflictDetails.AddRange(templateResult.ConflictDetails);
            }

            // SingleSession'larda öğretmen çakışması
            var teacherConflict = await _context.SingleSessions
                .Include(ss => ss.Course)
                .Include(ss => ss.Classroom)
                .Where(ss => ss.IsActive &&
                            ss.Course.TeacherId == teacherId &&
                            ss.CourseId != courseId &&
                            (!excludeSingleSessionId.HasValue || ss.Id != excludeSingleSessionId.Value) &&
                            ss.StartDateTime < endDateTime && ss.EndDateTime > startDateTime)
                .FirstOrDefaultAsync();

            if (teacherConflict != null)
            {
                result.HasConflict = true;
                result.ConflictMessages.Add(
                    $"Öğretmen çakışması: {teacherConflict.Course.CourseName} dersi ile " +
                    $"({teacherConflict.StartDateTime:dd.MM.yyyy HH:mm}-{teacherConflict.EndDateTime:HH:mm})");
            }

            // SingleSession'larda sınıf çakışması
            var classroomConflict = await _context.SingleSessions
                .Include(ss => ss.Course)
                .Include(ss => ss.Classroom)
                .Where(ss => ss.IsActive &&
                            ss.ClassroomId == classroomId &&
                            ss.CourseId != courseId &&
                            (!excludeSingleSessionId.HasValue || ss.Id != excludeSingleSessionId.Value) &&
                            ss.StartDateTime < endDateTime && ss.EndDateTime > startDateTime)
                .FirstOrDefaultAsync();

            if (classroomConflict != null)
            {
                result.HasConflict = true;
                result.ConflictMessages.Add(
                    $"Sınıf çakışması: {classroomConflict.Classroom?.Name} sınıfı " +
                    $"{classroomConflict.Course.CourseName} dersi tarafından kullanılıyor " +
                    $"({classroomConflict.StartDateTime:dd.MM.yyyy HH:mm}-{classroomConflict.EndDateTime:HH:mm})");
            }

            return result;
        }

        #endregion

        #region Kullanıcı Dersleri

        public async Task<List<Course>> GetTeacherCoursesAsync(int teacherId, DateTime startDate, DateTime endDate)
        {
            return await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive &&
                                                          ss.StartDateTime >= startDate &&
                                                          ss.EndDateTime <= endDate.AddDays(1)))
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();
        }

        public async Task<List<Course>> GetStudentCoursesAsync(int studentId, DateTime startDate, DateTime endDate)
        {
            return await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive &&
                                                          ss.StartDateTime >= startDate &&
                                                          ss.EndDateTime <= endDate.AddDays(1)))
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.IsActive &&
                           c.StudentCourses.Any(sc => sc.StudentId == studentId && sc.IsActive))
                .ToListAsync();
        }

        #endregion

        #region Haftalık Program

        public async Task<WeeklyScheduleDto> GetStudentWeeklyScheduleAsync(int studentId)
        {
            // Öğrenci bilgilerini al
            var student = await _context.Users
                .Include(u => u.Department)
                .FirstOrDefaultAsync(u => u.Id == studentId);

            if (student == null)
            {
                return new WeeklyScheduleDto { UserId = studentId };
            }

            // Öğrencinin kayıtlı olduğu derslerin oturum şablonlarını al
            var sessionTemplates = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Classroom)
                .Where(st => st.IsActive &&
                            st.Course.IsActive &&
                            st.Course.StudentCourses.Any(sc => sc.StudentId == studentId && sc.IsActive))
                .OrderBy(st => st.DayOfWeek)
                .ThenBy(st => st.StartTime)
                .ToListAsync();

            return BuildWeeklySchedule(studentId, student.FirstName + " " + student.LastName, 
                "Student", student.DepartmentId, student.Department?.Name, sessionTemplates);
        }

        public async Task<WeeklyScheduleDto> GetTeacherWeeklyScheduleAsync(int teacherId)
        {
            // Öğretmen bilgilerini al
            var teacher = await _context.Users
                .Include(u => u.Department)
                .FirstOrDefaultAsync(u => u.Id == teacherId);

            if (teacher == null)
            {
                return new WeeklyScheduleDto { UserId = teacherId };
            }

            // Öğretmenin derslerinin oturum şablonlarını al
            var sessionTemplates = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Classroom)
                .Where(st => st.IsActive &&
                            st.Course.IsActive &&
                            st.Course.TeacherId == teacherId)
                .OrderBy(st => st.DayOfWeek)
                .ThenBy(st => st.StartTime)
                .ToListAsync();

            return BuildWeeklySchedule(teacherId, teacher.FirstName + " " + teacher.LastName,
                "Teacher", teacher.DepartmentId, teacher.Department?.Name, sessionTemplates);
        }

        public async Task<WeeklyScheduleDto> GetDepartmentWeeklyScheduleAsync(int departmentId)
        {
            // Bölüm bilgilerini al
            var department = await _context.Departments.FindAsync(departmentId);

            if (department == null)
            {
                return new WeeklyScheduleDto { UserId = departmentId };
            }

            // Bölümdeki tüm derslerin oturum şablonlarını al
            var sessionTemplates = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Classroom)
                .Where(st => st.IsActive &&
                            st.Course.IsActive &&
                            st.Course.DepartmentId == departmentId)
                .OrderBy(st => st.DayOfWeek)
                .ThenBy(st => st.StartTime)
                .ToListAsync();

            return BuildWeeklySchedule(departmentId, department.Name,
                "Admin", departmentId, department.Name, sessionTemplates);
        }

        private WeeklyScheduleDto BuildWeeklySchedule(
            int userId, string userName, string userRole,
            int? departmentId, string? departmentName,
            List<SessionTemplate> sessionTemplates)
        {
            var schedule = new WeeklyScheduleDto
            {
                UserId = userId,
                UserName = userName,
                UserRole = userRole,
                DepartmentId = departmentId,
                DepartmentName = departmentName,
                Days = new List<ScheduleDayDto>()
            };

            // Günleri oluştur (Pazartesi'den Pazar'a)
            var dayNames = new[] {"Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi","Pazar" };

            // Hafta günlerini sırala: 1-6, 0 (Pazartesi'den Pazar'a)
            var orderedDays = new[] { 1, 2, 3, 4, 5, 6, 0 };

            foreach (var dayOfWeek in orderedDays)
            {
                var dayTemplates = sessionTemplates
                    .Where(st => st.DayOfWeek == dayOfWeek)
                    .ToList();

                var dayDto = new ScheduleDayDto
                {
                    DayOfWeek = dayOfWeek,
                    DayName = dayNames[dayOfWeek],
                    Sessions = dayTemplates.Select(st => new ScheduleSessionDto
                    {
                        SessionTemplateId = st.Id,
                        CourseId = st.CourseId,
                        CourseName = st.Course?.CourseName ?? "Bilinmiyor",
                        CourseCode = st.Course?.CourseCode ?? "",
                        StartTime = st.StartTime.ToString(@"HH\:mm"),
                        EndTime = st.EndTime.ToString(@"HH\:mm"),
                        ClassroomId = st.ClassroomId,
                        ClassroomName = st.Classroom?.Name ?? "Belirtilmemiş",
                        BuildingName = st.Classroom?.BuildingName ?? "",
                        SessionType = st.SessionType,
                        TeacherId = st.Course?.TeacherId,
                        TeacherName = st.Course?.Teacher != null 
                            ? $"{st.Course.Teacher.FirstName} {st.Course.Teacher.LastName}" 
                            : null
                    }).ToList()
                };

                schedule.Days.Add(dayDto);
            }

            return schedule;
        }

        #endregion
    }
}