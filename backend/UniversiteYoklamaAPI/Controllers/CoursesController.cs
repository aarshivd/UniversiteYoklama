using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;
using OfficeOpenXml;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class CoursesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly ISystemTimeService _timeService;
        private readonly IAbsenceLimitService _absenceLimitService;
        private readonly INotificationService _notificationService;
        private readonly ILogger<CoursesController> _logger;

        public CoursesController(ApplicationDbContext context, IAuditLogService auditLogService, ISystemTimeService timeService, IAbsenceLimitService absenceLimitService, INotificationService notificationService, ILogger<CoursesController> logger)
        {
            _context = context;
            _auditLogService = auditLogService;
            _timeService = timeService;
            _absenceLimitService = absenceLimitService;
            _notificationService = notificationService;
            _logger = logger;
        }

        private async Task NotifySingleSessionAsync(
            int courseId,
            string courseCode,
            DateTime startDateTime,
            string classroomName,
            string eventType,
            string messageKey)
        {
            try
            {
                var studentIds = await _context.StudentCourses
                    .Where(sc => sc.CourseId == courseId && sc.IsActive)
                    .Select(sc => sc.StudentId)
                    .ToListAsync();
                if (studentIds.Count == 0) return;

                var date = startDateTime.ToString("dd.MM.yyyy");
                var time = startDateTime.ToString("HH:mm");
                var title = eventType switch
                {
                    "ExtraSessionRemoved" => $"Ek oturum iptal: {courseCode}",
                    "ExtraSessionChanged" => $"Ek oturum gÃ¼ncellendi: {courseCode}",
                    _ => $"Ek oturum: {courseCode}",
                };
                var message = $"{courseCode} dersine ek oturum {date} {time} ({classroomName})";

                await _notificationService.CreateBulkAsync(
                    studentIds,
                    NotificationCategory.Schedule,
                    eventType,
                    title,
                    message,
                    messageKey,
                    new { courseCode, date, time, classroom = classroomName },
                    "/student/schedule");
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "SingleSession notification dispatch failed for course {CourseId}", courseId);
            }
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("GeÃ§erli kullanÄ±cÄ± kimliÄŸi bulunamadÄ±.");
            }
            return userId;
        }

        private int? GetCurrentUserDepartmentId()
        {
            var departmentClaim = User.FindFirstValue("DepartmentId");
            if (string.IsNullOrEmpty(departmentClaim) || !int.TryParse(departmentClaim, out int departmentId))
            {
                return null;
            }
            return departmentId;
        }

        private string GetCurrentUserRole()
        {
            return User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        }

        [HttpGet]
        public async Task<ActionResult<ApiResponseDto<PaginatedResponseDto<CourseDto>>>> GetAllCourses(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            [FromQuery] string? search = null,
            [FromQuery] int? semesterId = null)
        {
            try
            {
                if (page < 1) page = 1;
                if (pageSize < 1 || pageSize > 100) pageSize = 20;

                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                IQueryable<Course> baseQuery = _context.Courses
                    .AsNoTracking()
                    .Where(c => c.IsActive);

                if (semesterId.HasValue)
                {
                    baseQuery = baseQuery.Where(c => c.SemesterId == semesterId.Value);
                }
                else if (departmentId.HasValue)
                {
                    var activeSemester = await _context.Semesters
                        .Where(s => s.IsCurrent && s.IsActive && s.DepartmentId == departmentId.Value)
                        .Select(s => (int?)s.Id)
                        .FirstOrDefaultAsync();
                    if (activeSemester.HasValue)
                    {
                        baseQuery = baseQuery.Where(c => c.SemesterId == activeSemester.Value);
                    }
                }

                if (userRole == "Admin" && departmentId.HasValue)
                {
                    baseQuery = baseQuery.Where(c => c.DepartmentId == departmentId.Value);
                }
                else if (userRole == "Teacher")
                {
                    baseQuery = baseQuery.Where(c => c.TeacherId == currentUserId);
                }
                else if (userRole == "Student")
                {
                    baseQuery = baseQuery.Where(c => c.StudentCourses.Any(sc => sc.StudentId == currentUserId && sc.IsActive));
                }

                if (!string.IsNullOrWhiteSpace(search))
                {
                    var s = search.Trim().ToLower();
                    baseQuery = baseQuery.Where(c =>
                        c.CourseName.ToLower().Contains(s) ||
                        c.CourseCode.ToLower().Contains(s));
                }

                var totalCount = await baseQuery.CountAsync();

                var courses = await baseQuery
                    .Include(c => c.Teacher)
                    .Include(c => c.Department)
                    .Include(c => c.Semester)
                    .Include(c => c.StudentCourses.Where(sc => sc.IsActive))
                    .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                        .ThenInclude(st => st.Classroom)
                    .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                        .ThenInclude(ss => ss.Classroom)
                    .OrderBy(c => c.CourseName)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var items = courses.Select(c => new CourseDto
                {
                    Id = c.Id,
                    CourseName = c.CourseName,
                    CourseCode = c.CourseCode,
                    TeacherId = c.TeacherId,
                    TeacherName = c.Teacher != null ? $"{c.Teacher.FirstName} {c.Teacher.LastName}" : "",
                    CourseType = c.CourseType ?? string.Empty,
                    DepartmentId = c.DepartmentId,
                    DepartmentName = c.Department?.Name,
                    SemesterId = c.SemesterId,
                    SemesterName = c.Semester?.Name,
                    CopiedFromCourseId = c.CopiedFromCourseId,
                    StudentCount = c.StudentCourses.Count(sc => sc.IsActive),
                    TheoreticalAbsenceLimit = c.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = c.PracticalAbsenceLimit,
                    TheoreticalAbsenceLimitPercentage = c.TheoreticalAbsenceLimitPercentage,
                    PracticalAbsenceLimitPercentage = c.PracticalAbsenceLimitPercentage,
                    IsActive = c.IsActive,
                    CreatedDate = c.CreatedDate,
                    TotalSessionCount = c.SessionTemplates.Count(st => st.IsActive),
                    TheoreticalSessionCount = c.SessionTemplates.Count(st => st.IsActive && st.SessionType == "Theoretical"),
                    PracticalSessionCount = c.SessionTemplates.Count(st => st.IsActive && st.SessionType == "Practical"),
                    SessionTemplates = c.SessionTemplates.Where(st => st.IsActive).Select(st => new SessionTemplateDto
                    {
                        Id = st.Id,
                        CourseId = st.CourseId,
                        ClassroomId = st.ClassroomId,
                        ClassroomName = st.Classroom?.Name ?? "",
                        BuildingName = st.Classroom?.BuildingName ?? "",
                        SessionType = st.SessionType,
                        DayOfWeek = st.DayOfWeek,
                        StartTime = st.StartTime.ToString(@"hh\:mm"),
                        EndTime = st.EndTime.ToString(@"hh\:mm"),
                        IsActive = st.IsActive
                    }).ToList(),
                    SingleSessions = c.SingleSessions.Where(ss => ss.IsActive).Select(ss => new SingleSessionDto
                    {
                        Id = ss.Id,
                        CourseId = ss.CourseId,
                        CourseName = c.CourseName,
                        CourseCode = c.CourseCode,
                        ClassroomId = ss.ClassroomId,
                        ClassroomName = ss.Classroom?.Name ?? "",
                        BuildingName = ss.Classroom?.BuildingName ?? "",
                        SessionType = ss.SessionType,
                        StartDateTime = _timeService.ToLocalTime(ss.StartDateTime),
                        EndDateTime = _timeService.ToLocalTime(ss.EndDateTime),
                        TeacherId = ss.TeacherId,
                        Notes = ss.Notes,
                        IsOneTime = ss.IsOneTime,
                        IsActive = ss.IsActive,
                        IsPast = _timeService.ToLocalTime(ss.EndDateTime) < _timeService.GetNow(),
                        IsCurrentlyActive = _timeService.ToLocalTime(ss.StartDateTime) <= _timeService.GetNow() && _timeService.ToLocalTime(ss.EndDateTime) >= _timeService.GetNow(),
                        IsUpcoming = _timeService.ToLocalTime(ss.StartDateTime) > _timeService.GetNow()
                    }).ToList()
                }).ToList();

                var result = new PaginatedResponseDto<CourseDto>
                {
                    Items = items,
                    TotalCount = totalCount,
                    Page = page,
                    PageSize = pageSize
                };

                return Ok(ApiResponseDto<PaginatedResponseDto<CourseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<PaginatedResponseDto<CourseDto>>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponseDto<CourseDto>>> GetCourse(int id)
        {
            try
            {
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();
                var currentUserId = GetCurrentUserId();

                var course = await _context.Courses
                    .AsSplitQuery()
                    .Include(c => c.Teacher)
                    .Include(c => c.Department)
                    .Include(c => c.Semester)
                    .Include(c => c.StudentCourses.Where(sc => sc.IsActive))
                    .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                        .ThenInclude(st => st.Classroom)
                    .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                        .ThenInclude(ss => ss.Classroom)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive);

                if (course == null)
                {
                    return NotFound(ApiResponseDto<CourseDto>.ErrorResult("Ders bulunamadÄ±."));
                }

                if (userRole == "Admin" && (!departmentId.HasValue || course.DepartmentId != departmentId.Value))
                {
                    return Forbid("Bu dersi gÃ¶rÃ¼ntÃ¼leme yetkiniz yok.");
                }
                else if (userRole == "Teacher" && course.TeacherId != currentUserId)
                {
                    return Forbid("Bu dersi gÃ¶rÃ¼ntÃ¼leme yetkiniz yok.");
                }
                else if (userRole == "Student")
                {
                    var isEnrolled = await _context.StudentCourses
                        .AnyAsync(sc => sc.StudentId == currentUserId && sc.CourseId == id && sc.IsActive);
                    if (!isEnrolled)
                    {
                        return Forbid("Bu dersi gÃ¶rÃ¼ntÃ¼leme yetkiniz yok. KayÄ±tlÄ± deÄŸilsiniz.");
                    }
                }

                var enrolledCount = course.StudentCourses.Count(sc => sc.IsActive);
                var totalSessionCount = course.SessionTemplates.Count(st => st.IsActive);
                var result = new CourseDto
                {
                    Id = course.Id,
                    CourseName = course.CourseName,
                    CourseCode = course.CourseCode,
                    TeacherId = course.TeacherId,
                    TeacherName = course.Teacher != null ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" : "",
                    CourseType = course.CourseType ?? "",
                    DepartmentId = course.DepartmentId,
                    DepartmentName = course.Department?.Name,
                    SemesterId = course.SemesterId,
                    SemesterName = course.Semester?.Name,
                    CopiedFromCourseId = course.CopiedFromCourseId,
                    StudentCount = enrolledCount,
                    EnrolledStudents = enrolledCount,
                    TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = course.PracticalAbsenceLimit,
                    TheoreticalAbsenceLimitPercentage = course.TheoreticalAbsenceLimitPercentage,
                    PracticalAbsenceLimitPercentage = course.PracticalAbsenceLimitPercentage,
                    IsActive = course.IsActive,
                    CreatedDate = course.CreatedDate,
                    TotalSessionCount = totalSessionCount,
                    TotalSessions = totalSessionCount,
                    TheoreticalSessionCount = course.SessionTemplates.Count(st => st.IsActive && st.SessionType == "Theoretical"),
                    PracticalSessionCount = course.SessionTemplates.Count(st => st.IsActive && st.SessionType == "Practical"),
                    SessionTemplates = course.SessionTemplates.Where(st => st.IsActive).Select(st => new SessionTemplateDto
                    {
                        Id = st.Id,
                        CourseId = st.CourseId,
                        ClassroomId = st.ClassroomId,
                        ClassroomName = st.Classroom?.Name ?? "",
                        BuildingName = st.Classroom?.BuildingName ?? "",
                        SessionType = st.SessionType,
                        DayOfWeek = st.DayOfWeek,
                        StartTime = st.StartTime.ToString(@"hh\:mm"),
                        EndTime = st.EndTime.ToString(@"hh\:mm"),
                        IsActive = st.IsActive
                    }).ToList(),
                    SingleSessions = course.SingleSessions.Where(ss => ss.IsActive).Select(ss => new SingleSessionDto
                    {
                        Id = ss.Id,
                        CourseId = ss.CourseId,
                        ClassroomId = ss.ClassroomId,
                        ClassroomName = ss.Classroom?.Name ?? "",
                        BuildingName = ss.Classroom?.BuildingName ?? "",
                        CourseName = course.CourseName,
                        CourseCode = course.CourseCode,
                        SessionType = ss.SessionType,
                        StartDateTime = _timeService.ToLocalTime(ss.StartDateTime),
                        EndDateTime = _timeService.ToLocalTime(ss.EndDateTime),
                        IsOneTime = ss.IsOneTime,
                        IsActive = ss.IsActive,
                        IsPast = _timeService.ToLocalTime(ss.EndDateTime) < _timeService.GetNow(),
                        IsCurrentlyActive = _timeService.ToLocalTime(ss.StartDateTime) <= _timeService.GetNow() && _timeService.ToLocalTime(ss.EndDateTime) >= _timeService.GetNow(),
                        IsUpcoming = _timeService.ToLocalTime(ss.StartDateTime) > _timeService.GetNow()
                    }).ToList()
                };

                try
                {
                    var limits = await _absenceLimitService.GetCourseAbsenceLimitsAsync(course.Id);
                    if (limits.Count > 0)
                    {
                        var totalAttended = limits.Sum(l => l.TheoreticalAttendedSessions + l.PracticalAttendedSessions);
                        var totalSessionsSum = limits.Sum(l => l.TheoreticalTotalSessions + l.PracticalTotalSessions);
                        result.AttendanceRate = totalSessionsSum > 0
                            ? Math.Round((double)totalAttended / totalSessionsSum * 100.0, 2)
                            : 0;
                        result.AtRiskCount = limits.Count(l => l.IsAtRisk);
                    }
                }
                catch
                {
                }

                return Ok(ApiResponseDto<CourseDto>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpGet("teacher/{teacherId}")]
        public async Task<ActionResult<ApiResponseDto<List<CourseDto>>>> GetTeacherCourses(int teacherId, [FromQuery] int? semesterId = null)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                if (userRole == "Teacher" && currentUserId != teacherId)
                {
                    return Forbid("Sadece kendi derslerinizi gÃ¶rÃ¼ntÃ¼leyebilirsiniz.");
                }

                IQueryable<Course> query = _context.Courses
                    .Where(c => c.TeacherId == teacherId && c.IsActive);

                if (semesterId.HasValue)
                {
                    query = query.Where(c => c.SemesterId == semesterId.Value);
                }
                else
                {
                    var teacherDeptId = await _context.Users
                        .Where(u => u.Id == teacherId)
                        .Select(u => u.DepartmentId)
                        .FirstOrDefaultAsync();
                    if (teacherDeptId.HasValue)
                    {
                        var activeSemId = await _context.Semesters
                            .Where(s => s.IsCurrent && s.IsActive && s.DepartmentId == teacherDeptId.Value)
                            .Select(s => (int?)s.Id)
                            .FirstOrDefaultAsync();
                        if (activeSemId.HasValue)
                        {
                            query = query.Where(c => c.SemesterId == activeSemId.Value);
                        }
                        else
                        {
                            query = query.Where(c => false);
                        }
                    }
                    else
                    {
                        query = query.Where(c => false);
                    }
                }

                if (userRole == "Admin" && departmentId.HasValue)
                {
                    var teacherInDepartment = await _context.Users
                        .AnyAsync(u => u.Id == teacherId && u.DepartmentId == departmentId.Value);

                    if (!teacherInDepartment)
                    {
                        return Forbid("Bu Ã¶ÄŸretmenin derslerini gÃ¶rÃ¼ntÃ¼leme yetkiniz yok.");
                    }
                    query = query.Where(c => c.DepartmentId == departmentId.Value);
                }

                var coursesData = await query
                    .Select(c => new
                    {
                        c.Id,
                        c.CourseName,
                        c.CourseCode,
                        c.TeacherId,
                        TeacherFirstName = c.Teacher != null ? c.Teacher.FirstName : null,
                        TeacherLastName = c.Teacher != null ? c.Teacher.LastName : null,
                        c.DepartmentId,
                        DepartmentName = c.Department != null ? c.Department.Name : null,
                        c.SemesterId,
                        SemesterName = c.Semester != null ? c.Semester.Name : null,
                        c.CopiedFromCourseId,
                        c.CourseType,
                        c.TheoreticalAbsenceLimit,
                        c.PracticalAbsenceLimit,
                        c.TheoreticalAbsenceLimitPercentage,
                        c.PracticalAbsenceLimitPercentage,
                        c.IsActive,
                        c.CreatedDate,
                        StudentCount = c.StudentCourses.Count(sc => sc.IsActive),
                        SessionTemplates = c.SessionTemplates
                            .Where(st => st.IsActive)
                            .Select(st => new
                            {
                                st.Id,
                                st.CourseId,
                                st.ClassroomId,
                                ClassroomName = st.Classroom != null ? st.Classroom.Name : "",
                                BuildingName = st.Classroom != null ? st.Classroom.BuildingName : "",
                                st.SessionType,
                                st.DayOfWeek,
                                st.StartTime,
                                st.EndTime,
                                st.IsActive,
                            }).ToList(),
                        SingleSessions = c.SingleSessions
                            .Where(ss => ss.IsActive)
                            .Select(ss => new
                            {
                                ss.Id,
                                ss.CourseId,
                                ss.ClassroomId,
                                ClassroomName = ss.Classroom != null ? ss.Classroom.Name : "",
                                BuildingName = ss.Classroom != null ? ss.Classroom.BuildingName : "",
                                ss.SessionType,
                                ss.StartDateTime,
                                ss.EndDateTime,
                                ss.TeacherId,
                                ss.Notes,
                                ss.IsOneTime,
                                ss.IsActive,
                            }).ToList(),
                    })
                    .ToListAsync();

                var result = coursesData.Select(c =>
                {
                    var templates = c.SessionTemplates.Select(st => new SessionTemplateDto
                    {
                        Id = st.Id,
                        CourseId = st.CourseId,
                        ClassroomId = st.ClassroomId,
                        ClassroomName = st.ClassroomName,
                        BuildingName = st.BuildingName,
                        SessionType = st.SessionType,
                        DayOfWeek = st.DayOfWeek,
                        StartTime = st.StartTime.ToString(@"hh\:mm"),
                        EndTime = st.EndTime.ToString(@"hh\:mm"),
                        IsActive = st.IsActive,
                    }).ToList();

                    var scheduleSummary = "";
                    if (templates.Count > 0)
                    {
                        var dayNames = new[] { "Paz", "Pzt", "Sal", "Ã‡ar", "Per", "Cum", "Cmt" };
                        var grouped = templates
                            .GroupBy(t => t.DayOfWeek)
                            .OrderBy(g => g.Key == 0 ? 7 : g.Key);
                        scheduleSummary = string.Join(", ", grouped.Select(g =>
                        {
                            var dayName = g.Key >= 0 && g.Key < dayNames.Length ? dayNames[g.Key] : "?";
                            var sessions = string.Join(" / ", g.Select(s => $"{s.StartTime}-{s.EndTime}"));
                            return $"{dayName} {sessions}";
                        }));
                    }

                    return new CourseDto
                    {
                        Id = c.Id,
                        CourseName = c.CourseName,
                        CourseCode = c.CourseCode,
                        TeacherId = c.TeacherId,
                        TeacherName = !string.IsNullOrEmpty(c.TeacherFirstName) ? $"{c.TeacherFirstName} {c.TeacherLastName}" : "Bilinmeyen",
                        DepartmentId = c.DepartmentId,
                        DepartmentName = c.DepartmentName,
                        SemesterId = c.SemesterId,
                        SemesterName = c.SemesterName,
                        CopiedFromCourseId = c.CopiedFromCourseId,
                        CourseType = c.CourseType ?? "",
                        TheoreticalAbsenceLimit = c.TheoreticalAbsenceLimit,
                        PracticalAbsenceLimit = c.PracticalAbsenceLimit,
                        TheoreticalAbsenceLimitPercentage = c.TheoreticalAbsenceLimitPercentage,
                        PracticalAbsenceLimitPercentage = c.PracticalAbsenceLimitPercentage,
                        IsActive = c.IsActive,
                        CreatedDate = c.CreatedDate,
                        StudentCount = c.StudentCount,
                        SessionTemplates = templates,
                        SingleSessions = c.SingleSessions.Select(ss => new SingleSessionDto
                        {
                            Id = ss.Id,
                            CourseId = ss.CourseId,
                            CourseName = c.CourseName,
                            CourseCode = c.CourseCode,
                            ClassroomId = ss.ClassroomId,
                            ClassroomName = ss.ClassroomName,
                            BuildingName = ss.BuildingName,
                            SessionType = ss.SessionType,
                            StartDateTime = _timeService.ToLocalTime(ss.StartDateTime),
                            EndDateTime = _timeService.ToLocalTime(ss.EndDateTime),
                            TeacherId = ss.TeacherId,
                            Notes = ss.Notes,
                            IsOneTime = ss.IsOneTime,
                            IsActive = ss.IsActive,
                            IsPast = _timeService.ToLocalTime(ss.EndDateTime) < _timeService.GetNow(),
                            IsCurrentlyActive = _timeService.ToLocalTime(ss.StartDateTime) <= _timeService.GetNow() && _timeService.ToLocalTime(ss.EndDateTime) >= _timeService.GetNow(),
                            IsUpcoming = _timeService.ToLocalTime(ss.StartDateTime) > _timeService.GetNow()
                        }).ToList(),
                        TotalSessionCount = templates.Count,
                        TheoreticalSessionCount = templates.Count(t => t.SessionType == "Theoretical"),
                        PracticalSessionCount = templates.Count(t => t.SessionType == "Practical"),
                        ScheduleSummary = scheduleSummary,
                        EnrolledStudents = c.StudentCount,
                        TotalSessions = templates.Count,
                    };
                }).ToList();

                foreach (var dto in result)
                {
                    try
                    {
                        var limits = await _absenceLimitService.GetCourseAbsenceLimitsAsync(dto.Id);
                        if (limits.Count > 0)
                        {
                            var totalAttended = limits.Sum(l => l.TheoreticalAttendedSessions + l.PracticalAttendedSessions);
                            var totalSessions = limits.Sum(l => l.TheoreticalTotalSessions + l.PracticalTotalSessions);
                            dto.AttendanceRate = totalSessions > 0
                                ? Math.Round((double)totalAttended / totalSessions * 100.0, 2)
                                : 0;
                            dto.AtRiskCount = limits.Count(l => l.IsAtRisk);
                            dto.TotalSessions = limits.Count > 0
                                ? (limits.Max(l => l.TheoreticalTotalSessions) + limits.Max(l => l.PracticalTotalSessions))
                                : 0;
                        }
                    }
                    catch
                    {
                    }
                }

                return Ok(ApiResponseDto<List<CourseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<CourseDto>>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpGet("student/{studentId}")]
        public async Task<ActionResult<ApiResponseDto<List<CourseDto>>>> GetStudentCourses(int studentId, [FromQuery] int? semesterId = null)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                if (userRole == "Student" && currentUserId != studentId)
                {
                    return Forbid("Sadece kendi kayÄ±tlÄ± olduÄŸunuz dersleri gÃ¶rÃ¼ntÃ¼leyebilirsiniz.");
                }

                IQueryable<StudentCourse> studentCourseQuery = _context.StudentCourses
                    .Where(sc => sc.StudentId == studentId && sc.IsActive && sc.Course.IsActive);

                if (semesterId.HasValue)
                {
                    studentCourseQuery = studentCourseQuery.Where(sc => sc.Course.SemesterId == semesterId.Value);
                }
                else
                {
                    var studentDeptId = await _context.Users
                        .Where(u => u.Id == studentId)
                        .Select(u => u.DepartmentId)
                        .FirstOrDefaultAsync();
                    if (studentDeptId.HasValue)
                    {
                        var activeSemId = await _context.Semesters
                            .Where(s => s.IsCurrent && s.IsActive && s.DepartmentId == studentDeptId.Value)
                            .Select(s => (int?)s.Id)
                            .FirstOrDefaultAsync();
                        if (activeSemId.HasValue)
                        {
                            studentCourseQuery = studentCourseQuery.Where(sc => sc.Course.SemesterId == activeSemId.Value);
                        }
                        else
                        {
                            studentCourseQuery = studentCourseQuery.Where(sc => false);
                        }
                    }
                    else
                    {
                        studentCourseQuery = studentCourseQuery.Where(sc => false);
                    }
                }

                if (userRole == "Admin" && departmentId.HasValue)
                {
                    var studentInDepartment = await _context.Users
                        .AnyAsync(u => u.Id == studentId && u.DepartmentId == departmentId.Value);

                    if (!studentInDepartment)
                    {
                        return Forbid("Bu Ã¶ÄŸrencinin derslerini gÃ¶rÃ¼ntÃ¼leme yetkiniz yok.");
                    }
                }

                var coursesData = await studentCourseQuery
                    .Select(sc => new
                    {
                        sc.Course.Id,
                        sc.Course.CourseName,
                        sc.Course.CourseCode,
                        sc.Course.TeacherId,
                        TeacherFirstName = sc.Course.Teacher != null ? sc.Course.Teacher.FirstName : null,
                        TeacherLastName = sc.Course.Teacher != null ? sc.Course.Teacher.LastName : null,
                        sc.Course.DepartmentId,
                        DepartmentName = sc.Course.Department != null ? sc.Course.Department.Name : null,
                        sc.Course.SemesterId,
                        SemesterName = sc.Course.Semester != null ? sc.Course.Semester.Name : null,
                        sc.Course.CopiedFromCourseId,
                        sc.Course.CourseType,
                        sc.Course.TheoreticalAbsenceLimit,
                        sc.Course.PracticalAbsenceLimit,
                        sc.Course.IsActive,
                        sc.Course.CreatedDate,
                        StudentCount = sc.Course.StudentCourses.Count(scc => scc.IsActive),
                        SessionTemplates = sc.Course.SessionTemplates
                            .Where(st => st.IsActive)
                            .Select(st => new
                            {
                                st.Id,
                                st.CourseId,
                                st.ClassroomId,
                                ClassroomName = st.Classroom != null ? st.Classroom.Name : "",
                                BuildingName = st.Classroom != null ? st.Classroom.BuildingName : "",
                                st.SessionType,
                                st.DayOfWeek,
                                st.StartTime,
                                st.EndTime,
                                st.IsActive,
                            }).ToList(),
                        SingleSessions = sc.Course.SingleSessions
                            .Where(ss => ss.IsActive)
                            .Select(ss => new
                            {
                                ss.Id,
                                ss.CourseId,
                                ss.ClassroomId,
                                ClassroomName = ss.Classroom != null ? ss.Classroom.Name : "",
                                BuildingName = ss.Classroom != null ? ss.Classroom.BuildingName : "",
                                ss.SessionType,
                                ss.StartDateTime,
                                ss.EndDateTime,
                                ss.TeacherId,
                                ss.Notes,
                                ss.IsOneTime,
                                ss.IsActive,
                            }).ToList(),
                    })
                    .ToListAsync();

                var result = coursesData.Select(c =>
                {
                    var templates = c.SessionTemplates.Select(st => new SessionTemplateDto
                    {
                        Id = st.Id,
                        CourseId = st.CourseId,
                        ClassroomId = st.ClassroomId,
                        ClassroomName = st.ClassroomName,
                        BuildingName = st.BuildingName,
                        SessionType = st.SessionType,
                        DayOfWeek = st.DayOfWeek,
                        StartTime = st.StartTime.ToString(@"hh\:mm"),
                        EndTime = st.EndTime.ToString(@"hh\:mm"),
                        IsActive = st.IsActive,
                    }).ToList();

                    var scheduleSummary = "";
                    if (templates.Count > 0)
                    {
                        var dayNames = new[] { "Paz", "Pzt", "Sal", "Ã‡ar", "Per", "Cum", "Cmt" };
                        var grouped = templates
                            .GroupBy(t => t.DayOfWeek)
                            .OrderBy(g => g.Key == 0 ? 7 : g.Key);
                        scheduleSummary = string.Join(", ", grouped.Select(g =>
                        {
                            var dayName = g.Key >= 0 && g.Key < dayNames.Length ? dayNames[g.Key] : "?";
                            var sessions = string.Join(" / ", g.Select(s => $"{s.StartTime}-{s.EndTime}"));
                            return $"{dayName} {sessions}";
                        }));
                    }

                    return new CourseDto
                    {
                        Id = c.Id,
                        CourseName = c.CourseName,
                        CourseCode = c.CourseCode,
                        TeacherId = c.TeacherId,
                        TeacherName = !string.IsNullOrEmpty(c.TeacherFirstName) ? $"{c.TeacherFirstName} {c.TeacherLastName}" : "Bilinmeyen",
                        DepartmentId = c.DepartmentId,
                        DepartmentName = c.DepartmentName,
                        SemesterId = c.SemesterId,
                        SemesterName = c.SemesterName,
                        CopiedFromCourseId = c.CopiedFromCourseId,
                        CourseType = c.CourseType ?? "",
                        TheoreticalAbsenceLimit = c.TheoreticalAbsenceLimit,
                        PracticalAbsenceLimit = c.PracticalAbsenceLimit,
                        IsActive = c.IsActive,
                        CreatedDate = c.CreatedDate,
                        StudentCount = c.StudentCount,
                        SessionTemplates = templates,
                        SingleSessions = c.SingleSessions.Select(ss => new SingleSessionDto
                        {
                            Id = ss.Id,
                            CourseId = ss.CourseId,
                            CourseName = c.CourseName,
                            CourseCode = c.CourseCode,
                            ClassroomId = ss.ClassroomId,
                            ClassroomName = ss.ClassroomName,
                            BuildingName = ss.BuildingName,
                            SessionType = ss.SessionType,
                            StartDateTime = _timeService.ToLocalTime(ss.StartDateTime),
                            EndDateTime = _timeService.ToLocalTime(ss.EndDateTime),
                            TeacherId = ss.TeacherId,
                            Notes = ss.Notes,
                            IsOneTime = ss.IsOneTime,
                            IsActive = ss.IsActive,
                            IsPast = _timeService.ToLocalTime(ss.EndDateTime) < _timeService.GetNow(),
                            IsCurrentlyActive = _timeService.ToLocalTime(ss.StartDateTime) <= _timeService.GetNow() && _timeService.ToLocalTime(ss.EndDateTime) >= _timeService.GetNow(),
                            IsUpcoming = _timeService.ToLocalTime(ss.StartDateTime) > _timeService.GetNow()
                        }).ToList(),
                        TotalSessionCount = templates.Count,
                        TheoreticalSessionCount = templates.Count(t => t.SessionType == "Theoretical"),
                        PracticalSessionCount = templates.Count(t => t.SessionType == "Practical"),
                        ScheduleSummary = scheduleSummary,
                    };
                }).ToList();

                return Ok(ApiResponseDto<List<CourseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<CourseDto>>.ErrorResult("Sunucu hatasÄ±"));
            }
        }
        [HttpGet("{courseId}/students")]
        [Authorize(Roles = "Admin,Teacher,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentDto>>>> GetCourseStudents(int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                var course = await _context.Courses
                    .Include(c => c.Department)
                    .FirstOrDefaultAsync(c => c.Id == courseId && c.IsActive);

                if (course == null)
                {
                    return NotFound(ApiResponseDto<List<StudentDto>>.ErrorResult("Ders bulunamadÄ±"));
                }

                if (userRole == "Admin" && departmentId.HasValue)
                {
                    if (course.DepartmentId != departmentId.Value)
                    {
                        return Forbid("Bu dersin Ã¶ÄŸrencilerini gÃ¶rÃ¼ntÃ¼leme yetkiniz yok.");
                    }
                }

                if (userRole == "Teacher" && course.TeacherId != currentUserId)
                {
                    return Forbid("Sadece kendi derslerinizin Ã¶ÄŸrencilerini gÃ¶rÃ¼ntÃ¼leyebilirsiniz.");
                }

                var students = await _context.StudentCourses
                    .Where(sc => sc.CourseId == courseId && sc.IsActive)
                    .Include(sc => sc.Student)
                        .ThenInclude(s => s.Faculty)
                    .Include(sc => sc.Student)
                        .ThenInclude(s => s.Department)
                    .Select(sc => new StudentDto
                    {
                        Id = sc.Student.Id,
                        Email = sc.Student.Email,
                        FirstName = sc.Student.FirstName,
                        LastName = sc.Student.LastName,
                        FullName = $"{sc.Student.FirstName} {sc.Student.LastName}",
                        StudentNumber = sc.Student.StudentNumber ?? "",
                        FacultyId = sc.Student.FacultyId,
                        FacultyName = sc.Student.Faculty != null ? sc.Student.Faculty.Name : null,
                        DepartmentId = sc.Student.DepartmentId,
                        DepartmentName = sc.Student.Department != null ? sc.Student.Department.Name : null,
                        EnrolledCourseCount = _context.StudentCourses.Count(scc => scc.StudentId == sc.StudentId && scc.IsActive),
                        ProfilePhotoUpdatedAt = sc.Student.ProfilePhotoUpdatedAt
                    })
                    .OrderBy(s => s.StudentNumber)
                    .ToListAsync();

                return Ok(ApiResponseDto<List<StudentDto>>.SuccessResult(students));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<StudentDto>>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpGet("{courseId}/students/with-stats")]
        [Authorize(Roles = "Admin,Teacher,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<CourseStudentWithStatsDto>>>> GetCourseStudentsWithStats(int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                var course = await _context.Courses
                    .Include(c => c.Department)
                    .FirstOrDefaultAsync(c => c.Id == courseId && c.IsActive);

                if (course == null)
                    return NotFound(ApiResponseDto<List<CourseStudentWithStatsDto>>.ErrorResult("Ders bulunamadÄ±"));

                if (userRole == "Admin" && departmentId.HasValue && course.DepartmentId != departmentId.Value)
                {
                    _logger.LogWarning("Admin {AdminId} (dept {DeptId}) tried to access course {CourseId} (dept {CourseDeptId})",
                        currentUserId, departmentId, courseId, course.DepartmentId);
                    return Forbid("Bu dersin Ã¶ÄŸrencilerini gÃ¶rÃ¼ntÃ¼leme yetkiniz yok.");
                }

                if (userRole == "Teacher" && course.TeacherId != currentUserId)
                {
                    _logger.LogWarning("Teacher {TeacherId} tried to access students of course {CourseId} owned by teacher {OwnerId}",
                        currentUserId, courseId, course.TeacherId);
                    return Forbid("Sadece kendi derslerinizin Ã¶ÄŸrencilerini gÃ¶rÃ¼ntÃ¼leyebilirsiniz.");
                }

                var enrolled = await _context.StudentCourses
                    .Include(sc => sc.Student)
                    .Where(sc => sc.CourseId == courseId && sc.IsActive && sc.Student != null)
                    .Select(sc => sc.Student!)
                    .ToListAsync();

                _logger.LogInformation("CourseStudentsWithStats: course {CourseId} returned {Count} enrolled students (user {UserId} role {Role})",
                    courseId, enrolled.Count, currentUserId, userRole);

                var sessions = await _context.AttendanceSessions
                    .AsNoTracking()
                    .Where(s => s.CourseId == courseId)
                    .Select(s => new { s.Id, s.SessionType, s.IsActive, s.IsFinalized })
                    .ToListAsync();

                var theoreticalSessionIds = sessions
                    .Where(s => s.SessionType == "Theoretical")
                    .Select(s => s.Id).ToHashSet();
                var practicalSessionIds = sessions
                    .Where(s => s.SessionType == "Practical")
                    .Select(s => s.Id).ToHashSet();
                var totalSessions = sessions.Count;

                var records = await _context.AttendanceRecords
                    .AsNoTracking()
                    .Where(r => sessions.Select(s => s.Id).Contains(r.SessionId))
                    .Select(r => new { r.SessionId, r.StudentId, r.IsPresent, r.IsExcused, r.Status })
                    .ToListAsync();

                var theoreticalLimit = course.TheoreticalAbsenceLimit ?? 0;
                var practicalLimit = course.PracticalAbsenceLimit ?? 0;

                var items = enrolled.Select(student =>
                {
                    var studentRecords = records.Where(r => r.StudentId == student.Id).ToList();
                    var attended = studentRecords.Count(r => r.IsPresent);
                    var theoreticalAttended = studentRecords.Count(r => r.IsPresent && theoreticalSessionIds.Contains(r.SessionId));
                    var practicalAttended = studentRecords.Count(r => r.IsPresent && practicalSessionIds.Contains(r.SessionId));
                    var totalTheoretical = theoreticalSessionIds.Count;
                    var totalPractical = practicalSessionIds.Count;

                    var theoreticalAbsences = Math.Max(0, totalTheoretical - theoreticalAttended);
                    var practicalAbsences = Math.Max(0, totalPractical - practicalAttended);

                    var rate = totalSessions > 0
                        ? Math.Round((double)attended / totalSessions * 100.0, 1)
                        : 0.0;

                    string status;
                    bool isAtRisk;
                    if (theoreticalLimit > 0 && theoreticalAbsences >= theoreticalLimit)
                    {
                        status = "Critical";
                        isAtRisk = true;
                    }
                    else if (practicalLimit > 0 && practicalAbsences >= practicalLimit)
                    {
                        status = "Critical";
                        isAtRisk = true;
                    }
                    else if ((theoreticalLimit > 0 && theoreticalAbsences >= theoreticalLimit - 1)
                          || (practicalLimit > 0 && practicalAbsences >= practicalLimit - 1))
                    {
                        status = "Warning";
                        isAtRisk = true;
                    }
                    else if (rate >= 85)
                    {
                        status = "Excellent";
                        isAtRisk = false;
                    }
                    else
                    {
                        status = "Good";
                        isAtRisk = false;
                    }

                    return new CourseStudentWithStatsDto
                    {
                        StudentId = student.Id,
                        StudentNumber = student.StudentNumber ?? string.Empty,
                        FirstName = student.FirstName ?? string.Empty,
                        LastName = student.LastName ?? string.Empty,
                        FullName = $"{student.FirstName} {student.LastName}".Trim(),
                        Email = student.Email ?? string.Empty,
                        AttendanceRate = rate,
                        AttendedSessions = attended,
                        TotalSessions = totalSessions,
                        Status = status,
                        TheoreticalAbsences = theoreticalAbsences,
                        PracticalAbsences = practicalAbsences,
                        IsAtRisk = isAtRisk,
                        ProfilePhotoUpdatedAt = student.ProfilePhotoUpdatedAt,
                    };
                }).OrderBy(s => s.StudentNumber).ToList();

                return Ok(ApiResponseDto<List<CourseStudentWithStatsDto>>.SuccessResult(items));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<CourseStudentWithStatsDto>>.ErrorResult("Sunucu hatasÄ±"));
            }
        }


        [HttpPost("bulk-assign-students")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<BulkAssignResultDto>>> BulkAssignStudents([FromBody] BulkAssignStudentsDto dto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var departmentId = GetCurrentUserDepartmentId();

                var course = await _context.Courses
                    .FirstOrDefaultAsync(c => c.Id == dto.CourseId && c.IsActive);

                if (course == null)
                {
                    return NotFound(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Ders bulunamadÄ±"));
                }

                if (departmentId.HasValue && course.DepartmentId != departmentId.Value)
                {
                    return Forbid("Bu derse Ã¶ÄŸrenci atama yetkiniz yok.");
                }

                var result = new BulkAssignResultDto
                {
                    TotalRows = dto.StudentIds.Count
                };

                foreach (var studentId in dto.StudentIds)
                {
                    try
                    {
                        var student = await _context.Users.FindAsync(studentId);

                        if (student == null || student.UserType != "Student")
                        {
                            result.FailedRows.Add(new FailedRowDto
                            {
                                Row = dto.StudentIds.IndexOf(studentId) + 1,
                                Reason = "Ã–ÄŸrenci bulunamadÄ± veya geÃ§ersiz kullanÄ±cÄ± tipi"
                            });
                            continue;
                        }

                        if (departmentId.HasValue && student.DepartmentId != departmentId.Value)
                        {
                            result.FailedRows.Add(new FailedRowDto
                            {
                                Row = dto.StudentIds.IndexOf(studentId) + 1,
                                StudentNumber = student.StudentNumber,
                                FirstName = student.FirstName,
                                LastName = student.LastName,
                                Reason = "Ã–ÄŸrenci farklÄ± bir bÃ¶lÃ¼mde"
                            });
                            continue;
                        }

                        var existingAssignment = await _context.StudentCourses
                            .FirstOrDefaultAsync(sc => sc.StudentId == studentId && sc.CourseId == dto.CourseId);

                        if (existingAssignment != null)
                        {
                            if (existingAssignment.IsActive)
                            {
                                result.AlreadyAssigned++;
                            }
                            else
                            {
                                existingAssignment.IsActive = true;
                                result.Reactivated++;
                            }
                        }
                        else
                        {
                            var studentCourse = new StudentCourse
                            {
                                StudentId = studentId,
                                CourseId = dto.CourseId,
                                SemesterId = course.SemesterId,
                                Student = student,
                                Course = course,
                                EnrollmentDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                                IsActive = true
                            };

                            _context.StudentCourses.Add(studentCourse);
                            result.Assigned++;
                        }
                    }
                    catch (Exception ex)
                    {
                        result.FailedRows.Add(new FailedRowDto
                        {
                            Row = dto.StudentIds.IndexOf(studentId) + 1,
                            Reason = "Islem basarisiz."
                        });
                    }
                }

                await _context.SaveChangesAsync();

                result.SuccessCount = result.Assigned + result.Reactivated;
                result.FailCount = result.FailedRows.Count;

                await _auditLogService.LogAsync(AuditActions.CourseStudentsBulkAssigned, currentUserId,
                    $"Toplu Ã¶ÄŸrenci atamasÄ±: {result.Assigned} atandÄ±, {result.Reactivated} yeniden aktif - Ders ID: {dto.CourseId}",
                    HttpContext, entityType: "Course", entityId: dto.CourseId);

                return Ok(ApiResponseDto<BulkAssignResultDto>.SuccessResult(result,
                    $"{result.Assigned} Ã¶ÄŸrenci atandÄ±, {result.Reactivated} yeniden aktifleÅŸtirildi"));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<BulkAssignResultDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<CourseDto>>> CreateCourse([FromBody] CreateCourseDto createDto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var departmentId = GetCurrentUserDepartmentId();

                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }


                if (createDto.SessionTemplates == null || !createDto.SessionTemplates.Any())
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("En az bir oturum ÅŸablonu eklemelisiniz."));
                }

                var hasTheoreticalSessions = createDto.SessionTemplates.Any(st => st.SessionType == "Theoretical");
                var hasPracticalSessions = createDto.SessionTemplates.Any(st => st.SessionType == "Practical");

                if ((createDto.AbsenceLimits?.TheoreticalAbsenceLimit.HasValue == true ||
                     createDto.AbsenceLimits?.TheoreticalAbsenceLimitPercentage.HasValue == true) &&
                    !hasTheoreticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Teorik devamsÄ±zlÄ±k limiti belirlemek iÃ§in en az bir teorik oturum ÅŸablonu eklemelisiniz."));
                }

                if ((createDto.AbsenceLimits?.PracticalAbsenceLimit.HasValue == true ||
                     createDto.AbsenceLimits?.PracticalAbsenceLimitPercentage.HasValue == true) &&
                    !hasPracticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Uygulama devamsÄ±zlÄ±k limiti belirlemek iÃ§in en az bir uygulama oturumu ÅŸablonu eklemelisiniz."));
                }

                var targetSemester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.Id == createDto.SemesterId && s.IsActive);
                if (targetSemester == null)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("GeÃ§erli bir dÃ¶nem seÃ§iniz."));
                }
                if (targetSemester.DepartmentId != departmentId.Value)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("SeÃ§ilen dÃ¶nem sizin bÃ¶lÃ¼mÃ¼nÃ¼ze ait deÄŸil."));
                }

                var existingByCode = await _context.Courses
                    .AnyAsync(c => c.IsActive &&
                                   c.SemesterId == createDto.SemesterId &&
                                   c.CourseCode.ToLower() == createDto.CourseCode.Trim().ToLower());
                if (existingByCode)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        $"'{createDto.CourseCode}' ders kodu bu dÃ¶nemde zaten kullanÄ±lÄ±yor."));
                }

                var existingByName = await _context.Courses
                    .AnyAsync(c => c.IsActive && c.DepartmentId == departmentId.Value &&
                                   c.SemesterId == createDto.SemesterId &&
                                   c.CourseName.ToLower() == createDto.CourseName.Trim().ToLower());
                if (existingByName)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        $"'{createDto.CourseName}' ders adÄ± bu dÃ¶nemde zaten kullanÄ±lÄ±yor."));
                }

                var teacher = await _context.Users.FindAsync(createDto.TeacherId);
                if (teacher == null || teacher.UserType != "Teacher" || teacher.DepartmentId != departmentId.Value)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("GeÃ§erli bir Ã¶ÄŸretmen seÃ§iniz veya seÃ§ilen Ã¶ÄŸretmen sizin bÃ¶lÃ¼mÃ¼nÃ¼zde deÄŸil."));
                }

                var creator = await _context.Users.FindAsync(currentUserId);
                if (creator == null)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("KullanÄ±cÄ± bulunamadÄ±."));
                }

                var department = await _context.Departments.FindAsync(departmentId.Value);
                if (department == null)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("BÃ¶lÃ¼m bulunamadÄ±."));
                }

                var course = new Course
                {
                    CourseName = createDto.CourseName,
                    CourseCode = createDto.CourseCode,
                    TeacherId = createDto.TeacherId,
                    Teacher = teacher,
                    DepartmentId = departmentId.Value,
                    Department = department,
                    SemesterId = createDto.SemesterId,
                    Semester = targetSemester,
                    TheoreticalAbsenceLimit = createDto.AbsenceLimits?.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = createDto.AbsenceLimits?.PracticalAbsenceLimit,
                    TheoreticalAbsenceLimitPercentage = createDto.AbsenceLimits?.TheoreticalAbsenceLimitPercentage,
                    PracticalAbsenceLimitPercentage = createDto.AbsenceLimits?.PracticalAbsenceLimitPercentage,
                    CourseType = DetermineCourseType(hasTheoreticalSessions, hasPracticalSessions),
                    CreatedBy = currentUserId,
                    Creator = creator
                };

                _context.Courses.Add(course);

                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                foreach (var templateDto in createDto.SessionTemplates)
                {
                    if (!TimeSpan.TryParse(templateDto.StartTime, out var startTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"GeÃ§ersiz baÅŸlangÄ±Ã§ zamanÄ±: {templateDto.StartTime}"));
                    }

                    if (!TimeSpan.TryParse(templateDto.EndTime, out var endTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"GeÃ§ersiz bitiÅŸ zamanÄ±: {templateDto.EndTime}"));
                    }

                    if (endTime <= startTime)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"BitiÅŸ zamanÄ± ({templateDto.EndTime}) baÅŸlangÄ±Ã§ zamanÄ±ndan ({templateDto.StartTime}) sonra olmalÄ±dÄ±r"));
                    }

                    var durationMinutes = (endTime - startTime).TotalMinutes;

                    if (durationMinutes < 30)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Oturum sÃ¼resi en az 30 dakika olmalÄ±dÄ±r (Åu anki: {durationMinutes:F0} dakika)"));
                    }

                    if (durationMinutes > 240)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Oturum sÃ¼resi en fazla 4 saat (240 dakika) olabilir (Åu anki: {durationMinutes:F0} dakika)"));
                    }
                }

                for (int i = 0; i < createDto.SessionTemplates.Count; i++)
                {
                    var a = createDto.SessionTemplates[i];
                    if (!TimeSpan.TryParse(a.StartTime, out var aStart) || !TimeSpan.TryParse(a.EndTime, out var aEnd))
                        continue;

                    for (int j = i + 1; j < createDto.SessionTemplates.Count; j++)
                    {
                        var b = createDto.SessionTemplates[j];
                        if (!TimeSpan.TryParse(b.StartTime, out var bStart) || !TimeSpan.TryParse(b.EndTime, out var bEnd))
                            continue;

                        if (a.DayOfWeek == b.DayOfWeek && aStart < bEnd && aEnd > bStart)
                        {
                            return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                                $"DERS-Ä°Ã‡Ä° Ã‡AKIÅMA: Oturum {i + 1} ({a.StartTime}-{a.EndTime}) ve " +
                                $"Oturum {j + 1} ({b.StartTime}-{b.EndTime}) aynÄ± gÃ¼nde Ã§akÄ±ÅŸÄ±yor."));
                        }
                    }
                }

                foreach (var templateDto in createDto.SessionTemplates)
                {
                    var classroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == templateDto.ClassroomId && c.DepartmentId == departmentId.Value);
                    if (classroom == null)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"SÄ±nÄ±f ID {templateDto.ClassroomId} bulunamadÄ± veya bu sÄ±nÄ±fa eriÅŸim yetkiniz yok."));
                    }

                    if (!TimeSpan.TryParse(templateDto.StartTime, out var startTime) ||
                        !TimeSpan.TryParse(templateDto.EndTime, out var endTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"GeÃ§ersiz saat formatÄ±: {templateDto.StartTime} - {templateDto.EndTime}. Beklenen format: HH:mm"));
                    }

                    var teacherConflict = await conflictService.CheckTeacherConflictAsync(
                        createDto.TeacherId, templateDto.DayOfWeek, startTime, endTime, createDto.SemesterId);

                    if (teacherConflict.HasConflict)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Ã–ÄRETMEN Ã‡AKIÅMASI: {teacherConflict.Message}"));
                    }

                    var classroomConflict = await conflictService.CheckClassroomConflictAsync(
                        templateDto.ClassroomId, templateDto.DayOfWeek, startTime, endTime, createDto.SemesterId);

                    if (classroomConflict.HasConflict)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"SINIF Ã‡AKIÅMASI: {classroomConflict.Message}"));
                    }

                    var template = new SessionTemplate
                    {
                        CourseId = course.Id,
                        Course = course,
                        ClassroomId = templateDto.ClassroomId,
                        Classroom = classroom,
                        SessionType = templateDto.SessionType,
                        DayOfWeek = templateDto.DayOfWeek,
                        StartTime = startTime,
                        EndTime = endTime,
                        CreatedBy = currentUserId,
                        Creator = creator
                    };

                    _context.SessionTemplates.Add(template);
                }

                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseCreated, currentUserId,
                    $"Ders oluÅŸturuldu: {course.CourseName} ({course.CourseCode}) - {targetSemester.Name}",
                    HttpContext, entityType: "Course", entityId: course.Id);

                return await GetCourse(course.Id);
            }
            catch (DbUpdateException ex) when (ex.InnerException is Microsoft.Data.SqlClient.SqlException sqlEx && sqlEx.Number == 2601)
            {
                return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("Bu ders kodu zaten kullanÄ±lÄ±yor."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("assign-student")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> AssignStudentToCourse([FromBody] AssignStudentToCourseDto dto)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }

                var course = await _context.Courses.FindAsync(dto.CourseId);
                if (course == null || !course.IsActive || course.DepartmentId != departmentId.Value)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders bulunamadÄ± veya bu derse Ã¶ÄŸrenci atama yetkiniz yok."));
                }

                var student = await _context.Users.FindAsync(dto.StudentId);
                if (student == null || student.UserType != "Student" || student.DepartmentId != departmentId.Value)
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult("GeÃ§erli bir Ã¶ÄŸrenci seÃ§ilmedi veya Ã¶ÄŸrenci sizin bÃ¶lÃ¼mÃ¼nÃ¼zde deÄŸil."));
                }

                var existingAssignment = await _context.StudentCourses
                    .FirstOrDefaultAsync(sc => sc.StudentId == dto.StudentId && sc.CourseId == dto.CourseId);

                if (existingAssignment != null)
                {
                    if (existingAssignment.IsActive)
                    {
                        return BadRequest(ApiResponseDto<bool>.ErrorResult("Ã–ÄŸrenci zaten bu derse kayÄ±tlÄ±."));
                    }
                    else
                    {
                        existingAssignment.IsActive = true;
                        await _context.SaveChangesAsync();
                        return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ã–ÄŸrenci derse baÅŸarÄ±yla tekrar kaydedildi."));
                    }
                }

                var studentCourse = new StudentCourse
                {
                    StudentId = dto.StudentId,
                    CourseId = dto.CourseId,
                    SemesterId = course.SemesterId,
                    Student = student,
                    Course = course,
                    EnrollmentDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    IsActive = true
                };

                _context.StudentCourses.Add(studentCourse);
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseStudentAssigned, GetCurrentUserId(),
                    $"Ã–ÄŸrenci derse atandÄ±: {student.FirstName} {student.LastName} â†’ {course.CourseName}",
                    HttpContext, entityType: "Course", entityId: dto.CourseId);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ã–ÄŸrenci derse baÅŸarÄ±yla kaydedildi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("unassign-student")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> UnassignStudentFromCourse([FromBody] AssignStudentToCourseDto dto)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }

                var course = await _context.Courses.FindAsync(dto.CourseId);
                if (course == null || !course.IsActive || course.DepartmentId != departmentId.Value)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders bulunamadÄ± veya yetkiniz yok."));
                }

                var enrollment = await _context.StudentCourses
                    .FirstOrDefaultAsync(sc => sc.StudentId == dto.StudentId && sc.CourseId == dto.CourseId && sc.IsActive);

                if (enrollment == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ã–ÄŸrenci bu derse kayÄ±tlÄ± deÄŸil."));
                }

                enrollment.IsActive = false;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseStudentAssigned, GetCurrentUserId(),
                    $"Ã–ÄŸrenci dersten Ã§Ä±karÄ±ldÄ±: StudentId={dto.StudentId} â†’ CourseId={dto.CourseId}",
                    HttpContext, entityType: "Course", entityId: dto.CourseId);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ã–ÄŸrenci dersten baÅŸarÄ±yla Ã§Ä±karÄ±ldÄ±."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<CourseDto>>> UpdateCourse(int id, [FromBody] UpdateCourseDto updateDto)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }

                var course = await _context.Courses
                    .Include(c => c.SessionTemplates)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);

                if (course == null)
                {
                    return NotFound(ApiResponseDto<CourseDto>.ErrorResult("Ders bulunamadÄ± veya bu dersi gÃ¼ncelleme yetkiniz yok."));
                }

                var existingByCode = await _context.Courses
                    .AnyAsync(c => c.IsActive && c.DepartmentId == departmentId.Value &&
                                   c.SemesterId == course.SemesterId &&
                                   c.Id != id &&
                                   c.CourseCode.ToLower() == updateDto.CourseCode.Trim().ToLower());
                if (existingByCode)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        $"'{updateDto.CourseCode}' ders kodu bu dÃ¶nemde zaten kullanÄ±lÄ±yor."));
                }

                var existingByName = await _context.Courses
                    .AnyAsync(c => c.IsActive && c.DepartmentId == departmentId.Value &&
                                   c.SemesterId == course.SemesterId &&
                                   c.Id != id &&
                                   c.CourseName.ToLower() == updateDto.CourseName.Trim().ToLower());
                if (existingByName)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        $"'{updateDto.CourseName}' ders adÄ± bu dÃ¶nemde zaten kullanÄ±lÄ±yor."));
                }

                if (updateDto.SessionTemplates == null || !updateDto.SessionTemplates.Any())
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("En az bir oturum ÅŸablonu eklemelisiniz."));
                }

                var hasTheoreticalSessions = updateDto.SessionTemplates.Any(st => st.SessionType == "Theoretical");
                var hasPracticalSessions = updateDto.SessionTemplates.Any(st => st.SessionType == "Practical");

                if ((updateDto.AbsenceLimits?.TheoreticalAbsenceLimit.HasValue == true ||
                     updateDto.AbsenceLimits?.TheoreticalAbsenceLimitPercentage.HasValue == true) &&
                    !hasTheoreticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Teorik devamsÄ±zlÄ±k limiti belirlemek iÃ§in en az bir teorik oturum ÅŸablonu eklemelisiniz."));
                }

                if ((updateDto.AbsenceLimits?.PracticalAbsenceLimit.HasValue == true ||
                     updateDto.AbsenceLimits?.PracticalAbsenceLimitPercentage.HasValue == true) &&
                    !hasPracticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Uygulama devamsÄ±zlÄ±k limiti belirlemek iÃ§in en az bir uygulama oturumu ÅŸablonu eklemelisiniz."));
                }

                var teacher = await _context.Users.FindAsync(updateDto.TeacherId);
                if (teacher == null || teacher.UserType != "Teacher" || teacher.DepartmentId != departmentId.Value)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("GeÃ§erli bir Ã¶ÄŸretmen seÃ§iniz veya seÃ§ilen Ã¶ÄŸretmen sizin bÃ¶lÃ¼mÃ¼nÃ¼zde deÄŸil."));
                }

                course.CourseName = updateDto.CourseName;
                course.CourseCode = updateDto.CourseCode;
                course.TeacherId = updateDto.TeacherId;
                course.Teacher = teacher;
                course.TheoreticalAbsenceLimit = updateDto.AbsenceLimits?.TheoreticalAbsenceLimit;
                course.PracticalAbsenceLimit = updateDto.AbsenceLimits?.PracticalAbsenceLimit;
                course.TheoreticalAbsenceLimitPercentage = updateDto.AbsenceLimits?.TheoreticalAbsenceLimitPercentage;
                course.PracticalAbsenceLimitPercentage = updateDto.AbsenceLimits?.PracticalAbsenceLimitPercentage;
                course.CourseType = DetermineCourseType(hasTheoreticalSessions, hasPracticalSessions);

                // Mevcut ÅŸablonlar soft-delete edilir (hard-delete YERINE) â€” eski
                // AttendanceSession.SessionTemplateId referanslarÄ± korunur, geÃ§miÅŸ
                // dÃ¶nem yoklama verisi yetim kalmaz.
                var existingTemplates = await _context.SessionTemplates
                    .Where(st => st.CourseId == course.Id)
                    .ToListAsync();
                foreach (var et in existingTemplates)
                {
                    et.IsActive = false;
                }

                var currentUserId = GetCurrentUserId();
                var creator = await _context.Users.FindAsync(currentUserId);

                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                foreach (var templateDto in updateDto.SessionTemplates)
                {
                    if (!TimeSpan.TryParse(templateDto.StartTime, out var startTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"GeÃ§ersiz baÅŸlangÄ±Ã§ zamanÄ±: {templateDto.StartTime}"));
                    }

                    if (!TimeSpan.TryParse(templateDto.EndTime, out var endTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"GeÃ§ersiz bitiÅŸ zamanÄ±: {templateDto.EndTime}"));
                    }

                    if (endTime <= startTime)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"BitiÅŸ zamanÄ± ({templateDto.EndTime}) baÅŸlangÄ±Ã§ zamanÄ±ndan ({templateDto.StartTime}) sonra olmalÄ±dÄ±r"));
                    }

                    var durationMinutes = (endTime - startTime).TotalMinutes;

                    if (durationMinutes < 30)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Oturum sÃ¼resi en az 30 dakika olmalÄ±dÄ±r (Åu anki: {durationMinutes:F0} dakika)"));
                    }

                    if (durationMinutes > 240)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Oturum sÃ¼resi en fazla 4 saat (240 dakika) olabilir (Åu anki: {durationMinutes:F0} dakika)"));
                    }
                }

                for (int i = 0; i < updateDto.SessionTemplates.Count; i++)
                {
                    var a = updateDto.SessionTemplates[i];
                    if (!TimeSpan.TryParse(a.StartTime, out var aStart) || !TimeSpan.TryParse(a.EndTime, out var aEnd))
                        continue;

                    for (int j = i + 1; j < updateDto.SessionTemplates.Count; j++)
                    {
                        var b = updateDto.SessionTemplates[j];
                        if (!TimeSpan.TryParse(b.StartTime, out var bStart) || !TimeSpan.TryParse(b.EndTime, out var bEnd))
                            continue;

                        if (a.DayOfWeek == b.DayOfWeek && aStart < bEnd && aEnd > bStart)
                        {
                            return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                                $"DERS-Ä°Ã‡Ä° Ã‡AKIÅMA: Oturum {i + 1} ({a.StartTime}-{a.EndTime}) ve " +
                                $"Oturum {j + 1} ({b.StartTime}-{b.EndTime}) aynÄ± gÃ¼nde Ã§akÄ±ÅŸÄ±yor."));
                        }
                    }
                }

                foreach (var templateDto in updateDto.SessionTemplates)
                {
                    var sessionClassroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == templateDto.ClassroomId && c.DepartmentId == departmentId.Value);
                    if (sessionClassroom == null)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"SÄ±nÄ±f ID {templateDto.ClassroomId} bulunamadÄ± veya bu sÄ±nÄ±fa eriÅŸim yetkiniz yok."));
                    }

                    if (!TimeSpan.TryParse(templateDto.StartTime, out var startTime) ||
                        !TimeSpan.TryParse(templateDto.EndTime, out var endTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"GeÃ§ersiz saat formatÄ±: {templateDto.StartTime} - {templateDto.EndTime}. Beklenen format: HH:mm"));
                    }

                    var teacherConflict = await conflictService.CheckTeacherConflictAsync(
                        updateDto.TeacherId, templateDto.DayOfWeek, startTime, endTime, course.SemesterId, course.Id);

                    if (teacherConflict.HasConflict)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Ã–ÄRETMEN Ã‡AKIÅMASI: {teacherConflict.Message}"));
                    }

                    var classroomConflict = await conflictService.CheckClassroomConflictAsync(
                        templateDto.ClassroomId, templateDto.DayOfWeek, startTime, endTime, course.SemesterId, course.Id);

                    if (classroomConflict.HasConflict)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"SINIF Ã‡AKIÅMASI: {classroomConflict.Message}"));
                    }

                    // Diff-merge: birebir eÅŸleÅŸen pasifleÅŸtirilmiÅŸ ÅŸablon varsa
                    // yeniden aktive et (duplike pasif kayÄ±t birikmesini Ã¶nler,
                    // deÄŸiÅŸmeyen ÅŸablonun Id'si ve AttendanceSession referanslarÄ± korunur).
                    var reusable = existingTemplates.FirstOrDefault(et =>
                        et.DayOfWeek == templateDto.DayOfWeek &&
                        et.StartTime == startTime &&
                        et.EndTime == endTime &&
                        et.ClassroomId == templateDto.ClassroomId &&
                        et.SessionType == templateDto.SessionType);

                    if (reusable != null)
                    {
                        reusable.IsActive = true;
                        continue;
                    }

                    var template = new SessionTemplate
                    {
                        CourseId = course.Id,
                        Course = course,
                        ClassroomId = templateDto.ClassroomId,
                        Classroom = sessionClassroom,
                        SessionType = templateDto.SessionType,
                        DayOfWeek = templateDto.DayOfWeek,
                        StartTime = startTime,
                        EndTime = endTime,
                        CreatedBy = currentUserId,
                        Creator = creator!
                    };

                    _context.SessionTemplates.Add(template);
                }

                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseUpdated, currentUserId,
                    $"Ders gÃ¼ncellendi: {course.CourseName} ({course.CourseCode})",
                    HttpContext, entityType: "Course", entityId: course.Id);

                return await GetCourse(course.Id);
            }
            catch (DbUpdateException ex) when (ex.InnerException is Microsoft.Data.SqlClient.SqlException sqlEx && sqlEx.Number == 2601)
            {
                return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("Bu ders kodu zaten kullanÄ±lÄ±yor."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPatch("{courseId}/unassign-teacher")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> UnassignTeacher(int courseId)
        {
            try
            {
                var course = await _context.Courses.FindAsync(courseId);
                if (course == null || !course.IsActive)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders bulunamadÄ±."));
                }

                course.TeacherId = null;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseUpdated, GetCurrentUserId(),
                    $"Ders Ã¶ÄŸretmenden Ã§Ä±karÄ±ldÄ±: CourseId={courseId}");

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ã–ÄŸretmen dersten Ã§Ä±karÄ±ldÄ±."));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatasÄ±"));
            }
        }


        [HttpGet("by-code/{courseCode}/semesters")]
        public async Task<ActionResult<ApiResponseDto<List<CourseSemesterPresenceDto>>>> GetSemestersForCode(string courseCode)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                var trimmed = (courseCode ?? string.Empty).Trim();
                if (string.IsNullOrEmpty(trimmed))
                {
                    return BadRequest(ApiResponseDto<List<CourseSemesterPresenceDto>>.ErrorResult("Ders kodu boÅŸ olamaz."));
                }

                var query = _context.Courses
                    .Include(c => c.Semester)
                    .Where(c => c.CourseCode.ToLower() == trimmed.ToLower() && c.IsActive);

                if (departmentId.HasValue)
                {
                    query = query.Where(c => c.DepartmentId == departmentId.Value);
                }

                var presence = await query
                    .Select(c => new CourseSemesterPresenceDto
                    {
                        CourseId = c.Id,
                        SemesterId = c.SemesterId,
                        SemesterName = c.Semester != null ? c.Semester.Name : string.Empty,
                        SemesterCode = c.Semester != null ? c.Semester.SemesterCode : string.Empty,
                        IsActive = c.IsActive
                    })
                    .ToListAsync();

                return Ok(ApiResponseDto<List<CourseSemesterPresenceDto>>.SuccessResult(presence));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "GetSemestersForCode hatasÄ±");
                return StatusCode(500, ApiResponseDto<List<CourseSemesterPresenceDto>>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("{id}/copy-to-semester")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<CourseDto>>> CopyToSemester(int id, [FromBody] CopyCourseToSemesterDto dto)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }
                var currentUserId = GetCurrentUserId();

                var source = await _context.Courses
                    .Include(c => c.SessionTemplates.Where(s => s.IsActive))
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);
                if (source == null)
                {
                    return NotFound(ApiResponseDto<CourseDto>.ErrorResult("Kaynak ders bulunamadÄ±."));
                }

                if (source.SemesterId == dto.TargetSemesterId)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("Hedef dÃ¶nem kaynak ile aynÄ±."));
                }

                var targetSemester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.Id == dto.TargetSemesterId && s.IsActive);
                if (targetSemester == null)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("GeÃ§erli bir hedef dÃ¶nem seÃ§iniz."));
                }
                if (targetSemester.DepartmentId != departmentId.Value)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("Hedef dÃ¶nem sizin bÃ¶lÃ¼mÃ¼nÃ¼ze ait deÄŸil."));
                }

                var collision = await _context.Courses.AnyAsync(c =>
                    c.IsActive &&
                    c.SemesterId == dto.TargetSemesterId &&
                    c.CourseCode.ToLower() == source.CourseCode.ToLower());
                if (collision)
                {
                    return Conflict(ApiResponseDto<CourseDto>.ErrorResult("Bu ders kodu hedef dÃ¶nemde zaten mevcut."));
                }

                var newCourse = new Course
                {
                    CourseName = source.CourseName,
                    CourseCode = source.CourseCode,
                    TeacherId = source.TeacherId,
                    DepartmentId = source.DepartmentId,
                    SemesterId = dto.TargetSemesterId,
                    CopiedFromCourseId = source.Id,
                    CourseType = source.CourseType,
                    TheoreticalAbsenceLimit = source.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = source.PracticalAbsenceLimit,
                    TheoreticalAbsenceLimitPercentage = source.TheoreticalAbsenceLimitPercentage,
                    PracticalAbsenceLimitPercentage = source.PracticalAbsenceLimitPercentage,
                    CreatedBy = currentUserId,
                    IsActive = true,
                    CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now
                };
                _context.Courses.Add(newCourse);

                foreach (var st in source.SessionTemplates.Where(s => s.IsActive))
                {
                    _context.SessionTemplates.Add(new SessionTemplate
                    {
                        Course = newCourse,
                        ClassroomId = st.ClassroomId,
                        SessionType = st.SessionType,
                        DayOfWeek = st.DayOfWeek,
                        StartTime = st.StartTime,
                        EndTime = st.EndTime,
                        IsActive = true,
                        CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                        CreatedBy = currentUserId
                    });
                }

                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseCreated, currentUserId,
                    $"Ders kopyalandÄ±: {source.CourseCode} â†’ {targetSemester.Name} (kaynak Course #{source.Id})",
                    HttpContext, entityType: "Course", entityId: newCourse.Id);

                return await GetCourse(newCourse.Id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "CopyToSemester hatasÄ±");
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteCourse(int id)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }

                var course = await _context.Courses
                    .Include(c => c.StudentCourses)
                    .Include(c => c.SessionTemplates)
                    .Include(c => c.SingleSessions)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);

                if (course == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders bulunamadÄ± veya bu dersi silme yetkiniz yok."));
                }

                course.IsActive = false;

                foreach (var studentCourse in course.StudentCourses)
                {
                    studentCourse.IsActive = false;
                }

                foreach (var template in course.SessionTemplates)
                {
                    template.IsActive = false;
                }

                foreach (var singleSession in course.SingleSessions)
                {
                    singleSession.IsActive = false;
                }

                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseDeleted, GetCurrentUserId(),
                    $"Ders silindi: {course.CourseName} ({course.CourseCode})",
                    HttpContext, entityType: "Course", entityId: course.Id);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ders baÅŸarÄ±yla kaldÄ±rÄ±ldÄ±."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("{id}/assign-from-excel")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<BulkAssignResultDto>>> AssignFromExcel(int id, IFormFile file)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }

                if (file == null || file.Length == 0)
                {
                    return BadRequest(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Dosya gÃ¶nderilmedi veya boÅŸ."));
                }

                const long maxFileSize = 10 * 1024 * 1024;
                if (file.Length > maxFileSize)
                {
                    return BadRequest(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Dosya Ã§ok bÃ¼yÃ¼k. Maksimum 10 MB."));
                }

                var course = await _context.Courses.FirstOrDefaultAsync(c => c.Id == id && c.DepartmentId == departmentId.Value);
                if (course == null || !course.IsActive)
                {
                    return NotFound(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Ders bulunamadÄ± veya bu derse eriÅŸim yetkiniz yok."));
                }

                using var stream = file.OpenReadStream();
                using var package = new ExcelPackage(stream);
                var worksheet = package.Workbook.Worksheets.FirstOrDefault();
                if (worksheet == null)
                {
                    return BadRequest(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Excel iÃ§inde sayfa bulunamadÄ±."));
                }

                var result = new BulkAssignResultDto();
                var startRow = worksheet.Dimension.Start.Row;
                var endRow = worksheet.Dimension.End.Row;
                var startCol = worksheet.Dimension.Start.Column;
                var endCol = worksheet.Dimension.End.Column;

                var headerRow = startRow;
                var colMap = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
                for (int col = startCol; col <= endCol; col++)
                {
                    var header = worksheet.Cells[headerRow, col].Text?.Trim();
                    if (string.IsNullOrEmpty(header)) continue;
                    colMap[header] = col;
                }

                int? GetCol(params string[] names)
                {
                    foreach (var name in names)
                    {
                        if (colMap.TryGetValue(name, out var idx)) return idx;
                    }
                    return null;
                }

                var studentNumberCol = GetCol("StudentNumber", "Student Number", "Ã–ÄŸrenciNo", "OgrenciNo", "StudentNo", "studentnumber");
                var emailCol = GetCol("Email", "Eposta", "EmailAddress", "email");
                var firstNameCol = GetCol("FirstName", "First Name", "Ad", "Ä°sim", "Name");
                var lastNameCol = GetCol("LastName", "Last Name", "Soyad", "SoyadÄ±", "Surname");
                if (studentNumberCol == null && startCol <= endCol) studentNumberCol = startCol;
                if (firstNameCol == null && startCol + 1 <= endCol) firstNameCol = startCol + 1;
                if (lastNameCol == null && startCol + 2 <= endCol) lastNameCol = startCol + 2;
                if (emailCol == null && startCol + 3 <= endCol) emailCol = startCol + 3;
                var dataStartRow = startRow;
                if (colMap.Count > 0) dataStartRow = startRow + 1;

                const int maxRows = 5000;
                var rowCount = endRow - dataStartRow + 1;
                if (rowCount > maxRows)
                {
                    return BadRequest(ApiResponseDto<BulkAssignResultDto>.ErrorResult($"SatÄ±r sayÄ±sÄ± Ã§ok fazla. Maksimum {maxRows} satÄ±r."));
                }

                for (int row = dataStartRow; row <= endRow; row++)
                {
                    result.TotalRows++;
                    string? studentNumber = null;
                    string? email = null;
                    string? firstName = null;
                    string? lastName = null;

                    if (studentNumberCol.HasValue)
                        studentNumber = worksheet.Cells[row, studentNumberCol.Value].Text?.Trim();

                    if (emailCol.HasValue)
                        email = worksheet.Cells[row, emailCol.Value].Text?.Trim();
                    if (firstNameCol.HasValue)
                        firstName = worksheet.Cells[row, firstNameCol.Value].Text?.Trim();
                    if (lastNameCol.HasValue)
                        lastName = worksheet.Cells[row, lastNameCol.Value].Text?.Trim();

                    if (string.IsNullOrEmpty(studentNumber) && string.IsNullOrEmpty(email))
                    {
                        result.FailedRows.Add(new FailedRowDto
                        {
                            Row = row,
                            StudentNumber = studentNumber,
                            Email = email,
                            FirstName = firstName,
                            LastName = lastName,
                            Reason = "Ã–ÄŸrenci numarasÄ± veya email gerekli"
                        });
                        continue;
                    }

                    User? user = null;
                    if (!string.IsNullOrEmpty(studentNumber))
                    {
                        user = await _context.Users.FirstOrDefaultAsync(u => u.StudentNumber == studentNumber && u.IsActive);
                    }
                    if (user == null && !string.IsNullOrEmpty(email))
                    {
                        user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower() && u.IsActive);
                    }

                    if (user == null)
                    {
                        result.FailedRows.Add(new FailedRowDto { Row = row, StudentNumber = studentNumber, Email = email, Reason = "KullanÄ±cÄ± bulunamadÄ±" });
                        continue;
                    }

                    if (user.UserType != "Student" || user.DepartmentId != departmentId.Value)
                    {
                        result.FailedRows.Add(new FailedRowDto { Row = row, StudentNumber = studentNumber, Email = email, Reason = "KullanÄ±cÄ± Ã¶ÄŸrenci deÄŸil veya farklÄ± bir bÃ¶lÃ¼mde" });
                        continue;
                    }

                    var sc = await _context.StudentCourses.FirstOrDefaultAsync(x => x.StudentId == user.Id && x.CourseId == id);
                    if (sc != null)
                    {
                        if (sc.IsActive)
                        {
                            result.AlreadyAssigned++;
                        }
                        else
                        {
                            sc.IsActive = true;
                            result.Reactivated++;
                        }
                    }
                    else
                    {
                        var newSc = new StudentCourse
                        {
                            StudentId = user.Id,
                            CourseId = id,
                            SemesterId = course.SemesterId,
                            EnrollmentDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                            IsActive = true,
                            Student = user,
                            Course = course
                        };
                        _context.StudentCourses.Add(newSc);
                        result.Assigned++;
                    }
                }

                result.SuccessCount = result.Assigned + result.Reactivated;
                result.FailCount = result.FailedRows.Count;

                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseStudentsExcelImported, GetCurrentUserId(),
                    $"Excel'den Ã¶ÄŸrenci aktarÄ±ldÄ±: {result.Assigned} atandÄ±, {result.Reactivated} yeniden aktif - Ders ID: {id}",
                    HttpContext, entityType: "Course", entityId: id);

                return Ok(ApiResponseDto<BulkAssignResultDto>.SuccessResult(result, "Toplu Ã¶ÄŸrenci atama tamamlandÄ±."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<BulkAssignResultDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("{id}/single-session")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<SingleSessionDto>>> CreateSingleSession(
            int id, [FromBody] CreateSingleSessionDto createDto)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }

                var course = await _context.Courses
                    .Include(c => c.Teacher)
                    .Include(c => c.SessionTemplates)
                    .Include(c => c.SingleSessions)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);

                if (course == null)
                {
                    return NotFound(ApiResponseDto<SingleSessionDto>.ErrorResult("Ders bulunamadÄ± veya bu derse eriÅŸiminiz yok."));
                }

                var classroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == createDto.ClassroomId && c.DepartmentId == departmentId.Value);
                if (classroom == null)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"SÄ±nÄ±f ID {createDto.ClassroomId} bulunamadÄ± veya bu sÄ±nÄ±fa eriÅŸim yetkiniz yok."));
                }

                var currentUserId = GetCurrentUserId();
                var creator = await _context.Users.FindAsync(currentUserId);

                var sessionDate = DateTime.Parse(createDto.Date);
                var startTime = TimeSpan.Parse(createDto.StartTime);
                var endTime = TimeSpan.Parse(createDto.EndTime);

                if (endTime <= startTime)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        "BitiÅŸ saati baÅŸlangÄ±Ã§ saatinden sonra olmalÄ±dÄ±r."));
                }

                // Tek seferlik ders dÃ¶nem aralÄ±ÄŸÄ± iÃ§inde olmalÄ± â€” dÃ¶nem dÄ±ÅŸÄ± tarihli
                // oturum oluÅŸturulmasÄ± engellenir (SessionTemplate Ã¼retimindeki boundary
                // kontrolÃ¼yle tutarlÄ±).
                var courseSemester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.Id == course.SemesterId);
                if (courseSemester != null &&
                    (sessionDate.Date < courseSemester.StartDate.Date ||
                     sessionDate.Date > courseSemester.EndDate.Date))
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"Oturum tarihi dÃ¶nem aralÄ±ÄŸÄ± dÄ±ÅŸÄ±nda. " +
                        $"GeÃ§erli aralÄ±k: {courseSemester.StartDate:dd.MM.yyyy} - {courseSemester.EndDate:dd.MM.yyyy}"));
                }

                var startDateTimeLocal = sessionDate.Date.Add(startTime);
                var endDateTimeLocal = sessionDate.Date.Add(endTime);
                var startDateTime = _timeService.ToUtcTime(startDateTimeLocal);
                var endDateTime = _timeService.ToUtcTime(endDateTimeLocal);

                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                var effectiveTeacherId = (createDto.TeacherId ?? course.TeacherId) ?? 0;

                var teacherConflict = await conflictService.CheckSingleSessionTeacherConflictAsync(
                    effectiveTeacherId, startDateTime, endDateTime, course.SemesterId);

                if (teacherConflict.HasConflict)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"Ã–ÄRETMEN Ã‡AKIÅMASI: {teacherConflict.Message}"));
                }

                var classroomConflict = await conflictService.CheckSingleSessionClassroomConflictAsync(
                    createDto.ClassroomId, startDateTime, endDateTime, course.SemesterId);

                if (classroomConflict.HasConflict)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"SINIF Ã‡AKIÅMASI: {classroomConflict.Message}"));
                }

                var singleSession = new SingleSession
                {
                    CourseId = course.Id,
                    Course = course,
                    ClassroomId = createDto.ClassroomId,
                    Classroom = classroom,
                    SessionType = createDto.SessionType,
                    StartDateTime = startDateTime,
                    EndDateTime = endDateTime,
                    Notes = null,
                    TeacherId = createDto.TeacherId,
                    CreatedBy = currentUserId,
                    Creator = creator!
                };

                _context.SingleSessions.Add(singleSession);
                await _context.SaveChangesAsync();

                var result = new SingleSessionDto
                {
                    Id = singleSession.Id,
                    CourseId = singleSession.CourseId,
                    ClassroomId = singleSession.ClassroomId,
                    ClassroomName = classroom.Name,
                    BuildingName = classroom.BuildingName,
                    CourseName = course.CourseName,
                    CourseCode = course.CourseCode,
                    SessionType = singleSession.SessionType,
                    StartDateTime = _timeService.ToLocalTime(singleSession.StartDateTime),
                    EndDateTime = _timeService.ToLocalTime(singleSession.EndDateTime),
                    TeacherId = singleSession.TeacherId ?? course.TeacherId,
                    TeacherName = await _context.Users
                        .Where(u => u.Id == (singleSession.TeacherId ?? course.TeacherId))
                        .Select(u => u.FirstName + " " + u.LastName)
                        .FirstOrDefaultAsync(),
                    IsOneTime = singleSession.IsOneTime,
                    IsActive = singleSession.IsActive,
                    IsPast = _timeService.ToLocalTime(singleSession.EndDateTime) < _timeService.GetNow(),
                    IsCurrentlyActive = _timeService.ToLocalTime(singleSession.StartDateTime) <= _timeService.GetNow() && _timeService.ToLocalTime(singleSession.EndDateTime) >= _timeService.GetNow(),
                    IsUpcoming = _timeService.ToLocalTime(singleSession.StartDateTime) > _timeService.GetNow()
                };

                await _auditLogService.LogAsync(AuditActions.SingleSessionCreated, currentUserId,
                    $"Tek seferlik oturum oluÅŸturuldu: {course.CourseName} - {singleSession.StartDateTime:dd.MM.yyyy HH:mm}",
                    HttpContext, entityType: "SingleSession", entityId: singleSession.Id);

                await NotifySingleSessionAsync(
                    course.Id,
                    course.CourseCode,
                    singleSession.StartDateTime,
                    classroom.Name,
                    "ExtraSessionAdded",
                    "notifications.body.extraSessionAdded");

                return Ok(ApiResponseDto<SingleSessionDto>.SuccessResult(result, "Ek oturum baÅŸarÄ±yla oluÅŸturuldu."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<SingleSessionDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPut("single-sessions/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<SingleSessionDto>>> UpdateSingleSession(
            int id, [FromBody] UpdateSingleSessionDto updateDto)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }

                var singleSession = await _context.SingleSessions
                    .Include(ss => ss.Course)
                        .ThenInclude(c => c!.Teacher)
                    .FirstOrDefaultAsync(ss => ss.Id == id && ss.IsActive && ss.Course!.DepartmentId == departmentId.Value);

                if (singleSession == null)
                {
                    return NotFound(ApiResponseDto<SingleSessionDto>.ErrorResult("Tek seferlik oturum bulunamadÄ± veya bu oturuma eriÅŸiminiz yok."));
                }

                var classroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == updateDto.ClassroomId && c.DepartmentId == departmentId.Value);
                if (classroom == null)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"SÄ±nÄ±f ID {updateDto.ClassroomId} bulunamadÄ± veya bu sÄ±nÄ±fa eriÅŸim yetkiniz yok."));
                }

                var sessionDate = DateTime.Parse(updateDto.Date);
                var startTime = TimeSpan.Parse(updateDto.StartTime);
                var endTime = TimeSpan.Parse(updateDto.EndTime);

                var startDateTimeLocal = sessionDate.Date.Add(startTime);
                var endDateTimeLocal = sessionDate.Date.Add(endTime);
                var startDateTime = _timeService.ToUtcTime(startDateTimeLocal);
                var endDateTime = _timeService.ToUtcTime(endDateTimeLocal);

                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                var effectiveTeacherId = (updateDto.TeacherId ?? singleSession.TeacherId ?? singleSession.Course!.TeacherId) ?? 0;
                var teacherConflict = await conflictService.CheckSingleSessionTeacherConflictAsync(
                    effectiveTeacherId, startDateTime, endDateTime, singleSession.Course!.SemesterId, excludeSingleSessionId: id);

                if (teacherConflict.HasConflict)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"Ã–ÄRETMEN Ã‡AKIÅMASI: {teacherConflict.Message}"));
                }

                var classroomConflict = await conflictService.CheckSingleSessionClassroomConflictAsync(
                    updateDto.ClassroomId, startDateTime, endDateTime, singleSession.Course!.SemesterId, excludeSingleSessionId: id);

                if (classroomConflict.HasConflict)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"SINIF Ã‡AKIÅMASI: {classroomConflict.Message}"));
                }

                singleSession.SessionType = updateDto.SessionType;
                singleSession.ClassroomId = updateDto.ClassroomId;
                singleSession.Classroom = classroom;
                singleSession.StartDateTime = startDateTime;
                singleSession.EndDateTime = endDateTime;
                singleSession.Notes = updateDto.Notes;
                singleSession.TeacherId = updateDto.TeacherId;

                await _context.SaveChangesAsync();

                string? teacherName = null;
                if (singleSession.TeacherId.HasValue)
                {
                    var teacher = await _context.Users.FindAsync(singleSession.TeacherId.Value);
                    teacherName = teacher != null ? $"{teacher.FirstName} {teacher.LastName}" : null;
                }
                else
                {
                    var courseTeacher = await _context.Users.FindAsync(singleSession.Course!.TeacherId);
                    teacherName = courseTeacher != null ? $"{courseTeacher.FirstName} {courseTeacher.LastName}" : null;
                }

                var result = new SingleSessionDto
                {
                    Id = singleSession.Id,
                    CourseId = singleSession.CourseId,
                    ClassroomId = singleSession.ClassroomId,
                    ClassroomName = classroom.Name,
                    BuildingName = classroom.BuildingName,
                    CourseName = singleSession.Course!.CourseName,
                    CourseCode = singleSession.Course.CourseCode,
                    SessionType = singleSession.SessionType,
                    StartDateTime = _timeService.ToLocalTime(singleSession.StartDateTime),
                    EndDateTime = _timeService.ToLocalTime(singleSession.EndDateTime),
                    TeacherId = singleSession.TeacherId ?? singleSession.Course.TeacherId,
                    TeacherName = teacherName,
                    IsOneTime = singleSession.IsOneTime,
                    IsActive = singleSession.IsActive,
                    IsPast = _timeService.ToLocalTime(singleSession.EndDateTime) < _timeService.GetNow(),
                    IsCurrentlyActive = _timeService.ToLocalTime(singleSession.StartDateTime) <= _timeService.GetNow() && _timeService.ToLocalTime(singleSession.EndDateTime) >= _timeService.GetNow(),
                    IsUpcoming = _timeService.ToLocalTime(singleSession.StartDateTime) > _timeService.GetNow()
                };

                await _auditLogService.LogAsync(AuditActions.SingleSessionUpdated, GetCurrentUserId(),
                    $"Tek seferlik oturum gÃ¼ncellendi: {singleSession.Course!.CourseName} - {singleSession.StartDateTime:dd.MM.yyyy HH:mm}",
                    HttpContext, entityType: "SingleSession", entityId: singleSession.Id);

                await NotifySingleSessionAsync(
                    singleSession.CourseId,
                    singleSession.Course.CourseCode,
                    singleSession.StartDateTime,
                    classroom.Name,
                    "ExtraSessionChanged",
                    "notifications.body.extraSessionChanged");

                return Ok(ApiResponseDto<SingleSessionDto>.SuccessResult(result, "Tek seferlik oturum baÅŸarÄ±yla gÃ¼ncellendi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<SingleSessionDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpDelete("single-sessions/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteSingleSession(int id)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }

                var singleSession = await _context.SingleSessions
                    .Include(ss => ss.Course)
                    .FirstOrDefaultAsync(ss => ss.Id == id && ss.IsActive && ss.Course!.DepartmentId == departmentId.Value);

                if (singleSession == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Tek seferlik oturum bulunamadÄ± veya bu iÅŸlemi yapma yetkiniz yok."));
                }

                singleSession.IsActive = false;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.SingleSessionDeleted, GetCurrentUserId(),
                    $"Tek seferlik oturum silindi: ID {id}",
                    HttpContext, entityType: "SingleSession", entityId: id);

                await NotifySingleSessionAsync(
                    singleSession.CourseId,
                    singleSession.Course?.CourseCode ?? "",
                    singleSession.StartDateTime,
                    "",
                    "ExtraSessionRemoved",
                    "notifications.body.extraSessionRemoved");

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Tek seferlik oturum baÅŸarÄ±yla silindi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpDelete("session-templates/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteSessionTemplate(int id)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }

                var template = await _context.SessionTemplates
                    .Include(t => t.Course)
                    .FirstOrDefaultAsync(t => t.Id == id && t.Course.DepartmentId == departmentId.Value);

                if (template == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Oturum ÅŸablonu bulunamadÄ± veya bu iÅŸlemi yapma yetkiniz yok."));
                }

                template.IsActive = false;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.SessionTemplateDeleted, GetCurrentUserId(),
                    $"Oturum ÅŸablonu silindi: ID {id}",
                    HttpContext, entityType: "SessionTemplate", entityId: id);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Oturum ÅŸablonu baÅŸarÄ±yla silindi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        private string DetermineCourseType(bool hasTheoretical, bool hasPractical)
        {
            if (hasTheoretical && hasPractical) return "Both";
            if (hasTheoretical) return "Theoretical";
            if (hasPractical) return "Practical";
            return "Both";
        }

        private static string GetDayOfWeekName(int dayOfWeek)
        {
            return dayOfWeek switch
            {
                1 => "Pazartesi",
                2 => "SalÄ±",
                3 => "Ã‡arÅŸamba",
                4 => "PerÅŸembe",
                5 => "Cuma",
                6 => "Cumartesi",
                7 => "Pazar",
                _ => "Bilinmeyen"
            };
        }
    }
}
