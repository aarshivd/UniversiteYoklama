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
        public async Task<ActionResult<ApiResponseDto<List<CourseDto>>>> GetAllCourses()
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                IQueryable<Course> query = _context.Courses
                    .Include(c => c.Teacher)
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
                    // Admin sadece kendi bölümündeki dersleri görebilir
                    query = query.Where(c => c.DepartmentId == departmentId.Value);
                }
                else if (userRole == "Teacher")
                {
                    // Teacher sadece kendi derslerini görebilir
                    query = query.Where(c => c.TeacherId == currentUserId);
                }
                else if (userRole == "Student")
                {
                    // Student sadece kayıtlı olduğu dersleri görebilir
                    query = query.Where(c => c.StudentCourses.Any(sc => sc.StudentId == currentUserId && sc.IsActive));
                }
                // Admin için filtre yok, tüm dersleri görür

                var courses = await query.ToListAsync();

                var result = courses.Select(c => new CourseDto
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
                return StatusCode(500, ApiResponseDto<List<CourseDto>>.ErrorResult("Sunucu hatası", ex.Message));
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
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatası", ex.Message));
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
                        c.IsActive,
                        c.CreatedDate,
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
                    DepartmentId = c.DepartmentId,
                    DepartmentName = c.DepartmentName,
                    CourseType = c.CourseType ?? "",
                    TheoreticalAbsenceLimit = c.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = c.PracticalAbsenceLimit,
                    IsActive = c.IsActive,
                    CreatedDate = c.CreatedDate,
                    StudentCount = c.StudentCount
                }).ToList();

                return Ok(ApiResponseDto<List<CourseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<CourseDto>>.ErrorResult("Sunucu hatası", ex.Message));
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
                    DepartmentId = c.DepartmentId,
                    DepartmentName = c.DepartmentName,
                    CourseType = c.CourseType ?? "",
                    TheoreticalAbsenceLimit = c.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = c.PracticalAbsenceLimit,
                    IsActive = c.IsActive,
                    CreatedDate = c.CreatedDate,
                    StudentCount = c.StudentCount
                }).ToList();

                return Ok(ApiResponseDto<List<CourseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<CourseDto>>.ErrorResult("Sunucu hatası", ex.Message));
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
                    CourseType = DetermineCourseType(hasTheoreticalSessions, hasPracticalSessions),
                    CreatedBy = currentUserId,
                    Creator = creator
                };

                _context.Courses.Add(course);
                await _context.SaveChangesAsync();

                // ÇAKIŞMA KONTROLÜ ve Session Template Oluşturma
                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                foreach (var templateDto in createDto.SessionTemplates)
                {
                    // Sınıf kontrolü: Sınıf var mı ve ilgili bölüme ait mi?
                    var classroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == templateDto.ClassroomId && c.DepartmentId == departmentId.Value);
                    if (classroom == null)
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Sınıf ID {templateDto.ClassroomId} bulunamadı veya bu sınıfa erişim yetkiniz yok."));
                    }

                    var startTime = TimeSpan.Parse(templateDto.StartTime);
                    var endTime = TimeSpan.Parse(templateDto.EndTime);

                    // Öğretmen çakışma kontrolü
                    var teacherConflict = await conflictService.CheckTeacherConflictAsync(
                        createDto.TeacherId, templateDto.DayOfWeek, startTime, endTime);

                    if (teacherConflict.HasConflict)
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"ÖĞRETMEN ÇAKIŞMASI: {teacherConflict.Message}"));
                    }

                    // Sınıf çakışma kontrolü
                    var classroomConflict = await conflictService.CheckClassroomConflictAsync(
                        templateDto.ClassroomId, templateDto.DayOfWeek, startTime, endTime);

                    if (classroomConflict.HasConflict)
                    {
                        await transaction.RollbackAsync();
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

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                return await GetCourse(course.Id);
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatası", ex.Message));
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

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Öğrenci derse başarıyla kaydedildi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası", ex.Message));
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

                if (updateDto.SessionTemplates == null || !updateDto.SessionTemplates.Any())
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult("En az bir oturum şablonu eklemelisiniz."));
                }

                // Validate session type vs absence limits
                var hasTheoreticalSessions = updateDto.SessionTemplates.Any(st => st.SessionType == "Theoretical");
                var hasPracticalSessions = updateDto.SessionTemplates.Any(st => st.SessionType == "Practical");

                if (updateDto.AbsenceLimits?.TheoreticalAbsenceLimit.HasValue == true && !hasTheoreticalSessions)
                {
                    return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                        "Teorik devamsızlık limiti belirlemek için en az bir teorik oturum şablonu eklemelisiniz."));
                }

                if (updateDto.AbsenceLimits?.PracticalAbsenceLimit.HasValue == true && !hasPracticalSessions)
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

                foreach (var templateDto in updateDto.SessionTemplates)
                {
                    var sessionClassroom = await _context.Classrooms.FirstOrDefaultAsync(c => c.Id == templateDto.ClassroomId && c.DepartmentId == departmentId.Value);
                    if (sessionClassroom == null)
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"Sınıf ID {templateDto.ClassroomId} bulunamadı veya bu sınıfa erişim yetkiniz yok."));
                    }

                    var startTime = TimeSpan.Parse(templateDto.StartTime);
                    var endTime = TimeSpan.Parse(templateDto.EndTime);

                    // Öğretmen çakışma kontrolü
                    var teacherConflict = await conflictService.CheckTeacherConflictAsync(
                        updateDto.TeacherId, templateDto.DayOfWeek, startTime, endTime, course.Id); // Güncelleme için mevcut ders hariç tutulmalı

                    if (teacherConflict.HasConflict)
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(ApiResponseDto<CourseDto>.ErrorResult(
                            $"ÖĞRETMEN ÇAKIŞMASI: {teacherConflict.Message}"));
                    }

                    // Sınıf çakışma kontrolü
                    var classroomConflict = await conflictService.CheckClassroomConflictAsync(
                        templateDto.ClassroomId, templateDto.DayOfWeek, startTime, endTime, course.Id); // Güncelleme için mevcut ders hariç tutulmalı

                    if (classroomConflict.HasConflict)
                    {
                        await transaction.RollbackAsync();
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

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                return await GetCourse(course.Id);
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, ApiResponseDto<CourseDto>.ErrorResult("Sunucu hatası", ex.Message));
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

                await _context.SaveChangesAsync();

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ders başarıyla kaldırıldı."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası", ex.Message));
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

                var studentNumberCol = GetCol("StudentNumber", "Student Number", "ÖğrenciNo", "StudentNo", "studentnumber");
                var emailCol = GetCol("Email", "Eposta", "EmailAddress", "email");
                var firstNameCol = GetCol("FirstName", "First Name", "Ad", "İsim", "Name");
                var lastNameCol = GetCol("LastName", "Last Name", "Soyad", "Soyadı", "Surname");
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

                await _context.SaveChangesAsync();

                return Ok(ApiResponseDto<BulkAssignResultDto>.SuccessResult(result, "Toplu öğrenci atama tamamlandı."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<BulkAssignResultDto>.ErrorResult("Sunucu hatası", ex.Message));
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

                var startDateTime = sessionDate.Date.Add(startTime);
                var endDateTime = sessionDate.Date.Add(endTime);

                // ÇAKIŞMA KONTROLÜ
                var conflictService = HttpContext.RequestServices.GetRequiredService<IScheduleConflictService>();

                // Öğretmen çakışma kontrolü
                var teacherConflict = await conflictService.CheckSingleSessionTeacherConflictAsync(
                    course.TeacherId, startDateTime, endDateTime);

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

                return Ok(ApiResponseDto<SingleSessionDto>.SuccessResult(result, "Ek oturum başarıyla oluşturuldu."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<SingleSessionDto>.ErrorResult("Sunucu hatası", ex.Message));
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

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Oturum şablonu başarıyla silindi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası", ex.Message));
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