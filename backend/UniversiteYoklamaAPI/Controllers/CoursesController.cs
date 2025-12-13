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

        public CoursesController(ApplicationDbContext context)
        {
            _context = context;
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
        public async Task<ActionResult<ApiResponseDto<List<CourseDto>>>> GetAllCourses()
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                IQueryable<Course> query = _context.Courses
                    .Include(c => c.Teacher)
                    .Include(c => c.Classroom)
                    .Include(c => c.Department)
                    .Include(c => c.StudentCourses.Where(sc => sc.IsActive))
                    .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                        .ThenInclude(st => st.Classroom)
                    .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                        .ThenInclude(ss => ss.Classroom)
                    .Where(c => c.IsActive);

                // Role-based filtering
                if (userRole == "Admin" && departmentId.HasValue)
                {
                    // Admin sadece kendi bÃ¶lÃ¼mÃ¼ndeki dersleri gÃ¶rebilir
                    query = query.Where(c => c.DepartmentId == departmentId.Value);
                }
                else if (userRole == "Teacher")
                {
                    // Teacher sadece kendi derslerini gÃ¶rebilir
                    query = query.Where(c => c.TeacherId == currentUserId);
                }
                else if (userRole == "Student")
                {
                    // Student sadece kayÄ±tlÄ± olduÄŸu dersleri gÃ¶rebilir
                    query = query.Where(c => c.StudentCourses.Any(sc => sc.StudentId == currentUserId && sc.IsActive));
                }
                // Admin iÃ§in filtre yok, tÃ¼m dersleri gÃ¶rÃ¼r

                var courses = await query.ToListAsync();

                var result = courses.Select(c => new CourseDto
                {
                    Id = c.Id,
                    CourseName = c.CourseName,
                    CourseCode = c.CourseCode,
                    TeacherId = c.TeacherId,
                    TeacherName = $"{c.Teacher.FirstName} {c.Teacher.LastName}",
                    ClassroomId = c.ClassroomId,
                    ClassroomName = c.Classroom.Name,
                    BuildingName = c.Classroom.BuildingName,
                    DayOfWeekName = GetDayOfWeekName(c.DayOfWeek),
                    CourseType = c.CourseType?.ToString() ?? string.Empty,
                    DepartmentId = c.DepartmentId,
                    DepartmentName = c.Department?.Name,
                    StudentCount = c.StudentCourses.Count(sc => sc.IsActive),
                    TheoreticalAbsenceLimit = c.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = c.PracticalAbsenceLimit,
                    SessionTemplates = c.SessionTemplates.Where(st => st.IsActive).Select(st => new SessionTemplateDto
                    {
                        Id = st.Id,
                        CourseId = st.CourseId,
                        ClassroomId = st.ClassroomId,
                        ClassroomName = st.Classroom.Name,
                        BuildingName = st.Classroom.BuildingName,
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
                        SessionType = ss.SessionType,
                        StartDateTime = ss.StartDateTime,
                        EndDateTime = ss.EndDateTime,
                        IsOneTime = ss.IsOneTime,
                        IsActive = ss.IsActive
                    }).ToList()
                }).ToList();

                return Ok(ApiResponseDto<List<CourseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<CourseDto>>.ErrorResult("Sunucu hatasÄ±", ex.Message));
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
                    .Include(c => c.Classroom)
                    .Include(c => c.Department)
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

                // Authorization check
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
                // Admin iÃ§in ekstra kontrol yok

                var result = new CourseDto
                {
                    Id = course.Id,
                    CourseName = course.CourseName,
                    CourseCode = course.CourseCode,
                    TeacherId = course.TeacherId,
                    TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                    ClassroomId = course.ClassroomId,
                    ClassroomName = course.Classroom.Name,
                    BuildingName = course.Classroom.BuildingName,
                    DayOfWeekName = GetDayOfWeekName(course.DayOfWeek),
                    CourseType = course.CourseType,
                    DepartmentId = course.DepartmentId,
                    DepartmentName = course.Department?.Name,
                    StudentCount = course.StudentCourses.Count(sc => sc.IsActive),
                    TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = course.PracticalAbsenceLimit,
                    SessionTemplates = course.SessionTemplates.Where(st => st.IsActive).Select(st => new SessionTemplateDto
                    {
                        Id = st.Id,
                        CourseId = st.CourseId,
                        ClassroomId = st.ClassroomId,
                        ClassroomName = st.Classroom.Name,
                        BuildingName = st.Classroom.BuildingName,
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
                        ClassroomName = ss.Classroom.Name,
                        BuildingName = ss.Classroom.BuildingName,
                        CourseName = course.CourseName,
                        CourseCode = course.CourseCode,
                        SessionType = ss.SessionType,
                        StartDateTime = ss.StartDateTime,
                        EndDateTime = ss.EndDateTime,
                        IsOneTime = ss.IsOneTime,
                        IsActive = ss.IsActive
                    }).ToList()
                };

                return Ok(ApiResponseDto<CourseDto>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatasÄ±", ex.Message));
            }
        }

        [HttpGet("teacher/{teacherId}")]
        public async Task<ActionResult<ApiResponseDto<List<CourseDto>>>> GetTeacherCourses(int teacherId)
        {
            try
            {
                // Ek yetkilendirme: Sadece ilgili Ã¶ÄŸretmen, bÃ¶lÃ¼m danÄ±ÅŸmanÄ± veya admin gÃ¶rebilir.
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                if (userRole == "Teacher" && currentUserId != teacherId)
                {
                    return Forbid("Sadece kendi derslerinizi gÃ¶rÃ¼ntÃ¼leyebilirsiniz.");
                }

                IQueryable<Course> query = _context.Courses
                    .Where(c => c.TeacherId == teacherId && c.IsActive);

                if (userRole == "Admin" && departmentId.HasValue)
                {
                    // DanÄ±ÅŸman, sadece kendi bÃ¶lÃ¼mÃ¼ndeki Ã¶ÄŸretmenlerin derslerini gÃ¶rebilir.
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
                        c.ClassroomId,
                        ClassroomName = c.Classroom != null ? c.Classroom.Name : null,
                        BuildingName = c.Classroom != null ? c.Classroom.BuildingName : null,
                        c.DepartmentId,
                        DepartmentName = c.Department != null ? c.Department.Name : null,
                        c.DayOfWeek,
                        c.StartTime,
                        c.EndTime,
                        c.CourseType,
                        c.TheoreticalAbsenceLimit,
                        c.PracticalAbsenceLimit,
                        StudentCount = c.StudentCourses.Count(sc => sc.IsActive)
                    })
                    .ToListAsync();

                var result = coursesData.Select(c => new CourseDto
                {
                    Id = c.Id,
                    CourseName = c.CourseName,
                    CourseCode = c.CourseCode,
                    TeacherId = c.TeacherId,
                    TeacherName = !string.IsNullOrEmpty(c.TeacherFirstName) ? $"{c.TeacherFirstName} {c.TeacherLastName}" : "Bilinmeyen",
                    ClassroomId = c.ClassroomId,
                    ClassroomName = c.ClassroomName ?? "Bilinmeyen",
                    BuildingName = c.BuildingName ?? "Bilinmeyen",
                    DepartmentId = c.DepartmentId,
                    DepartmentName = c.DepartmentName,
                    DayOfWeek = c.DayOfWeek,
                    DayOfWeekName = GetDayOfWeekName(c.DayOfWeek),
                    StartTime = c.StartTime,
                    EndTime = c.EndTime,
                    CourseType = c.CourseType,
                    TheoreticalAbsenceLimit = c.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = c.PracticalAbsenceLimit,
                    StudentCount = c.StudentCount
                }).ToList();

                return Ok(ApiResponseDto<List<CourseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<CourseDto>>.ErrorResult("Sunucu hatasÄ±", ex.Message));
            }
        }

        [HttpGet("student/{studentId}")]
        public async Task<ActionResult<ApiResponseDto<List<CourseDto>>>> GetStudentCourses(int studentId)
        {
            try
            {
                // Yetkilendirme: Sadece ilgili Ã¶ÄŸrenci, bÃ¶lÃ¼m danÄ±ÅŸmanÄ± veya admin gÃ¶rebilir.
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                if (userRole == "Student" && currentUserId != studentId)
                {
                    return Forbid("Sadece kendi kayÄ±tlÄ± olduÄŸunuz dersleri gÃ¶rÃ¼ntÃ¼leyebilirsiniz.");
                }

                IQueryable<StudentCourse> studentCourseQuery = _context.StudentCourses
                    .Where(sc => sc.StudentId == studentId && sc.IsActive && sc.Course.IsActive);

                if (userRole == "Admin" && departmentId.HasValue)
                {
                    // DanÄ±ÅŸman, sadece kendi bÃ¶lÃ¼mÃ¼ndeki Ã¶ÄŸrencilerin derslerini gÃ¶rebilir.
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
                        sc.Course.ClassroomId,
                        ClassroomName = sc.Course.Classroom != null ? sc.Course.Classroom.Name : null,
                        BuildingName = sc.Course.Classroom != null ? sc.Course.Classroom.BuildingName : null,
                        sc.Course.DepartmentId,
                        DepartmentName = sc.Course.Department != null ? sc.Course.Department.Name : null,
                        sc.Course.DayOfWeek,
                        sc.Course.StartTime,
                        sc.Course.EndTime,
                        sc.Course.CourseType,
                        sc.Course.TheoreticalAbsenceLimit,
                        sc.Course.PracticalAbsenceLimit,
                        StudentCount = sc.Course.StudentCourses.Count(scc => scc.IsActive)
                    })
                    .ToListAsync();

                var result = coursesData.Select(c => new CourseDto
                {
                    Id = c.Id,
                    CourseName = c.CourseName,
                    CourseCode = c.CourseCode,
                    TeacherId = c.TeacherId,
                    TeacherName = !string.IsNullOrEmpty(c.TeacherFirstName) ? $"{c.TeacherFirstName} {c.TeacherLastName}" : "Bilinmeyen",
                    ClassroomId = c.ClassroomId,
                    ClassroomName = c.ClassroomName ?? "Bilinmeyen",
                    BuildingName = c.BuildingName ?? "Bilinmeyen",
                    DepartmentId = c.DepartmentId,
                    DepartmentName = c.DepartmentName,
                    DayOfWeek = c.DayOfWeek,
                    DayOfWeekName = GetDayOfWeekName(c.DayOfWeek),
                    StartTime = c.StartTime,
                    EndTime = c.EndTime,
                    CourseType = c.CourseType,
                    TheoreticalAbsenceLimit = c.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = c.PracticalAbsenceLimit,
                    StudentCount = c.StudentCount
                }).ToList();

                return Ok(ApiResponseDto<List<CourseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<CourseDto>>.ErrorResult("Sunucu hatasÄ±", ex.Message));
            }
        }
        /// <summary>
        /// Belirli bir derse kayıtlı öğrencileri getirir
        /// </summary>
        /// <param name="courseId">Ders ID</param>
        /// <returns>Derse kayıtlı öğrencilerin listesi</returns>
        [HttpGet("{courseId}/students")]
        [Authorize(Roles = "Admin,Teacher")]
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
                return StatusCode(500, ApiResponseDto<List<StudentDto>>.ErrorResult("Sunucu hatası", ex.Message));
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
            using var transaction = await _context.Database.BeginTransactionAsync();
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
                            Reason = ex.Message
                        });
                    }
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                result.SuccessCount = result.Assigned + result.Reactivated;
                result.FailCount = result.FailedRows.Count;

                return Ok(ApiResponseDto<BulkAssignResultDto>.SuccessResult(result,
                    $"{result.Assigned} öğrenci atandı, {result.Reactivated} yeniden aktifleştirildi"));
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, ApiResponseDto<BulkAssignResultDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<CourseDto>>> CreateCourse([FromBody] CreateCourseDto createDto)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var currentUserId = GetCurrentUserId();
                var departmentId = GetCurrentUserDepartmentId();

                if (!departmentId.HasValue)
                {
                    return Forbid("DanÄ±ÅŸman kullanÄ±cÄ±sÄ±nÄ±n bÃ¶lÃ¼m bilgisi bulunamadÄ±.");
                }

                // Admin'in bölümü otomatik olarak kullanılır - frontend'den departmentId gönderilmesine gerek yok

                // Validate session templates
                if (createDto.SessionTemplates == null || !createDto.SessionTemplates.Any())
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("En az bir oturum ÅŸablonu eklemelisiniz."));
                }

                var hasTheoreticalSessions = createDto.SessionTemplates.Any(st => st.SessionType == "Theoretical");
                var hasPracticalSessions = createDto.SessionTemplates.Any(st => st.SessionType == "Practical");

                // Validate entities
                var teacher = await _context.Users.FindAsync(createDto.TeacherId);
                // Ã–ÄŸretmen kontrolÃ¼: Ã–ÄŸretmen var mÄ± ve ilgili bÃ¶lÃ¼me ait mi?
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

                // Ä°lk oturumun classroom'unu dersin classroom'u olarak kullan
                var firstSessionClassroomId = createDto.SessionTemplates.First().ClassroomId;
                var firstClassroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == firstSessionClassroomId && c.DepartmentId == departmentId.Value);
                if (firstClassroom == null)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult($"SÄ±nÄ±f ID {firstSessionClassroomId} bulunamadÄ± veya bu sÄ±nÄ±fa eriÅŸim yetkiniz yok."));
                }

                // Create course
                var course = new Course
                {
                    CourseName = createDto.CourseName,
                    CourseCode = createDto.CourseCode,
                    TeacherId = createDto.TeacherId,
                    Teacher = teacher,
                    ClassroomId = firstSessionClassroomId,
                    Classroom = firstClassroom,
                    DepartmentId = departmentId.Value,
                    Department = department,
                    TheoreticalAbsenceLimit = createDto.AbsenceLimits?.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = createDto.AbsenceLimits?.PracticalAbsenceLimit,
                    CourseType = DetermineCourseType(hasTheoreticalSessions, hasPracticalSessions),
                    CreatedBy = currentUserId,
                    Creator = creator,
                    DayOfWeek = 1,
                    StartTime = TimeSpan.Zero,
                    EndTime = TimeSpan.Zero
                };

                _context.Courses.Add(course);
                await _context.SaveChangesAsync();

                // Ã‡AKIÅžMA KONTROLÃœ ve Session Template OluÅŸturma
                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                foreach (var templateDto in createDto.SessionTemplates)
                {
                    // SÄ±nÄ±f kontrolÃ¼: SÄ±nÄ±f var mÄ± ve ilgili bÃ¶lÃ¼me ait mi?
                    var classroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == templateDto.ClassroomId && c.DepartmentId == departmentId.Value);
                    if (classroom == null)
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"SÄ±nÄ±f ID {templateDto.ClassroomId} bulunamadÄ± veya bu sÄ±nÄ±fa eriÅŸim yetkiniz yok."));
                    }

                    var startTime = TimeSpan.Parse(templateDto.StartTime);
                    var endTime = TimeSpan.Parse(templateDto.EndTime);

                    // Ã–ÄŸretmen Ã§akÄ±ÅŸma kontrolÃ¼
                    var teacherConflict = await conflictService.CheckTeacherConflictAsync(
                        createDto.TeacherId, templateDto.DayOfWeek, startTime, endTime);

                    if (teacherConflict.HasConflict)
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Ã–ÄžRETMEN Ã‡AKIÅžMASI: {teacherConflict.Message}"));
                    }

                    // SÄ±nÄ±f Ã§akÄ±ÅŸma kontrolÃ¼
                    var classroomConflict = await conflictService.CheckClassroomConflictAsync(
                        templateDto.ClassroomId, templateDto.DayOfWeek, startTime, endTime);

                    if (classroomConflict.HasConflict)
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"SINIF Ã‡AKIÅžMASI: {classroomConflict.Message}"));
                    }

                    // Ã‡akÄ±ÅŸma yoksa oturumu oluÅŸtur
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
                await transaction.CommitAsync();

                return await GetCourse(course.Id);
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatasÄ±", ex.Message));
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
                // Ders kontrolÃ¼: Ders var mÄ±, aktif mi ve ilgili bÃ¶lÃ¼me ait mi?
                if (course == null || !course.IsActive || course.DepartmentId != departmentId.Value)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders bulunamadÄ± veya bu derse Ã¶ÄŸrenci atama yetkiniz yok."));
                }

                var student = await _context.Users.FindAsync(dto.StudentId);
                // Ã–ÄŸrenci kontrolÃ¼: Ã–ÄŸrenci var mÄ±, Ã¶ÄŸrenci tipi doÄŸru mu ve ilgili bÃ¶lÃ¼me ait mi?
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
                        // Ä°liÅŸkili Student ve Course nesnelerini tekrar yÃ¼klemeye gerek yok, sadece IsActive'i gÃ¼ncelledik.
                        await _context.SaveChangesAsync();
                        return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ã–ÄŸrenci derse baÅŸarÄ±yla tekrar kaydedildi."));
                    }
                }

                // Yeni kayÄ±t
                var studentCourse = new StudentCourse
                {
                    StudentId = dto.StudentId,
                    CourseId = dto.CourseId,
                    Student = student, // YÃ¼klÃ¼ Ã¶ÄŸrenci nesnesini kullan
                    Course = course, // YÃ¼klÃ¼ ders nesnesini kullan
                    EnrollmentDate = DateTime.Now,
                    IsActive = true
                };

                _context.StudentCourses.Add(studentCourse);
                await _context.SaveChangesAsync();

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ã–ÄŸrenci derse baÅŸarÄ±yla kaydedildi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatasÄ±", ex.Message));
            }
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<CourseDto>>> UpdateCourse(int id, [FromBody] UpdateCourseDto updateDto)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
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

                // Ders kontrolÃ¼: Ders var mÄ±, aktif mi ve ilgili bÃ¶lÃ¼me ait mi?
                if (course == null)
                {
                    return NotFound(ApiResponseDto<CourseDto>.ErrorResult("Ders bulunamadÄ± veya bu dersi gÃ¼ncelleme yetkiniz yok."));
                }

                if (updateDto.SessionTemplates == null || !updateDto.SessionTemplates.Any())
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("En az bir oturum ÅŸablonu eklemelisiniz."));
                }

                // Validate session type vs absence limits
                var hasTheoreticalSessions = updateDto.SessionTemplates.Any(st => st.SessionType == "Theoretical");
                var hasPracticalSessions = updateDto.SessionTemplates.Any(st => st.SessionType == "Practical");

                if (updateDto.AbsenceLimits?.TheoreticalAbsenceLimit.HasValue == true && !hasTheoreticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Teorik devamsÄ±zlÄ±k limiti belirlemek iÃ§in en az bir teorik oturum ÅŸablonu eklemelisiniz."));
                }

                if (updateDto.AbsenceLimits?.PracticalAbsenceLimit.HasValue == true && !hasPracticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Uygulama devamsÄ±zlÄ±k limiti belirlemek iÃ§in en az bir uygulama oturumu ÅŸablonu eklemelisiniz."));
                }

                // Ä°lk oturumun sÄ±nÄ±fÄ±nÄ± dersin sÄ±nÄ±fÄ± olarak kullan
                var firstSessionClassroomId = updateDto.ClassroomId ?? updateDto.SessionTemplates.First().ClassroomId;
                // SÄ±nÄ±f kontrolÃ¼: SÄ±nÄ±f var mÄ± ve ilgili bÃ¶lÃ¼me ait mi?
                var classroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == firstSessionClassroomId && c.DepartmentId == departmentId.Value);
                if (classroom == null)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult($"SÄ±nÄ±f ID {firstSessionClassroomId} bulunamadÄ± veya bu sÄ±nÄ±fa eriÅŸim yetkiniz yok."));
                }

                // Validate teacher
                var teacher = await _context.Users.FindAsync(updateDto.TeacherId);
                // Ã–ÄŸretmen kontrolÃ¼: Ã–ÄŸretmen var mÄ±, tipi doÄŸru mu ve ilgili bÃ¶lÃ¼me ait mi?
                if (teacher == null || teacher.UserType != "Teacher" || teacher.DepartmentId != departmentId.Value)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("GeÃ§erli bir Ã¶ÄŸretmen seÃ§iniz veya seÃ§ilen Ã¶ÄŸretmen sizin bÃ¶lÃ¼mÃ¼nÃ¼zde deÄŸil."));
                }

                // Update course properties
                course.CourseName = updateDto.CourseName;
                course.CourseCode = updateDto.CourseCode;
                course.TeacherId = updateDto.TeacherId;
                course.Teacher = teacher;
                course.ClassroomId = firstSessionClassroomId;
                course.Classroom = classroom;
                course.TheoreticalAbsenceLimit = updateDto.AbsenceLimits?.TheoreticalAbsenceLimit;
                course.PracticalAbsenceLimit = updateDto.AbsenceLimits?.PracticalAbsenceLimit;
                course.CourseType = DetermineCourseType(hasTheoreticalSessions, hasPracticalSessions);
                // DepartmentId zaten yukarÄ±daki kontrolde doÄŸrulandÄ± ve gÃ¼ncellediÄŸimiz dersin DepartmentId'si, kullanÄ±cÄ±nÄ±n DepartmentId'si ile aynÄ± olmalÄ±.

                // Remove existing templates
                var existingTemplates = await _context.SessionTemplates
                    .Where(st => st.CourseId == course.Id)
                    .ToListAsync();
                _context.SessionTemplates.RemoveRange(existingTemplates);

                // Add new templates
                var currentUserId = GetCurrentUserId();
                var creator = await _context.Users.FindAsync(currentUserId);

                // Ã‡AKIÅžMA KONTROLÃœ ve yeni Session Template OluÅŸturma
                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                foreach (var templateDto in updateDto.SessionTemplates)
                {
                    var sessionClassroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == templateDto.ClassroomId && c.DepartmentId == departmentId.Value);
                    if (sessionClassroom == null)
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"SÄ±nÄ±f ID {templateDto.ClassroomId} bulunamadÄ± veya bu sÄ±nÄ±fa eriÅŸim yetkiniz yok."));
                    }

                    var startTime = TimeSpan.Parse(templateDto.StartTime);
                    var endTime = TimeSpan.Parse(templateDto.EndTime);

                    // Ã–ÄŸretmen Ã§akÄ±ÅŸma kontrolÃ¼
                    var teacherConflict = await conflictService.CheckTeacherConflictAsync(
                        updateDto.TeacherId, templateDto.DayOfWeek, startTime, endTime, course.Id); // GÃ¼ncelleme iÃ§in mevcut ders hariÃ§ tutulmalÄ±

                    if (teacherConflict.HasConflict)
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Ã–ÄžRETMEN Ã‡AKIÅžMASI: {teacherConflict.Message}"));
                    }

                    // SÄ±nÄ±f Ã§akÄ±ÅŸma kontrolÃ¼
                    var classroomConflict = await conflictService.CheckClassroomConflictAsync(
                        templateDto.ClassroomId, templateDto.DayOfWeek, startTime, endTime, course.Id); // GÃ¼ncelleme iÃ§in mevcut ders hariÃ§ tutulmalÄ±

                    if (classroomConflict.HasConflict)
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"SINIF Ã‡AKIÅžMASI: {classroomConflict.Message}"));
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
                await transaction.CommitAsync();

                return await GetCourse(course.Id);
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatasÄ±", ex.Message));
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
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);

                // Ders kontrolÃ¼: Ders var mÄ±, aktif mi ve ilgili bÃ¶lÃ¼me ait mi?
                if (course == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders bulunamadÄ± veya bu dersi silme yetkiniz yok."));
                }

                // Soft delete - IsActive'i false yap
                course.IsActive = false;

                // Ä°liÅŸkili Ã¶ÄŸrenci kayÄ±tlarÄ±nÄ± da pasif yap
                foreach (var studentCourse in course.StudentCourses)
                {
                    studentCourse.IsActive = false;
                }

                await _context.SaveChangesAsync();

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ders baÅŸarÄ±yla kaldÄ±rÄ±ldÄ±."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatasÄ±", ex.Message));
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

                const long maxFileSize = 10 * 1024 * 1024; // 10 MB
                if (file.Length > maxFileSize)
                {
                    return BadRequest(ApiResponseDto<BulkAssignResultDto>.ErrorResult("Dosya Ã§ok bÃ¼yÃ¼k. Maksimum 10 MB."));
                }

                var course = await _context.Courses.FirstOrDefaultAsync(c => c.Id == id && c.DepartmentId == departmentId.Value);
                // Ders kontrolÃ¼: Ders var mÄ± ve ilgili bÃ¶lÃ¼me ait mi?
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

                var studentNumberCol = GetCol("StudentNumber", "Student Number", "Ã–ÄŸrenciNo", "StudentNo", "studentnumber");
                var emailCol = GetCol("Email", "Eposta", "EmailAddress", "email");
                var firstNameCol = GetCol("FirstName", "First Name", "Ad", "Ä°sim", "Name");
                var lastNameCol = GetCol("LastName", "Last Name", "Soyad", "SoyadÄ±", "Surname");
                // If no header detected for the columns, attempt to assume fixed columns: StudentNumber in col1, Email in col2
                if (studentNumberCol == null && startCol <= endCol) studentNumberCol = startCol;
                if (emailCol == null && startCol + 1 <= endCol) emailCol = startCol + 1;
                if (firstNameCol == null && startCol + 2 <= endCol) firstNameCol = startCol + 2;
                if (lastNameCol == null && startCol + 3 <= endCol) lastNameCol = startCol + 3;
                // Determine processing row start: if header existed, skip header row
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

                    // KullanÄ±cÄ± kontrolÃ¼: Ã–ÄŸrenci mi ve ilgili bÃ¶lÃ¼me ait mi?
                    if (user.UserType != "Student" || user.DepartmentId != departmentId.Value)
                    {
                        result.FailedRows.Add(new FailedRowDto { Row = row, StudentNumber = studentNumber, Email = email, Reason = "KullanÄ±cÄ± Ã¶ÄŸrenci deÄŸil veya farklÄ± bir bÃ¶lÃ¼mde" });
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
                        var newSc = new StudentCourse
                        {
                            StudentId = user.Id,
                            CourseId = id,
                            EnrollmentDate = DateTime.Now,
                            IsActive = true,
                            Student = user,
                            Course = course
                        };
                        _context.StudentCourses.Add(newSc);
                        result.Assigned++;
                    }
                }

                await _context.SaveChangesAsync();

                return Ok(ApiResponseDto<BulkAssignResultDto>.SuccessResult(result, "Toplu Ã¶ÄŸrenci atama tamamlandÄ±."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<BulkAssignResultDto>.ErrorResult("Sunucu hatasÄ±", ex.Message));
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

                // Ders kontrolÃ¼: Ders var mÄ±, aktif mi ve ilgili bÃ¶lÃ¼me ait mi?
                if (course == null)
                {
                    return NotFound(ApiResponseDto<SingleSessionDto>.ErrorResult("Ders bulunamadÄ± veya bu derse eriÅŸiminiz yok."));
                }

                // SÄ±nÄ±f kontrolÃ¼: SÄ±nÄ±f var mÄ± ve ilgili bÃ¶lÃ¼me ait mi?
                var classroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == createDto.ClassroomId && c.DepartmentId == departmentId.Value);
                if (classroom == null)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"SÄ±nÄ±f ID {createDto.ClassroomId} bulunamadÄ± veya bu sÄ±nÄ±fa eriÅŸim yetkiniz yok."));
                }

                var currentUserId = GetCurrentUserId();
                var creator = await _context.Users.FindAsync(currentUserId);

                // Tarih ve saat parse
                var sessionDate = DateTime.Parse(createDto.Date);
                var startTime = TimeSpan.Parse(createDto.StartTime);
                var endTime = TimeSpan.Parse(createDto.EndTime);

                var startDateTime = sessionDate.Date.Add(startTime);
                var endDateTime = sessionDate.Date.Add(endTime);

                // Ã‡AKIÅžMA KONTROLÃœ
                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                // Ã–ÄŸretmen Ã§akÄ±ÅŸma kontrolÃ¼
                var teacherConflict = await conflictService.CheckSingleSessionTeacherConflictAsync(
                    course.TeacherId, startDateTime, endDateTime);

                if (teacherConflict.HasConflict)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"Ã–ÄžRETMEN Ã‡AKIÅžMASI: {teacherConflict.Message}"));
                }

                // SÄ±nÄ±f Ã§akÄ±ÅŸma kontrolÃ¼
                var classroomConflict = await conflictService.CheckSingleSessionClassroomConflictAsync(
                    createDto.ClassroomId, startDateTime, endDateTime);

                if (classroomConflict.HasConflict)
                {
                    return BadRequest(ApiResponseDto<SingleSessionDto>.ErrorResult(
                        $"SINIF Ã‡AKIÅžMASI: {classroomConflict.Message}"));
                }

                // Ã‡akÄ±ÅŸma yoksa oturumu oluÅŸtur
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
                    StartDateTime = singleSession.StartDateTime,
                    EndDateTime = singleSession.EndDateTime,
                    IsOneTime = singleSession.IsOneTime,
                    IsActive = singleSession.IsActive
                };

                return Ok(ApiResponseDto<SingleSessionDto>.SuccessResult(result, "Ek oturum baÅŸarÄ±yla oluÅŸturuldu."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<SingleSessionDto>.ErrorResult("Sunucu hatasÄ±", ex.Message));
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

                // Soft delete
                template.IsActive = false;
                await _context.SaveChangesAsync();

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Oturum ÅŸablonu baÅŸarÄ±yla silindi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatasÄ±", ex.Message));
            }
        }

        private string DetermineCourseType(bool hasTheoretical, bool hasPractical)
        {
            if (hasTheoretical && hasPractical) return "Both";
            if (hasTheoretical) return "Theoretical";
            if (hasPractical) return "Practical";
            // EÄŸer ne teorik ne de pratik yoksa (ki bu durumda CreateCourse/UpdateCourse'da bir hata mesajÄ± dÃ¶nmeli), varsayÄ±lan olarak Both dÃ¶ndÃ¼rÃ¼lebilir, 
            // ancak CreateCourse/UpdateCourse'da zaten session template varlÄ±ÄŸÄ± kontrol edildiÄŸi iÃ§in bu durumun yaÅŸanmamasÄ± beklenir.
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