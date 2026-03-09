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

        public CoursesController(ApplicationDbContext context, IAuditLogService auditLogService, ISystemTimeService timeService)
        {
            _context = context;
            _auditLogService = auditLogService;
            _timeService = timeService;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("Geçerli kullanıcı kimliği bulunamadı.");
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
            [FromQuery] string? search = null)
        {
            try
            {
                if (page < 1) page = 1;
                if (pageSize < 1 || pageSize > 100) pageSize = 20;

                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                // Base query for counting (no includes needed)
                IQueryable<Course> baseQuery = _context.Courses
                    .AsNoTracking()
                    .Where(c => c.IsActive);

                // Role-based filtering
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
                return StatusCode(500, ApiResponseDto<PaginatedResponseDto<CourseDto>>.ErrorResult("Sunucu hatası"));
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
                    .Include(c => c.Teacher)
                    .Include(c => c.Department)
                    .Include(c => c.StudentCourses.Where(sc => sc.IsActive))
                    .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                        .ThenInclude(st => st.Classroom)
                    .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                        .ThenInclude(ss => ss.Classroom)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive);

                if (course == null)
                {
                    return NotFound(ApiResponseDto<CourseDto>.ErrorResult("Ders bulunamadı."));
                }

                // Authorization check
                if (userRole == "Admin" && (!departmentId.HasValue || course.DepartmentId != departmentId.Value))
                {
                    return Forbid("Bu dersi görüntüleme yetkiniz yok.");
                }
                else if (userRole == "Teacher" && course.TeacherId != currentUserId)
                {
                    return Forbid("Bu dersi görüntüleme yetkiniz yok.");
                }
                else if (userRole == "Student")
                {
                    var isEnrolled = await _context.StudentCourses
                        .AnyAsync(sc => sc.StudentId == currentUserId && sc.CourseId == id && sc.IsActive);
                    if (!isEnrolled)
                    {
                        return Forbid("Bu dersi görüntüleme yetkiniz yok. Kayıtlı değilsiniz.");
                    }
                }
                // Admin için ekstra kontrol yok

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
                    StudentCount = course.StudentCourses.Count(sc => sc.IsActive),
                    TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = course.PracticalAbsenceLimit,
                    TheoreticalAbsenceLimitPercentage = course.TheoreticalAbsenceLimitPercentage,
                    PracticalAbsenceLimitPercentage = course.PracticalAbsenceLimitPercentage,
                    IsActive = course.IsActive,
                    CreatedDate = course.CreatedDate,
                    TotalSessionCount = course.SessionTemplates.Count(st => st.IsActive),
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

                return Ok(ApiResponseDto<CourseDto>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("teacher/{teacherId}")]
        public async Task<ActionResult<ApiResponseDto<List<CourseDto>>>> GetTeacherCourses(int teacherId)
        {
            try
            {
                // Ek yetkilendirme: Sadece ilgili öğretmen, bölüm danışmanı veya admin görebilir.
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                if (userRole == "Teacher" && currentUserId != teacherId)
                {
                    return Forbid("Sadece kendi derslerinizi görüntüleyebilirsiniz.");
                }

                IQueryable<Course> query = _context.Courses
                    .Where(c => c.TeacherId == teacherId && c.IsActive);

                if (userRole == "Admin" && departmentId.HasValue)
                {
                    // Danışman, sadece kendi bölümündeki öğretmenlerin derslerini görebilir.
                    var teacherInDepartment = await _context.Users
                        .AnyAsync(u => u.Id == teacherId && u.DepartmentId == departmentId.Value);

                    if (!teacherInDepartment)
                    {
                        return Forbid("Bu öğretmenin derslerini görüntüleme yetkiniz yok.");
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

                    // Build schedule summary
                    var scheduleSummary = "";
                    if (templates.Count > 0)
                    {
                        var dayNames = new[] { "Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt" };
                        var grouped = templates
                            .GroupBy(t => t.DayOfWeek)
                            .OrderBy(g => g.Key == 0 ? 7 : g.Key); // Sunday last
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
                    };
                }).ToList();

                return Ok(ApiResponseDto<List<CourseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<CourseDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("student/{studentId}")]
        public async Task<ActionResult<ApiResponseDto<List<CourseDto>>>> GetStudentCourses(int studentId)
        {
            try
            {
                // Yetkilendirme: Sadece ilgili öğrenci, bölüm danışmanı veya admin görebilir.
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                if (userRole == "Student" && currentUserId != studentId)
                {
                    return Forbid("Sadece kendi kayıtlı olduğunuz dersleri görüntüleyebilirsiniz.");
                }

                IQueryable<StudentCourse> studentCourseQuery = _context.StudentCourses
                    .Where(sc => sc.StudentId == studentId && sc.IsActive && sc.Course.IsActive);

                if (userRole == "Admin" && departmentId.HasValue)
                {
                    // Danışman, sadece kendi bölümündeki öğrencilerin derslerini görebilir.
                    var studentInDepartment = await _context.Users
                        .AnyAsync(u => u.Id == studentId && u.DepartmentId == departmentId.Value);

                    if (!studentInDepartment)
                    {
                        return Forbid("Bu öğrencinin derslerini görüntüleme yetkiniz yok.");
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

                    // Build schedule summary
                    var scheduleSummary = "";
                    if (templates.Count > 0)
                    {
                        var dayNames = new[] { "Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt" };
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
                return StatusCode(500, ApiResponseDto<List<CourseDto>>.ErrorResult("Sunucu hatası"));
            }
        }
        /// <summary>
        /// Belirli bir derse kayıtlı öğrencileri getirir
        /// </summary>
        /// <param name="courseId">Ders ID</param>
        /// <returns>Derse kayıtlı öğrencilerin listesi</returns>
        [HttpGet("{courseId}/students")]
        [Authorize(Roles = "Admin,Teacher,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentDto>>>> GetCourseStudents(int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                // Dersi kontrol et
                var course = await _context.Courses
                    .Include(c => c.Department)
                    .FirstOrDefaultAsync(c => c.Id == courseId && c.IsActive);

                if (course == null)
                {
                    return NotFound(ApiResponseDto<List<StudentDto>>.ErrorResult("Ders bulunamadı"));
                }

                // Admin için bölüm kontrolü
                if (userRole == "Admin" && departmentId.HasValue)
                {
                    if (course.DepartmentId != departmentId.Value)
                    {
                        return Forbid("Bu dersin öğrencilerini görüntüleme yetkiniz yok.");
                    }
                }

                // Teacher için kendi dersi mi kontrolü
                if (userRole == "Teacher" && course.TeacherId != currentUserId)
                {
                    return Forbid("Sadece kendi derslerinizin öğrencilerini görüntüleyebilirsiniz.");
                }

                // Derse kayıtlı öğrencileri getir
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
                        EnrolledCourseCount = _context.StudentCourses.Count(scc => scc.StudentId == sc.StudentId && scc.IsActive)
                    })
                    .OrderBy(s => s.StudentNumber)
                    .ToListAsync();

                return Ok(ApiResponseDto<List<StudentDto>>.SuccessResult(students));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<StudentDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        // =================================================================
        // Ayrıca, toplu öğrenci atama için yeni endpoint (opsiyonel ama performans için önerilir)
        // =================================================================

        /// <summary>
        /// Birden fazla öğrenciyi aynı anda derse atar
        /// </summary>
        [HttpPost("bulk-assign-students")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<BulkAssignResultDto>>> BulkAssignStudents([FromBody] BulkAssignStudentsDto dto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var departmentId = GetCurrentUserDepartmentId();

                // Dersi kontrol et
                var course = await _context.Courses
                    .FirstOrDefaultAsync(c => c.Id == dto.CourseId && c.IsActive);

                if (course == null)
                {
                    return NotFound(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Ders bulunamadı"));
                }

                // Bölüm kontrolü
                if (departmentId.HasValue && course.DepartmentId != departmentId.Value)
                {
                    return Forbid("Bu derse öğrenci atama yetkiniz yok.");
                }

                var result = new BulkAssignResultDto
                {
                    TotalRows = dto.StudentIds.Count
                };

                foreach (var studentId in dto.StudentIds)
                {
                    try
                    {
                        // Öğrenciyi kontrol et
                        var student = await _context.Users.FindAsync(studentId);

                        if (student == null || student.UserType != "Student")
                        {
                            result.FailedRows.Add(new FailedRowDto
                            {
                                Row = dto.StudentIds.IndexOf(studentId) + 1,
                                Reason = "Öğrenci bulunamadı veya geçersiz kullanıcı tipi"
                            });
                            continue;
                        }

                        // Bölüm kontrolü
                        if (departmentId.HasValue && student.DepartmentId != departmentId.Value)
                        {
                            result.FailedRows.Add(new FailedRowDto
                            {
                                Row = dto.StudentIds.IndexOf(studentId) + 1,
                                StudentNumber = student.StudentNumber,
                                FirstName = student.FirstName,
                                LastName = student.LastName,
                                Reason = "Öğrenci farklı bir bölümde"
                            });
                            continue;
                        }

                        // Mevcut atama kontrolü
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
                                Student = student,
                                Course = course,
                                EnrollmentDate = DateTime.UtcNow,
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
                    $"Toplu öğrenci ataması: {result.Assigned} atandı, {result.Reactivated} yeniden aktif - Ders ID: {dto.CourseId}",
                    HttpContext, entityType: "Course", entityId: dto.CourseId);

                return Ok(ApiResponseDto<BulkAssignResultDto>.SuccessResult(result,
                    $"{result.Assigned} öğrenci atandı, {result.Reactivated} yeniden aktifleştirildi"));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<BulkAssignResultDto>.ErrorResult("Sunucu hatası"));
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
                    return Forbid("Danışman kullanıcısının bölüm bilgisi bulunamadı.");
                }

                // Admin'in bölümü otomatik olarak kullanılır - frontend'den departmentId gönderilmesine gerek yok

                // Validate session templates
                if (createDto.SessionTemplates == null || !createDto.SessionTemplates.Any())
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("En az bir oturum şablonu eklemelisiniz."));
                }

                var hasTheoreticalSessions = createDto.SessionTemplates.Any(st => st.SessionType == "Theoretical");
                var hasPracticalSessions = createDto.SessionTemplates.Any(st => st.SessionType == "Practical");

                // Devamsızlık limiti validasyonu - Teorik
                if ((createDto.AbsenceLimits?.TheoreticalAbsenceLimit.HasValue == true ||
                     createDto.AbsenceLimits?.TheoreticalAbsenceLimitPercentage.HasValue == true) &&
                    !hasTheoreticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Teorik devamsızlık limiti belirlemek için en az bir teorik oturum şablonu eklemelisiniz."));
                }

                // Devamsızlık limiti validasyonu - Uygulama
                if ((createDto.AbsenceLimits?.PracticalAbsenceLimit.HasValue == true ||
                     createDto.AbsenceLimits?.PracticalAbsenceLimitPercentage.HasValue == true) &&
                    !hasPracticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Uygulama devamsızlık limiti belirlemek için en az bir uygulama oturumu şablonu eklemelisiniz."));
                }

                // Ders kodu ve adı benzersizlik kontrolü
                var existingByCode = await _context.Courses
                    .AnyAsync(c => c.IsActive &&
                                   c.CourseCode.ToLower() == createDto.CourseCode.Trim().ToLower());
                if (existingByCode)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        $"'{createDto.CourseCode}' ders kodu ile zaten aktif bir ders mevcut."));
                }

                var existingByName = await _context.Courses
                    .AnyAsync(c => c.IsActive && c.DepartmentId == departmentId.Value &&
                                   c.CourseName.ToLower() == createDto.CourseName.Trim().ToLower());
                if (existingByName)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        $"'{createDto.CourseName}' ders adı ile zaten aktif bir ders mevcut."));
                }

                // Validate entities
                var teacher = await _context.Users.FindAsync(createDto.TeacherId);
                // Öğretmen kontrolü: Öğretmen var mı ve ilgili bölüme ait mi?
                if (teacher == null || teacher.UserType != "Teacher" || teacher.DepartmentId != departmentId.Value)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("Geçerli bir öğretmen seçiniz veya seçilen öğretmen sizin bölümünüzde değil."));
                }

                var creator = await _context.Users.FindAsync(currentUserId);
                if (creator == null)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("Kullanıcı bulunamadı."));
                }

                var department = await _context.Departments.FindAsync(departmentId.Value);
                if (department == null)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("Bölüm bulunamadı."));
                }

                // Create course
                var course = new Course
                {
                    CourseName = createDto.CourseName,
                    CourseCode = createDto.CourseCode,
                    TeacherId = createDto.TeacherId,
                    Teacher = teacher,
                    DepartmentId = departmentId.Value,
                    Department = department,
                    TheoreticalAbsenceLimit = createDto.AbsenceLimits?.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = createDto.AbsenceLimits?.PracticalAbsenceLimit,
                    TheoreticalAbsenceLimitPercentage = createDto.AbsenceLimits?.TheoreticalAbsenceLimitPercentage,
                    PracticalAbsenceLimitPercentage = createDto.AbsenceLimits?.PracticalAbsenceLimitPercentage,
                    CourseType = DetermineCourseType(hasTheoreticalSessions, hasPracticalSessions),
                    CreatedBy = currentUserId,
                    Creator = creator
                };

                _context.Courses.Add(course);

                // ÇAKIŞMA KONTROLÜ ve Session Template Oluşturma
                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                // Oturum zaman validasyonu
                foreach (var templateDto in createDto.SessionTemplates)
                {
                    if (!TimeSpan.TryParse(templateDto.StartTime, out var startTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Geçersiz başlangıç zamanı: {templateDto.StartTime}"));
                    }

                    if (!TimeSpan.TryParse(templateDto.EndTime, out var endTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Geçersiz bitiş zamanı: {templateDto.EndTime}"));
                    }

                    if (endTime <= startTime)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Bitiş zamanı ({templateDto.EndTime}) başlangıç zamanından ({templateDto.StartTime}) sonra olmalıdır"));
                    }

                    var durationMinutes = (endTime - startTime).TotalMinutes;

                    if (durationMinutes < 30)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Oturum süresi en az 30 dakika olmalıdır (Şu anki: {durationMinutes:F0} dakika)"));
                    }

                    if (durationMinutes > 240)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Oturum süresi en fazla 4 saat (240 dakika) olabilir (Şu anki: {durationMinutes:F0} dakika)"));
                    }
                }

                // Ders-içi çakışma kontrolü (aynı dersin oturumları arası)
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
                                $"DERS-İÇİ ÇAKIŞMA: Oturum {i + 1} ({a.StartTime}-{a.EndTime}) ve " +
                                $"Oturum {j + 1} ({b.StartTime}-{b.EndTime}) aynı günde çakışıyor."));
                        }
                    }
                }

                foreach (var templateDto in createDto.SessionTemplates)
                {
                    // Sınıf kontrolü: Sınıf var mı ve ilgili bölüme ait mi?
                    var classroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == templateDto.ClassroomId && c.DepartmentId == departmentId.Value);
                    if (classroom == null)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Sınıf ID {templateDto.ClassroomId} bulunamadı veya bu sınıfa erişim yetkiniz yok."));
                    }

                    if (!TimeSpan.TryParse(templateDto.StartTime, out var startTime) ||
                        !TimeSpan.TryParse(templateDto.EndTime, out var endTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Geçersiz saat formatı: {templateDto.StartTime} - {templateDto.EndTime}. Beklenen format: HH:mm"));
                    }

                    // Öğretmen çakışma kontrolü (diğer derslerle)
                    var teacherConflict = await conflictService.CheckTeacherConflictAsync(
                        createDto.TeacherId, templateDto.DayOfWeek, startTime, endTime);

                    if (teacherConflict.HasConflict)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"ÖĞRETMEN ÇAKIŞMASI: {teacherConflict.Message}"));
                    }

                    // Sınıf çakışma kontrolü (diğer derslerle)
                    var classroomConflict = await conflictService.CheckClassroomConflictAsync(
                        templateDto.ClassroomId, templateDto.DayOfWeek, startTime, endTime);

                    if (classroomConflict.HasConflict)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"SINIF ÇAKIŞMASI: {classroomConflict.Message}"));
                    }

                    // Çakışma yoksa oturumu oluştur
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

                // Mevcut dönem varsa dersi otomatik olarak döneme bağla
                var currentSemester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.IsCurrent);
                if (currentSemester != null)
                {
                    _context.CourseSemesters.Add(new CourseSemester
                    {
                        Course = course,
                        SemesterId = currentSemester.Id,
                        IsActive = true,
                        AssignedDate = DateTime.UtcNow
                    });
                }

                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseCreated, currentUserId,
                    $"Ders oluşturuldu: {course.CourseName} ({course.CourseCode})",
                    HttpContext, entityType: "Course", entityId: course.Id);

                return await GetCourse(course.Id);
            }
            catch (DbUpdateException ex) when (ex.InnerException is Microsoft.Data.SqlClient.SqlException sqlEx && sqlEx.Number == 2601)
            {
                return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("Bu ders kodu zaten kullanılıyor."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatası"));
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
                    return Forbid("Danışman kullanıcısının bölüm bilgisi bulunamadı.");
                }

                var course = await _context.Courses.FindAsync(dto.CourseId);
                // Ders kontrolü: Ders var mı, aktif mi ve ilgili bölüme ait mi?
                if (course == null || !course.IsActive || course.DepartmentId != departmentId.Value)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders bulunamadı veya bu derse öğrenci atama yetkiniz yok."));
                }

                var student = await _context.Users.FindAsync(dto.StudentId);
                // Öğrenci kontrolü: Öğrenci var mı, öğrenci tipi doğru mu ve ilgili bölüme ait mi?
                if (student == null || student.UserType != "Student" || student.DepartmentId != departmentId.Value)
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult("Geçerli bir öğrenci seçilmedi veya öğrenci sizin bölümünüzde değil."));
                }

                var existingAssignment = await _context.StudentCourses
                    .FirstOrDefaultAsync(sc => sc.StudentId == dto.StudentId && sc.CourseId == dto.CourseId);

                if (existingAssignment != null)
                {
                    if (existingAssignment.IsActive)
                    {
                        return BadRequest(ApiResponseDto<bool>.ErrorResult("Öğrenci zaten bu derse kayıtlı."));
                    }
                    else
                    {
                        existingAssignment.IsActive = true;
                        // İlişkili Student ve Course nesnelerini tekrar yüklemeye gerek yok, sadece IsActive'i güncelledik.
                        await _context.SaveChangesAsync();
                        return Ok(ApiResponseDto<bool>.SuccessResult(true, "Öğrenci derse başarıyla tekrar kaydedildi."));
                    }
                }

                // Yeni kayıt
                // ✅ FIX: Use DateTime.UtcNow for timezone safety
                var studentCourse = new StudentCourse
                {
                    StudentId = dto.StudentId,
                    CourseId = dto.CourseId,
                    Student = student, // Yüklü öğrenci nesnesini kullan
                    Course = course, // Yüklü ders nesnesini kullan
                    EnrollmentDate = DateTime.UtcNow,
                    IsActive = true
                };

                _context.StudentCourses.Add(studentCourse);
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseStudentAssigned, GetCurrentUserId(),
                    $"Öğrenci derse atandı: {student.FirstName} {student.LastName} → {course.CourseName}",
                    HttpContext, entityType: "Course", entityId: dto.CourseId);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Öğrenci derse başarıyla kaydedildi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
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
                    return Forbid("Danışman kullanıcısının bölüm bilgisi bulunamadı.");
                }

                var course = await _context.Courses.FindAsync(dto.CourseId);
                if (course == null || !course.IsActive || course.DepartmentId != departmentId.Value)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders bulunamadı veya yetkiniz yok."));
                }

                var enrollment = await _context.StudentCourses
                    .FirstOrDefaultAsync(sc => sc.StudentId == dto.StudentId && sc.CourseId == dto.CourseId && sc.IsActive);

                if (enrollment == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Öğrenci bu derse kayıtlı değil."));
                }

                enrollment.IsActive = false;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseStudentAssigned, GetCurrentUserId(),
                    $"Öğrenci dersten çıkarıldı: StudentId={dto.StudentId} → CourseId={dto.CourseId}",
                    HttpContext, entityType: "Course", entityId: dto.CourseId);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Öğrenci dersten başarıyla çıkarıldı."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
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
                    return Forbid("Danışman kullanıcısının bölüm bilgisi bulunamadı.");
                }

                var course = await _context.Courses
                    .Include(c => c.SessionTemplates)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);

                // Ders kontrolü: Ders var mı, aktif mi ve ilgili bölüme ait mi?
                if (course == null)
                {
                    return NotFound(ApiResponseDto<CourseDto>.ErrorResult("Ders bulunamadı veya bu dersi güncelleme yetkiniz yok."));
                }

                // Ders kodu ve adı benzersizlik kontrolü (kendi dışında)
                var existingByCode = await _context.Courses
                    .AnyAsync(c => c.IsActive && c.DepartmentId == departmentId.Value &&
                                   c.Id != id &&
                                   c.CourseCode.ToLower() == updateDto.CourseCode.Trim().ToLower());
                if (existingByCode)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        $"'{updateDto.CourseCode}' ders kodu ile zaten aktif bir ders mevcut."));
                }

                var existingByName = await _context.Courses
                    .AnyAsync(c => c.IsActive && c.DepartmentId == departmentId.Value &&
                                   c.Id != id &&
                                   c.CourseName.ToLower() == updateDto.CourseName.Trim().ToLower());
                if (existingByName)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        $"'{updateDto.CourseName}' ders adı ile zaten aktif bir ders mevcut."));
                }

                if (updateDto.SessionTemplates == null || !updateDto.SessionTemplates.Any())
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("En az bir oturum şablonu eklemelisiniz."));
                }

                // Validate session type vs absence limits
                var hasTheoreticalSessions = updateDto.SessionTemplates.Any(st => st.SessionType == "Theoretical");
                var hasPracticalSessions = updateDto.SessionTemplates.Any(st => st.SessionType == "Practical");

                // Devamsızlık limiti validasyonu - Teorik
                if ((updateDto.AbsenceLimits?.TheoreticalAbsenceLimit.HasValue == true ||
                     updateDto.AbsenceLimits?.TheoreticalAbsenceLimitPercentage.HasValue == true) &&
                    !hasTheoreticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Teorik devamsızlık limiti belirlemek için en az bir teorik oturum şablonu eklemelisiniz."));
                }

                // Devamsızlık limiti validasyonu - Uygulama
                if ((updateDto.AbsenceLimits?.PracticalAbsenceLimit.HasValue == true ||
                     updateDto.AbsenceLimits?.PracticalAbsenceLimitPercentage.HasValue == true) &&
                    !hasPracticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Uygulama devamsızlık limiti belirlemek için en az bir uygulama oturumu şablonu eklemelisiniz."));
                }

                // Validate teacher
                var teacher = await _context.Users.FindAsync(updateDto.TeacherId);
                // Öğretmen kontrolü: Öğretmen var mı, tipi doğru mu ve ilgili bölüme ait mi?
                if (teacher == null || teacher.UserType != "Teacher" || teacher.DepartmentId != departmentId.Value)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("Geçerli bir öğretmen seçiniz veya seçilen öğretmen sizin bölümünüzde değil."));
                }

                // Update course properties
                course.CourseName = updateDto.CourseName;
                course.CourseCode = updateDto.CourseCode;
                course.TeacherId = updateDto.TeacherId;
                course.Teacher = teacher;
                course.TheoreticalAbsenceLimit = updateDto.AbsenceLimits?.TheoreticalAbsenceLimit;
                course.PracticalAbsenceLimit = updateDto.AbsenceLimits?.PracticalAbsenceLimit;
                course.TheoreticalAbsenceLimitPercentage = updateDto.AbsenceLimits?.TheoreticalAbsenceLimitPercentage;
                course.PracticalAbsenceLimitPercentage = updateDto.AbsenceLimits?.PracticalAbsenceLimitPercentage;
                course.CourseType = DetermineCourseType(hasTheoreticalSessions, hasPracticalSessions);
                // DepartmentId zaten yukarıdaki kontrolde doğrulandı ve güncellediğimiz dersin DepartmentId'si, kullanıcının DepartmentId'si ile aynı olmalı.

                // Remove existing templates
                var existingTemplates = await _context.SessionTemplates
                    .Where(st => st.CourseId == course.Id)
                    .ToListAsync();
                _context.SessionTemplates.RemoveRange(existingTemplates);

                // Add new templates
                var currentUserId = GetCurrentUserId();
                var creator = await _context.Users.FindAsync(currentUserId);

                // ÇAKIŞMA KONTROLÜ ve yeni Session Template Oluşturma
                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                // Oturum zaman validasyonu
                foreach (var templateDto in updateDto.SessionTemplates)
                {
                    if (!TimeSpan.TryParse(templateDto.StartTime, out var startTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Geçersiz başlangıç zamanı: {templateDto.StartTime}"));
                    }

                    if (!TimeSpan.TryParse(templateDto.EndTime, out var endTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Geçersiz bitiş zamanı: {templateDto.EndTime}"));
                    }

                    if (endTime <= startTime)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Bitiş zamanı ({templateDto.EndTime}) başlangıç zamanından ({templateDto.StartTime}) sonra olmalıdır"));
                    }

                    var durationMinutes = (endTime - startTime).TotalMinutes;

                    if (durationMinutes < 30)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Oturum süresi en az 30 dakika olmalıdır (Şu anki: {durationMinutes:F0} dakika)"));
                    }

                    if (durationMinutes > 240)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Oturum süresi en fazla 4 saat (240 dakika) olabilir (Şu anki: {durationMinutes:F0} dakika)"));
                    }
                }

                // Ders-içi çakışma kontrolü (aynı dersin oturumları arası)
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
                                $"DERS-İÇİ ÇAKIŞMA: Oturum {i + 1} ({a.StartTime}-{a.EndTime}) ve " +
                                $"Oturum {j + 1} ({b.StartTime}-{b.EndTime}) aynı günde çakışıyor."));
                        }
                    }
                }

                foreach (var templateDto in updateDto.SessionTemplates)
                {
                    var sessionClassroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == templateDto.ClassroomId && c.DepartmentId == departmentId.Value);
                    if (sessionClassroom == null)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Sınıf ID {templateDto.ClassroomId} bulunamadı veya bu sınıfa erişim yetkiniz yok."));
                    }

                    if (!TimeSpan.TryParse(templateDto.StartTime, out var startTime) ||
                        !TimeSpan.TryParse(templateDto.EndTime, out var endTime))
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Geçersiz saat formatı: {templateDto.StartTime} - {templateDto.EndTime}. Beklenen format: HH:mm"));
                    }

                    // Öğretmen çakışma kontrolü (diğer derslerle)
                    var teacherConflict = await conflictService.CheckTeacherConflictAsync(
                        updateDto.TeacherId, templateDto.DayOfWeek, startTime, endTime, course.Id);

                    if (teacherConflict.HasConflict)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"ÖĞRETMEN ÇAKIŞMASI: {teacherConflict.Message}"));
                    }

                    // Sınıf çakışma kontrolü (diğer derslerle)
                    var classroomConflict = await conflictService.CheckClassroomConflictAsync(
                        templateDto.ClassroomId, templateDto.DayOfWeek, startTime, endTime, course.Id);

                    if (classroomConflict.HasConflict)
                    {
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"SINIF ÇAKIŞMASI: {classroomConflict.Message}"));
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

                // Mevcut dönem varsa CourseSemester kaydı yoksa oluştur
                var currentSemester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.IsCurrent);
                if (currentSemester != null)
                {
                    var csExists = await _context.CourseSemesters
                        .AnyAsync(cs => cs.CourseId == course.Id && cs.SemesterId == currentSemester.Id);
                    if (!csExists)
                    {
                        _context.CourseSemesters.Add(new CourseSemester
                        {
                            CourseId = course.Id,
                            SemesterId = currentSemester.Id,
                            IsActive = true,
                            AssignedDate = DateTime.UtcNow
                        });
                    }
                }

                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseUpdated, currentUserId,
                    $"Ders güncellendi: {course.CourseName} ({course.CourseCode})",
                    HttpContext, entityType: "Course", entityId: course.Id);

                return await GetCourse(course.Id);
            }
            catch (DbUpdateException ex) when (ex.InnerException is Microsoft.Data.SqlClient.SqlException sqlEx && sqlEx.Number == 2601)
            {
                return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("Bu ders kodu zaten kullanılıyor."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatası"));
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
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders bulunamadı."));
                }

                course.TeacherId = null;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseUpdated, GetCurrentUserId(),
                    $"Ders öğretmenden çıkarıldı: CourseId={courseId}");

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Öğretmen dersten çıkarıldı."));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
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
                    return Forbid("Danışman kullanıcısının bölüm bilgisi bulunamadı.");
                }

                var course = await _context.Courses
                    .Include(c => c.StudentCourses)
                    .Include(c => c.SessionTemplates)
                    .Include(c => c.CourseSemesters)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);

                // Ders kontrolü: Ders var mı, aktif mi ve ilgili bölüme ait mi?
                if (course == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders bulunamadı veya bu dersi silme yetkiniz yok."));
                }

                // Soft delete - IsActive'i false yap
                course.IsActive = false;

                // İlişkili öğrenci kayıtlarını da pasif yap
                foreach (var studentCourse in course.StudentCourses)
                {
                    studentCourse.IsActive = false;
                }

                // İlişkili oturum şablonlarını da pasif yap
                foreach (var template in course.SessionTemplates)
                {
                    template.IsActive = false;
                }

                // İlişkili dönem kayıtlarını da pasif yap
                foreach (var cs in course.CourseSemesters)
                {
                    cs.IsActive = false;
                }

                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.CourseDeleted, GetCurrentUserId(),
                    $"Ders silindi: {course.CourseName} ({course.CourseCode})",
                    HttpContext, entityType: "Course", entityId: course.Id);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ders başarıyla kaldırıldı."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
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
                    return Forbid("Danışman kullanıcısının bölüm bilgisi bulunamadı.");
                }

                if (file == null || file.Length == 0)
                {
                    return BadRequest(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Dosya gönderilmedi veya boş."));
                }

                const long maxFileSize = 10 * 1024 * 1024; // 10 MB
                if (file.Length > maxFileSize)
                {
                    return BadRequest(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Dosya çok büyük. Maksimum 10 MB."));
                }

                var course = await _context.Courses.FirstOrDefaultAsync(c => c.Id == id && c.DepartmentId == departmentId.Value);
                // Ders kontrolü: Ders var mı ve ilgili bölüme ait mi?
                if (course == null || !course.IsActive)
                {
                    return NotFound(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Ders bulunamadı veya bu derse erişim yetkiniz yok."));
                }

                using var stream = file.OpenReadStream();
                using var package = new ExcelPackage(stream);
                var worksheet = package.Workbook.Worksheets.FirstOrDefault();
                if (worksheet == null)
                {
                    return BadRequest(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Excel içinde sayfa bulunamadı."));
                }

                var result = new BulkAssignResultDto();
                var startRow = worksheet.Dimension.Start.Row;
                var endRow = worksheet.Dimension.End.Row;
                var startCol = worksheet.Dimension.Start.Column;
                var endCol = worksheet.Dimension.End.Column;

                // Try to find column indexes by header names (if header exists in first row)
                var headerRow = startRow;
                var colMap = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
                for (int col = startCol; col <= endCol; col++)
                {
                    var header = worksheet.Cells[headerRow, col].Text?.Trim();
                    if (string.IsNullOrEmpty(header)) continue;
                    colMap[header] = col;
                }

                // helper to read cell by possible names
                int? GetCol(params string[] names)
                {
                    foreach (var name in names)
                    {
                        if (colMap.TryGetValue(name, out var idx)) return idx;
                    }
                    return null;
                }

                var studentNumberCol = GetCol("StudentNumber", "Student Number", "ÖğrenciNo", "OgrenciNo", "StudentNo", "studentnumber");
                var emailCol = GetCol("Email", "Eposta", "EmailAddress", "email");
                var firstNameCol = GetCol("FirstName", "First Name", "Ad", "İsim", "Name");
                var lastNameCol = GetCol("LastName", "Last Name", "Soyad", "Soyadı", "Surname");
                // Positional fallback — sıra: OgrenciNo, Ad, Soyad, Email
                if (studentNumberCol == null && startCol <= endCol) studentNumberCol = startCol;
                if (firstNameCol == null && startCol + 1 <= endCol) firstNameCol = startCol + 1;
                if (lastNameCol == null && startCol + 2 <= endCol) lastNameCol = startCol + 2;
                if (emailCol == null && startCol + 3 <= endCol) emailCol = startCol + 3;
                // Determine processing row start: if header existed, skip header row
                var dataStartRow = startRow;
                if (colMap.Count > 0) dataStartRow = startRow + 1;

                const int maxRows = 5000;
                var rowCount = endRow - dataStartRow + 1;
                if (rowCount > maxRows)
                {
                    return BadRequest(ApiResponseDto<BulkAssignResultDto>.ErrorResult($"Satır sayısı çok fazla. Maksimum {maxRows} satır."));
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
                            Reason = "Öğrenci numarası veya email gerekli"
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
                        result.FailedRows.Add(new FailedRowDto { Row = row, StudentNumber = studentNumber, Email = email, Reason = "Kullanıcı bulunamadı" });
                        continue;
                    }

                    // Kullanıcı kontrolü: Öğrenci mi ve ilgili bölüme ait mi?
                    if (user.UserType != "Student" || user.DepartmentId != departmentId.Value)
                    {
                        result.FailedRows.Add(new FailedRowDto { Row = row, StudentNumber = studentNumber, Email = email, Reason = "Kullanıcı öğrenci değil veya farklı bir bölümde" });
                        continue;
                    }

                    // Check existing StudentCourse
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
                        // ✅ FIX: Use DateTime.UtcNow for timezone safety
                        var newSc = new StudentCourse
                        {
                            StudentId = user.Id,
                            CourseId = id,
                            EnrollmentDate = DateTime.UtcNow,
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
                    $"Excel'den öğrenci aktarıldı: {result.Assigned} atandı, {result.Reactivated} yeniden aktif - Ders ID: {id}",
                    HttpContext, entityType: "Course", entityId: id);

                return Ok(ApiResponseDto<BulkAssignResultDto>.SuccessResult(result, "Toplu öğrenci atama tamamlandı."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<BulkAssignResultDto>.ErrorResult("Sunucu hatası"));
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
                    return Forbid("Danışman kullanıcısının bölüm bilgisi bulunamadı.");
                }

                var course = await _context.Courses
                    .Include(c => c.Teacher)
                    .Include(c => c.SessionTemplates)
                    .Include(c => c.SingleSessions)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);

                // Ders kontrolü: Ders var mı, aktif mi ve ilgili bölüme ait mi?
                if (course == null)
                {
                    return NotFound(ApiResponseDto<SingleSessionDto>.ErrorResult("Ders bulunamadı veya bu derse erişiminiz yok."));
                }

                // Sınıf kontrolü: Sınıf var mı ve ilgili bölüme ait mi?
                var classroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == createDto.ClassroomId && c.DepartmentId == departmentId.Value);
                if (classroom == null)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"Sınıf ID {createDto.ClassroomId} bulunamadı veya bu sınıfa erişim yetkiniz yok."));
                }

                var currentUserId = GetCurrentUserId();
                var creator = await _context.Users.FindAsync(currentUserId);

                // Tarih ve saat parse
                var sessionDate = DateTime.Parse(createDto.Date);
                var startTime = TimeSpan.Parse(createDto.StartTime);
                var endTime = TimeSpan.Parse(createDto.EndTime);

                var startDateTimeLocal = sessionDate.Date.Add(startTime);
                var endDateTimeLocal = sessionDate.Date.Add(endTime);
                var startDateTime = _timeService.ToUtcTime(startDateTimeLocal);
                var endDateTime = _timeService.ToUtcTime(endDateTimeLocal);

                // ÇAKIŞMA KONTROLÜ
                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                // Effective teacherId: DTO'da belirtilmişse onu kullan, yoksa dersin öğretmeni
                var effectiveTeacherId = (createDto.TeacherId ?? course.TeacherId) ?? 0;

                // Öğretmen çakışma kontrolü
                var teacherConflict = await conflictService.CheckSingleSessionTeacherConflictAsync(
                    effectiveTeacherId, startDateTime, endDateTime);

                if (teacherConflict.HasConflict)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"ÖĞRETMEN ÇAKIŞMASI: {teacherConflict.Message}"));
                }

                // Sınıf çakışma kontrolü
                var classroomConflict = await conflictService.CheckSingleSessionClassroomConflictAsync(
                    createDto.ClassroomId, startDateTime, endDateTime);

                if (classroomConflict.HasConflict)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"SINIF ÇAKIŞMASI: {classroomConflict.Message}"));
                }

                // Çakışma yoksa oturumu oluştur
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
                    TeacherId = createDto.TeacherId, // null ise dersin öğretmeni kullanılır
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
                    $"Tek seferlik oturum oluşturuldu: {course.CourseName} - {singleSession.StartDateTime:dd.MM.yyyy HH:mm}",
                    HttpContext, entityType: "SingleSession", entityId: singleSession.Id);

                return Ok(ApiResponseDto<SingleSessionDto>.SuccessResult(result, "Ek oturum başarıyla oluşturuldu."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<SingleSessionDto>.ErrorResult("Sunucu hatası"));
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
                    return Forbid("Danışman kullanıcısının bölüm bilgisi bulunamadı.");
                }

                var singleSession = await _context.SingleSessions
                    .Include(ss => ss.Course)
                        .ThenInclude(c => c!.Teacher)
                    .FirstOrDefaultAsync(ss => ss.Id == id && ss.IsActive && ss.Course!.DepartmentId == departmentId.Value);

                if (singleSession == null)
                {
                    return NotFound(ApiResponseDto<SingleSessionDto>.ErrorResult("Tek seferlik oturum bulunamadı veya bu oturuma erişiminiz yok."));
                }

                // Sınıf kontrolü
                var classroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == updateDto.ClassroomId && c.DepartmentId == departmentId.Value);
                if (classroom == null)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"Sınıf ID {updateDto.ClassroomId} bulunamadı veya bu sınıfa erişim yetkiniz yok."));
                }

                // Tarih ve saat parse
                var sessionDate = DateTime.Parse(updateDto.Date);
                var startTime = TimeSpan.Parse(updateDto.StartTime);
                var endTime = TimeSpan.Parse(updateDto.EndTime);

                var startDateTimeLocal = sessionDate.Date.Add(startTime);
                var endDateTimeLocal = sessionDate.Date.Add(endTime);
                var startDateTime = _timeService.ToUtcTime(startDateTimeLocal);
                var endDateTime = _timeService.ToUtcTime(endDateTimeLocal);

                // ÇAKIŞMA KONTROLÜ
                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                // Öğretmen çakışma kontrolü (kendisini hariç tut)
                var effectiveTeacherId = (updateDto.TeacherId ?? singleSession.TeacherId ?? singleSession.Course!.TeacherId) ?? 0;
                var teacherConflict = await conflictService.CheckSingleSessionTeacherConflictAsync(
                    effectiveTeacherId, startDateTime, endDateTime, excludeSingleSessionId: id);

                if (teacherConflict.HasConflict)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"ÖĞRETMEN ÇAKIŞMASI: {teacherConflict.Message}"));
                }

                // Sınıf çakışma kontrolü (kendisini hariç tut)
                var classroomConflict = await conflictService.CheckSingleSessionClassroomConflictAsync(
                    updateDto.ClassroomId, startDateTime, endDateTime, excludeSingleSessionId: id);

                if (classroomConflict.HasConflict)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"SINIF ÇAKIŞMASI: {classroomConflict.Message}"));
                }

                // Güncelle
                singleSession.SessionType = updateDto.SessionType;
                singleSession.ClassroomId = updateDto.ClassroomId;
                singleSession.Classroom = classroom;
                singleSession.StartDateTime = startDateTime;
                singleSession.EndDateTime = endDateTime;
                singleSession.Notes = updateDto.Notes;
                singleSession.TeacherId = updateDto.TeacherId;

                await _context.SaveChangesAsync();

                // Öğretmen adını çöz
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
                    $"Tek seferlik oturum güncellendi: {singleSession.Course!.CourseName} - {singleSession.StartDateTime:dd.MM.yyyy HH:mm}",
                    HttpContext, entityType: "SingleSession", entityId: singleSession.Id);

                return Ok(ApiResponseDto<SingleSessionDto>.SuccessResult(result, "Tek seferlik oturum başarıyla güncellendi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<SingleSessionDto>.ErrorResult("Sunucu hatası"));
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
                    return Forbid("Danışman kullanıcısının bölüm bilgisi bulunamadı.");
                }

                var singleSession = await _context.SingleSessions
                    .Include(ss => ss.Course)
                    .FirstOrDefaultAsync(ss => ss.Id == id && ss.IsActive && ss.Course!.DepartmentId == departmentId.Value);

                if (singleSession == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Tek seferlik oturum bulunamadı veya bu işlemi yapma yetkiniz yok."));
                }

                // Soft delete
                singleSession.IsActive = false;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.SingleSessionDeleted, GetCurrentUserId(),
                    $"Tek seferlik oturum silindi: ID {id}",
                    HttpContext, entityType: "SingleSession", entityId: id);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Tek seferlik oturum başarıyla silindi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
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
                    return Forbid("Danışman kullanıcısının bölüm bilgisi bulunamadı.");
                }

                var template = await _context.SessionTemplates
                    .Include(t => t.Course)
                    .FirstOrDefaultAsync(t => t.Id == id && t.Course.DepartmentId == departmentId.Value);

                if (template == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Oturum şablonu bulunamadı veya bu işlemi yapma yetkiniz yok."));
                }

                // Soft delete
                template.IsActive = false;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.SessionTemplateDeleted, GetCurrentUserId(),
                    $"Oturum şablonu silindi: ID {id}",
                    HttpContext, entityType: "SessionTemplate", entityId: id);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Oturum şablonu başarıyla silindi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
            }
        }

        private string DetermineCourseType(bool hasTheoretical, bool hasPractical)
        {
            if (hasTheoretical && hasPractical) return "Both";
            if (hasTheoretical) return "Theoretical";
            if (hasPractical) return "Practical";
            // Eğer ne teorik ne de pratik yoksa (ki bu durumda CreateCourse/UpdateCourse'da bir hata mesajı dönmeli), varsayılan olarak Both döndürülebilir, 
            // ancak CreateCourse/UpdateCourse'da zaten session template varlığı kontrol edildiği için bu durumun yaşanmaması beklenir.
            return "Both";
        }

        private static string GetDayOfWeekName(int dayOfWeek)
        {
            return dayOfWeek switch
            {
                1 => "Pazartesi",
                2 => "Salı",
                3 => "Çarşamba",
                4 => "Perşembe",
                5 => "Cuma",
                6 => "Cumartesi",
                7 => "Pazar",
                _ => "Bilinmeyen"
            };
        }
    }
}