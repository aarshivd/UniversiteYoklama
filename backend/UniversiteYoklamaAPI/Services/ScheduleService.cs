using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public interface IScheduleService
    {
        Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate, DateTime endDate, List<Course> courses);

        Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate, DateTime endDate, int? courseId,
            int userId, string? userRole, int? departmentId = null);

        Task<bool> CheckSessionConflictAsync(
            int courseId, DateTime date, TimeSpan startTime, TimeSpan endTime, int targetSemesterId);

        Task<ConflictCheckResult> CheckSessionTemplateConflictAsync(
            int courseId, int teacherId, int classroomId,
            int dayOfWeek, TimeSpan startTime, TimeSpan endTime,
            int targetSemesterId, int? excludeTemplateId = null);

        Task<ConflictCheckResult> CheckSingleSessionConflictAsync(
            int courseId, int teacherId, int classroomId,
            DateTime startDateTime, DateTime endDateTime,
            int targetSemesterId, int? excludeSingleSessionId = null, int? excludeTemplateId = null);

        Task<List<Course>> GetTeacherCoursesAsync(int teacherId, DateTime startDate, DateTime endDate);
        Task<List<Course>> GetStudentCoursesAsync(int studentId, DateTime startDate, DateTime endDate);

        Task<WeeklyScheduleDto> GetStudentWeeklyScheduleAsync(int studentId);
        Task<WeeklyScheduleDto> GetTeacherWeeklyScheduleAsync(int teacherId);
        Task<WeeklyScheduleDto> GetDepartmentWeeklyScheduleAsync(int departmentId);
    }

    public class ScheduleService : IScheduleService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<ScheduleService> _logger;
        private readonly ISystemTimeService _timeService;

        public ScheduleService(ApplicationDbContext context, ILogger<ScheduleService> logger, ISystemTimeService timeService)
        {
            _context = context;
            _logger = logger;
            _timeService = timeService;
        }

        #region Genişletilmiş Oturum Listesi

        public async Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate, DateTime endDate, List<Course> courses)
        {
            var expandedSessions = new List<ExpandedSessionDto>();

            var courseIds = courses.Select(c => c.Id).ToList();
            var exams = courseIds.Count == 0
                ? new List<ExamSession>()
                : await _context.ExamSessions
                    .Include(e => e.Classroom)
                    .Include(e => e.Course)
                    .Where(e => e.IsActive
                                && courseIds.Contains(e.CourseId)
                                && e.StartDateTime >= startDate
                                && e.StartDateTime <= endDate.AddDays(1))
                    .ToListAsync();

            foreach (var course in courses)
            {
                if (course.SessionTemplates != null)
                {
                    foreach (var template in course.SessionTemplates.Where(st => st.IsActive))
                    {
                        var sessionsFromTemplate = await GenerateSessionsFromTemplateAsync(
                            template, course, startDate, endDate);
                        expandedSessions.AddRange(sessionsFromTemplate);
                    }
                }

                var courseExams = exams.Where(e => e.CourseId == course.Id);
                foreach (var exam in courseExams)
                {
                    var examStartLocal = _timeService.ToLocalTime(exam.StartDateTime);
                    var examEndLocal = _timeService.ToLocalTime(exam.EndDateTime);
                    expandedSessions.Add(new ExpandedSessionDto
                    {
                        Id = $"exam_{exam.Id}",
                        CourseId = course.Id,
                        CourseName = course.CourseName,
                        CourseCode = course.CourseCode,
                        TeacherId = exam.TeacherId ?? course.TeacherId,
                        TeacherName = course.Teacher != null
                            ? $"{course.Teacher.FirstName} {course.Teacher.LastName}"
                            : "Bilinmiyor",
                        ClassroomId = exam.ClassroomId,
                        ClassroomName = exam.Classroom?.Name ?? "Belirtilmemiş",
                        BuildingName = exam.Classroom?.BuildingName ?? "",
                        SessionType = "Exam",
                        Date = examStartLocal.Date,
                        StartTime = examStartLocal.TimeOfDay,
                        EndTime = examEndLocal.TimeOfDay,
                        StartDateTime = examStartLocal,
                        EndDateTime = examEndLocal,
                        IsOneTime = true,
                        ExamSessionId = exam.Id,
                        ExamType = exam.ExamType,
                        ExamTypeName = exam.ExamType switch
                        {
                            "Midterm" => "Vize",
                            "Final" => "Final",
                            "Makeup" => "Bütünleme",
                            _ => exam.ExamType,
                        },
                        Notes = exam.Notes,
                        IsPast = examEndLocal < _timeService.GetNow(),
                        IsCurrentlyActive = examStartLocal <= _timeService.GetNow() && examEndLocal >= _timeService.GetNow(),
                        IsUpcoming = examStartLocal > _timeService.GetNow(),
                    });
                }

                if (course.SingleSessions != null)
                {
                    var turkeyOffset = _timeService.GetUtcOffset();
                    var startDateUtc = startDate.Add(-turkeyOffset);
                    var endDateUtc = endDate.AddDays(1).Add(-turkeyOffset);

                    var singleSessions = course.SingleSessions
                        .Where(ss => ss.IsActive &&
                                    ss.StartDateTime >= startDateUtc &&
                                    ss.EndDateTime <= endDateUtc);

                    foreach (var single in singleSessions)
                    {
                        var singleStartLocal = _timeService.ToLocalTime(single.StartDateTime);
                        var singleEndLocal = _timeService.ToLocalTime(single.EndDateTime);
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
                            Date = singleStartLocal.Date,
                            StartTime = singleStartLocal.TimeOfDay,
                            EndTime = singleEndLocal.TimeOfDay,
                            StartDateTime = singleStartLocal,
                            EndDateTime = singleEndLocal,
                            IsOneTime = true,
                            SingleSessionId = single.Id,
                            Notes = single.Notes,
                            IsPast = singleEndLocal < _timeService.GetNow(),
                            IsCurrentlyActive = singleStartLocal <= _timeService.GetNow() && singleEndLocal >= _timeService.GetNow(),
                            IsUpcoming = singleStartLocal > _timeService.GetNow()
                        });
                    }
                }
            }

            return expandedSessions.OrderBy(s => s.StartDateTime).ToList();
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
                var query = _context.Courses
                    .Include(c => c.Teacher)
                    .Include(c => c.Semester)
                    .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                        .ThenInclude(st => st.Classroom)
                    .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                        .ThenInclude(ss => ss.Classroom)
                    .Where(c => c.IsActive);

                if (departmentId.HasValue)
                {
                    query = query.Where(c => c.DepartmentId == departmentId.Value);
                }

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

            if (courseId.HasValue && userRole != "Admin")
            {
                courses = courses.Where(c => c.Id == courseId.Value).ToList();
            }

            return await GetExpandedScheduleAsync(startDate, endDate, courses);
        }

        private async Task<List<ExpandedSessionDto>> GenerateSessionsFromTemplateAsync(
            SessionTemplate template, Course course, DateTime startDate, DateTime endDate)
        {
            var sessions = new List<ExpandedSessionDto>();

            var current = startDate;
            while ((int)current.DayOfWeek != template.DayOfWeek && current <= endDate)
            {
                current = current.AddDays(1);
            }

            var overrides = await _context.SessionTemplateOverrides
                .Include(so => so.OverrideClassroom)
                .Include(so => so.OverrideTeacher)
                .Where(so => so.SessionTemplateId == template.Id &&
                            so.IsActive &&
                            so.OverrideDate >= startDate.Date &&
                            so.OverrideDate <= endDate.Date)
                .ToDictionaryAsync(so => so.OverrideDate.Date);

            while (current <= endDate)
            {
                if (course.Semester != null && course.Semester.IsDateInExamPeriod(current.Date))
                {
                    current = current.AddDays(7);
                    continue;
                }

                var hasOverride = overrides.TryGetValue(current.Date, out var overrideData);

                var startTime = hasOverride && overrideData!.OverrideStartTime.HasValue
                    ? overrideData.OverrideStartTime.Value
                    : template.StartTime;
                var endTime = hasOverride && overrideData!.OverrideEndTime.HasValue
                    ? overrideData.OverrideEndTime.Value
                    : template.EndTime;
                var classroomId = hasOverride && overrideData!.OverrideClassroomId.HasValue
                    ? overrideData.OverrideClassroomId.Value
                    : template.ClassroomId;
                var classroom = hasOverride && overrideData!.OverrideClassroom != null
                    ? overrideData.OverrideClassroom
                    : template.Classroom;
                var notes = hasOverride ? overrideData!.Notes : null;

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
                    ClassroomId = classroomId,
                    ClassroomName = classroom?.Name ?? "Belirtilmemiş",
                    BuildingName = classroom?.BuildingName ?? "",
                    SessionType = template.SessionType,
                    Date = current.Date,
                    StartTime = startTime,
                    EndTime = endTime,
                    StartDateTime = current.Date.Add(startTime),
                    EndDateTime = current.Date.Add(endTime),
                    IsOneTime = false,
                    TemplateId = template.Id,
                    HasOverride = hasOverride,
                    OverrideId = hasOverride ? overrideData!.Id : null,
                    OverrideClassroomId = hasOverride ? overrideData!.OverrideClassroomId : null,
                    OverrideClassroomName = hasOverride && overrideData!.OverrideClassroom != null
                        ? overrideData.OverrideClassroom.Name : null,
                    OverrideBuildingName = hasOverride && overrideData!.OverrideClassroom != null
                        ? overrideData.OverrideClassroom.BuildingName : null,
                    OverrideStartTimeValue = hasOverride ? overrideData!.OverrideStartTime : null,
                    OverrideEndTimeValue = hasOverride ? overrideData!.OverrideEndTime : null,
                    OriginalClassroomId = template.ClassroomId,
                    OriginalClassroomName = template.Classroom?.Name,
                    Notes = notes,
                    IsCancelled = hasOverride && overrideData!.IsCancelled,
                    OverrideTeacherId = hasOverride ? overrideData!.OverrideTeacherId : null,
                    OverrideTeacherName = hasOverride && overrideData!.OverrideTeacher != null
                        ? $"{overrideData.OverrideTeacher.FirstName} {overrideData.OverrideTeacher.LastName}"
                        : null,
                    OverrideNotes = hasOverride ? overrideData!.Notes : null,
                    IsPast = current.Date.Add(endTime) < _timeService.GetNow(),
                    IsCurrentlyActive = current.Date.Add(startTime) <= _timeService.GetNow() && current.Date.Add(endTime) >= _timeService.GetNow(),
                    IsUpcoming = current.Date.Add(startTime) > _timeService.GetNow()
                });

                current = current.AddDays(7);
            }

            return sessions;
        }

        #endregion

        #region Çakışma Kontrolleri

        public async Task<bool> CheckSessionConflictAsync(
            int courseId, DateTime date, TimeSpan startTime, TimeSpan endTime, int targetSemesterId)
        {
            var startDateTime = date.Add(startTime);
            var endDateTime = date.Add(endTime);

            var course = await _context.Courses.FindAsync(courseId);
            if (course == null)
                return false;

            var teacherConflict = await _context.SingleSessions
                .Include(ss => ss.Course)
                .AnyAsync(ss => ss.IsActive &&
                               ss.Course.IsActive &&
                               ss.Course.SemesterId == targetSemesterId &&
                               ss.Course.TeacherId == course.TeacherId &&
                               ss.CourseId != courseId &&
                               ss.StartDateTime < endDateTime &&
                               ss.EndDateTime > startDateTime);

            if (teacherConflict)
                return true;

            var dayOfWeek = (int)date.DayOfWeek;
            var templateTeacherConflict = await _context.SessionTemplates
                .Include(st => st.Course)
                .AnyAsync(st => st.IsActive &&
                               st.Course.IsActive &&
                               st.Course.SemesterId == targetSemesterId &&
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
            int targetSemesterId, int? excludeTemplateId = null)
        {
            var result = new ConflictCheckResult();

            var teacherConflict = await _context.SessionTemplates
                .Include(st => st.Course)
                .Include(st => st.Classroom)
                .Where(st => st.IsActive &&
                            st.Course.IsActive &&
                            st.Course.SemesterId == targetSemesterId &&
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

            var classroomConflict = await _context.SessionTemplates
                .Include(st => st.Course)
                .Include(st => st.Classroom)
                .Where(st => st.IsActive &&
                            st.Course.IsActive &&
                            st.Course.SemesterId == targetSemesterId &&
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
            int targetSemesterId, int? excludeSingleSessionId = null, int? excludeTemplateId = null)
        {
            var result = new ConflictCheckResult();
            var dayOfWeek = (int)startDateTime.DayOfWeek;
            var startTime = startDateTime.TimeOfDay;
            var endTime = endDateTime.TimeOfDay;

            var templateResult = await CheckSessionTemplateConflictAsync(
                courseId, teacherId, classroomId, dayOfWeek, startTime, endTime,
                targetSemesterId, excludeTemplateId);

            if (templateResult.HasConflict)
            {
                result.HasConflict = true;
                result.ConflictMessages.AddRange(templateResult.ConflictMessages);
                result.ConflictDetails.AddRange(templateResult.ConflictDetails);
            }

            var teacherConflict = await _context.SingleSessions
                .Include(ss => ss.Course)
                .Include(ss => ss.Classroom)
                .Where(ss => ss.IsActive &&
                            ss.Course.IsActive &&
                            ss.Course.SemesterId == targetSemesterId &&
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

            var classroomConflict = await _context.SingleSessions
                .Include(ss => ss.Course)
                .Include(ss => ss.Classroom)
                .Where(ss => ss.IsActive &&
                            ss.Course.IsActive &&
                            ss.Course.SemesterId == targetSemesterId &&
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
                .Include(c => c.Semester)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive &&
                                                          ss.StartDateTime >= startDate &&
                                                          ss.EndDateTime <= endDate.AddDays(1)))
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.TeacherId == teacherId && c.IsActive && c.Semester != null && c.Semester.IsCurrent)
                .ToListAsync();
        }

        public async Task<List<Course>> GetStudentCoursesAsync(int studentId, DateTime startDate, DateTime endDate)
        {
            return await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.Semester)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive &&
                                                          ss.StartDateTime >= startDate &&
                                                          ss.EndDateTime <= endDate.AddDays(1)))
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.IsActive && 
                           c.Semester != null && c.Semester.IsCurrent &&
                           c.StudentCourses.Any(sc => sc.StudentId == studentId && sc.IsActive))
                .ToListAsync();
        }

        #endregion

        #region Haftalık Program

        public async Task<WeeklyScheduleDto> GetStudentWeeklyScheduleAsync(int studentId)
        {
            var student = await _context.Users
                .Include(u => u.Department)
                .FirstOrDefaultAsync(u => u.Id == studentId);

            if (student == null)
            {
                return new WeeklyScheduleDto { UserId = studentId };
            }

            var sessionTemplates = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Course)
                    .ThenInclude(c => c.Semester)
                .Include(st => st.Classroom)
                .Where(st => st.IsActive &&
                            st.Course.IsActive &&
                            st.Course.Semester!.IsCurrent &&
                            st.Course.StudentCourses.Any(sc => sc.StudentId == studentId && sc.IsActive))
                .OrderBy(st => st.DayOfWeek)
                .ThenBy(st => st.StartTime)
                .ToListAsync();

            var (weekStart, weekEnd) = GetCurrentWeekRange();
            var weekExams = await _context.ExamSessions
                .Include(e => e.Classroom)
                .Include(e => e.Course)
                    .ThenInclude(c => c!.Teacher)
                .Where(e => e.IsActive
                            && e.Course!.IsActive
                            && e.Course!.Semester!.IsCurrent
                            && e.Course!.StudentCourses.Any(sc => sc.StudentId == studentId && sc.IsActive)
                            && e.StartDateTime >= weekStart
                            && e.StartDateTime < weekEnd.AddDays(1))
                .ToListAsync();

            return BuildWeeklySchedule(studentId, student.FirstName + " " + student.LastName,
                "Student", student.DepartmentId, student.Department?.Name, sessionTemplates, weekExams);
        }

        public async Task<WeeklyScheduleDto> GetTeacherWeeklyScheduleAsync(int teacherId)
        {
            var teacher = await _context.Users
                .Include(u => u.Department)
                .FirstOrDefaultAsync(u => u.Id == teacherId);

            if (teacher == null)
            {
                return new WeeklyScheduleDto { UserId = teacherId };
            }

            var sessionTemplates = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Course)
                    .ThenInclude(c => c.Semester)
                .Include(st => st.Classroom)
                .Where(st => st.IsActive &&
                            st.Course.IsActive &&
                            st.Course.Semester!.IsCurrent &&
                            st.Course.TeacherId == teacherId)
                .OrderBy(st => st.DayOfWeek)
                .ThenBy(st => st.StartTime)
                .ToListAsync();

            var (weekStart, weekEnd) = GetCurrentWeekRange();
            var weekExams = await _context.ExamSessions
                .Include(e => e.Classroom)
                .Include(e => e.Course)
                    .ThenInclude(c => c!.Teacher)
                .Where(e => e.IsActive
                            && e.Course!.IsActive
                            && e.Course!.Semester!.IsCurrent
                            && (e.TeacherId == teacherId || e.Course!.TeacherId == teacherId)
                            && e.StartDateTime >= weekStart
                            && e.StartDateTime < weekEnd.AddDays(1))
                .ToListAsync();

            return BuildWeeklySchedule(teacherId, teacher.FirstName + " " + teacher.LastName,
                "Teacher", teacher.DepartmentId, teacher.Department?.Name, sessionTemplates, weekExams);
        }

        private (DateTime start, DateTime end) GetCurrentWeekRange()
        {
            var today = _timeService.GetNow().Date;
            var dayOfWeek = (int)today.DayOfWeek;
            var daysFromMonday = dayOfWeek == 0 ? 6 : dayOfWeek - 1;
            var monday = today.AddDays(-daysFromMonday);
            var sunday = monday.AddDays(6);
            return (monday, sunday);
        }

        public async Task<WeeklyScheduleDto> GetDepartmentWeeklyScheduleAsync(int departmentId)
        {
            var department = await _context.Departments.FindAsync(departmentId);

            if (department == null)
            {
                return new WeeklyScheduleDto { UserId = departmentId };
            }

            var sessionTemplates = await _context.SessionTemplates
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Course)
                    .ThenInclude(c => c.Semester)
                .Include(st => st.Classroom)
                .Where(st => st.IsActive &&
                            st.Course.IsActive &&
                            st.Course.DepartmentId == departmentId)
                .OrderBy(st => st.DayOfWeek)
                .ThenBy(st => st.StartTime)
                .ToListAsync();

            var (weekStart, weekEnd) = GetCurrentWeekRange();
            var weekExams = await _context.ExamSessions
                .Include(e => e.Classroom)
                .Include(e => e.Course)
                    .ThenInclude(c => c!.Teacher)
                .Where(e => e.IsActive
                            && e.Course!.IsActive
                            && e.Course!.DepartmentId == departmentId
                            && e.StartDateTime >= weekStart
                            && e.StartDateTime < weekEnd.AddDays(1))
                .ToListAsync();

            return BuildWeeklySchedule(departmentId, department.Name,
                "Admin", departmentId, department.Name, sessionTemplates, weekExams);
        }

        private WeeklyScheduleDto BuildWeeklySchedule(
            int userId, string userName, string userRole,
            int? departmentId, string? departmentName,
            List<SessionTemplate> sessionTemplates,
            List<ExamSession>? weekExams = null)
        {
            weekExams ??= new List<ExamSession>();
            var schedule = new WeeklyScheduleDto
            {
                UserId = userId,
                UserName = userName,
                UserRole = userRole,
                DepartmentId = departmentId,
                DepartmentName = departmentName,
                Days = new List<ScheduleDayDto>()
            };

            var dayNames = new[] {"Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi" };

            var orderedDays = new[] { 1, 2, 3, 4, 5, 6, 0 };
            var weekStart = GetCurrentWeekRange().start;

            foreach (var dayOfWeek in orderedDays)
            {
                var dayTemplates = sessionTemplates
                    .Where(st => st.DayOfWeek == dayOfWeek && (st.Course?.Semester == null || !st.Course.Semester.IsDateInExamPeriod(weekStart.AddDays((dayOfWeek == 0 ? 7 : dayOfWeek) - 1))))
                    .ToList();

                var sessions = dayTemplates.Select(st => new ScheduleSessionDto
                {
                    SessionTemplateId = st.Id,
                    CourseId = st.CourseId,
                    CourseName = st.Course?.CourseName ?? "Bilinmiyor",
                    CourseCode = st.Course?.CourseCode ?? "",
                    StartTime = st.StartTime.ToString(@"hh\:mm"),
                    EndTime = st.EndTime.ToString(@"hh\:mm"),
                    ClassroomId = st.ClassroomId,
                    ClassroomName = st.Classroom?.Name ?? "Belirtilmemiş",
                    BuildingName = st.Classroom?.BuildingName ?? "",
                    SessionType = st.SessionType,
                    TeacherId = st.Course?.TeacherId,
                    TeacherName = st.Course?.Teacher != null
                        ? $"{st.Course.Teacher.FirstName} {st.Course.Teacher.LastName}"
                        : null
                }).ToList();

                var dayExams = weekExams
                    .Where(e => (int)_timeService.ToLocalTime(e.StartDateTime).DayOfWeek == dayOfWeek)
                    .ToList();
                foreach (var exam in dayExams)
                {
                    var startLocal = _timeService.ToLocalTime(exam.StartDateTime);
                    var endLocal = _timeService.ToLocalTime(exam.EndDateTime);
                    sessions.Add(new ScheduleSessionDto
                    {
                        SessionTemplateId = 0,
                        CourseId = exam.CourseId,
                        CourseName = exam.Course?.CourseName ?? "",
                        CourseCode = exam.Course?.CourseCode ?? "",
                        StartTime = startLocal.ToString("HH:mm"),
                        EndTime = endLocal.ToString("HH:mm"),
                        ClassroomId = exam.ClassroomId,
                        ClassroomName = exam.Classroom?.Name ?? "Belirtilmemiş",
                        BuildingName = exam.Classroom?.BuildingName ?? "",
                        SessionType = "Exam",
                        TeacherId = exam.TeacherId ?? exam.Course?.TeacherId,
                        TeacherName = exam.Course?.Teacher != null
                            ? $"{exam.Course.Teacher.FirstName} {exam.Course.Teacher.LastName}"
                            : null,
                        ExamSessionId = exam.Id,
                        ExamType = exam.ExamType,
                        ExamTypeName = exam.ExamType switch
                        {
                            "Midterm" => "Vize",
                            "Final" => "Final",
                            "Makeup" => "Bütünleme",
                            _ => exam.ExamType,
                        },
                        ExamDate = startLocal.ToString("yyyy-MM-dd"),
                    });
                }

                var dayDto = new ScheduleDayDto
                {
                    DayOfWeek = dayOfWeek,
                    DayName = dayNames[dayOfWeek],
                    Sessions = sessions.OrderBy(s => s.StartTime).ToList()
                };

                schedule.Days.Add(dayDto);
            }

            return schedule;
        }

        #endregion
    }
}
