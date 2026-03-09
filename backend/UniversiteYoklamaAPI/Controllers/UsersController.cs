using BCrypt.Net;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class UsersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IAuditLogService _auditLogService;

        public UsersController(ApplicationDbContext context, IAuditLogService auditLogService)
        {
            _context = context;
            _auditLogService = auditLogService;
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
            return User.FindFirstValue(ClaimTypes.Role) ?? "";
        }

        private int? GetCurrentUserFacultyId()
        {
            var facultyClaim = User.FindFirstValue("FacultyId");
            if (string.IsNullOrEmpty(facultyClaim) || !int.TryParse(facultyClaim, out int facultyId))
            {
                return null;
            }
            return facultyId;
        }

        /// <summary>
        /// Admin tarafından kullanıcı oluşturur (Student veya Teacher).
        /// Fakülte ve bölüm bilgileri admin'in JWT claim'lerinden alınır.
        /// </summary>
        [HttpPost("create")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<ActionResult<ApiResponseDto<UserDto>>> CreateUser([FromBody] AdminCreateUserDto dto)
        {
            try
            {
                // Geçerli kullanıcı tipi kontrolü
                if (dto.UserType != "Student" && dto.UserType != "Teacher")
                {
                    return BadRequest(ApiResponseDto<UserDto>.ErrorResult(
                        "Kullanıcı tipi 'Student' veya 'Teacher' olmalıdır."));
                }

                // Student için öğrenci numarası zorunlu
                if (dto.UserType == "Student" && string.IsNullOrWhiteSpace(dto.StudentNumber))
                {
                    return BadRequest(ApiResponseDto<UserDto>.ErrorResult(
                        "Öğrenci tipi için öğrenci numarası zorunludur."));
                }

                // Admin'in fakülte ve bölüm bilgilerini JWT'den al
                var facultyId = GetCurrentUserFacultyId();
                var departmentId = GetCurrentUserDepartmentId();

                if (!facultyId.HasValue || !departmentId.HasValue)
                {
                    return BadRequest(ApiResponseDto<UserDto>.ErrorResult(
                        "Fakülte veya bölüm bilgisi bulunamadı. Lütfen yöneticinize başvurun."));
                }

                // Email benzersizlik kontrolü
                var existingEmail = await _context.Users
                    .AnyAsync(u => u.Email == dto.Email);
                if (existingEmail)
                {
                    return BadRequest(ApiResponseDto<UserDto>.ErrorResult(
                        "Bu e-posta adresi zaten kullanımda."));
                }

                // Öğrenci numarası benzersizlik kontrolü
                if (!string.IsNullOrWhiteSpace(dto.StudentNumber))
                {
                    var existingStudentNumber = await _context.Users
                        .AnyAsync(u => u.StudentNumber == dto.StudentNumber);
                    if (existingStudentNumber)
                    {
                        return BadRequest(ApiResponseDto<UserDto>.ErrorResult(
                            "Bu öğrenci numarası zaten kullanımda."));
                    }
                }

                var user = new User
                {
                    Email = dto.Email,
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                    FirstName = dto.FirstName,
                    LastName = dto.LastName,
                    UserType = dto.UserType,
                    StudentNumber = dto.UserType == "Student" ? dto.StudentNumber : null,
                    FacultyId = facultyId.Value,
                    DepartmentId = departmentId.Value,
                    IsEmailVerified = true, // Admin oluşturduğu için email doğrulama gerekmez
                    IsActive = true,
                    CreatedDate = DateTime.UtcNow,
                    UpdatedDate = DateTime.UtcNow
                };

                _context.Users.Add(user);
                await _context.SaveChangesAsync();

                // Fakülte ve bölüm bilgilerini yükle
                await _context.Entry(user).Reference(u => u.Faculty).LoadAsync();
                await _context.Entry(user).Reference(u => u.Department).LoadAsync();

                var result = new UserDto
                {
                    Id = user.Id,
                    Email = user.Email,
                    FirstName = user.FirstName,
                    LastName = user.LastName,
                    UserType = user.UserType,
                    StudentNumber = user.StudentNumber,
                    FacultyId = user.FacultyId,
                    FacultyName = user.Faculty?.Name,
                    DepartmentId = user.DepartmentId,
                    DepartmentName = user.Department?.Name
                };

                await _auditLogService.LogAsync(AuditActions.UserCreated, GetCurrentUserId(),
                    $"Kullanıcı oluşturuldu: {user.FirstName} {user.LastName} ({user.UserType})",
                    HttpContext, entityType: "User", entityId: user.Id);

                return Ok(ApiResponseDto<UserDto>.SuccessResult(result,
                    $"{(dto.UserType == "Student" ? "Öğrenci" : "Öğretmen")} başarıyla oluşturuldu."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<UserDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // Tüm kullanıcıları getir - Admin için kendi bölümü, diğerleri için sadece kendisi
        [HttpGet]
        public async Task<ActionResult<ApiResponseDto<List<UserListDto>>>> GetUsers()
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var currentUserRole = GetCurrentUserRole();
                var currentUserDepartmentId = GetCurrentUserDepartmentId();

                IQueryable<User> query = _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .Where(u => u.IsActive);

                // Admin sadece kendi bölümündeki kullanıcıları görebilir
                if (currentUserRole == "Admin" && currentUserDepartmentId.HasValue)
                {
                    query = query.Where(u => u.DepartmentId == currentUserDepartmentId.Value);
                }
                // Teacher ve Student sadece kendilerini görebilir
                else if (currentUserRole == "Teacher" || currentUserRole == "Student")
                {
                    query = query.Where(u => u.Id == currentUserId);
                }

                var users = await query
                    .Select(u => new UserListDto
                    {
                        Id = u.Id,
                        Email = u.Email,
                        FirstName = u.FirstName,
                        LastName = u.LastName,
                        UserType = u.UserType,
                        StudentNumber = u.StudentNumber,
                        FacultyId = u.FacultyId,
                        FacultyName = u.Faculty != null ? u.Faculty.Name : null,
                        DepartmentId = u.DepartmentId,
                        DepartmentName = u.Department != null ? u.Department.Name : null,
                        IsActive = u.IsActive,
                        IsEmailVerified = u.IsEmailVerified,
                        CreatedDate = u.CreatedDate
                    })
                    .OrderBy(u => u.LastName)
                    .ThenBy(u => u.FirstName)
                    .ToListAsync();

                return Ok(ApiResponseDto<List<UserListDto>>.SuccessResult(users));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<UserListDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        // Öğretim görevlilerini getir
        [HttpGet("teachers")]
        public async Task<ActionResult<ApiResponseDto<PaginatedResponseDto<TeacherDto>>>> GetTeachers(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            [FromQuery] string? search = null)
        {
            try
            {
                if (page < 1) page = 1;
                if (pageSize < 1 || pageSize > 100) pageSize = 20;

                var currentUserRole = GetCurrentUserRole();
                var currentUserDepartmentId = GetCurrentUserDepartmentId();

                // Sadece Admin ve Teacher rolü öğretmenleri görebilir
                if (currentUserRole != "Admin" && currentUserRole != "Teacher")
                {
                    return Forbid();
                }

                IQueryable<User> query = _context.Users
                    .AsNoTracking()
                    .Where(u => u.UserType == "Teacher" && u.IsActive && u.IsEmailVerified);

                // Admin sadece kendi bölümündeki öğretmenleri görebilir
                if (currentUserRole == "Admin" && currentUserDepartmentId.HasValue)
                {
                    query = query.Where(u => u.DepartmentId == currentUserDepartmentId.Value);
                }

                if (!string.IsNullOrWhiteSpace(search))
                {
                    var s = search.Trim().ToLower();
                    query = query.Where(u =>
                        u.FirstName.ToLower().Contains(s) ||
                        u.LastName.ToLower().Contains(s) ||
                        u.Email.ToLower().Contains(s));
                }

                var totalCount = await query.CountAsync();

                var teachers = await query
                    .Select(u => new TeacherDto
                    {
                        Id = u.Id,
                        Email = u.Email,
                        FirstName = u.FirstName,
                        LastName = u.LastName,
                        FullName = u.FirstName + " " + u.LastName,
                        FacultyId = u.FacultyId,
                        FacultyName = u.Faculty != null ? u.Faculty.Name : null,
                        DepartmentId = u.DepartmentId,
                        DepartmentName = u.Department != null ? u.Department.Name : null,
                        CourseCount = u.TeacherCourses.Count(c => c.IsActive),
                        IsActive = u.IsActive
                    })
                    .OrderBy(u => u.FullName)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var result = new PaginatedResponseDto<TeacherDto>
                {
                    Items = teachers,
                    TotalCount = totalCount,
                    Page = page,
                    PageSize = pageSize
                };

                return Ok(ApiResponseDto<PaginatedResponseDto<TeacherDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<PaginatedResponseDto<TeacherDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        // Öğrencileri getir
        [HttpGet("students")]
        public async Task<ActionResult<ApiResponseDto<PaginatedResponseDto<StudentDto>>>> GetStudents(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            [FromQuery] string? search = null)
        {
            try
            {
                if (page < 1) page = 1;
                if (pageSize < 1 || pageSize > 100) pageSize = 20;

                var currentUserRole = GetCurrentUserRole();
                var currentUserDepartmentId = GetCurrentUserDepartmentId();

                // Admin ve Teacher öğrencileri görebilir
                if (currentUserRole != "Admin" && currentUserRole != "Teacher")
                {
                    return Forbid();
                }

                IQueryable<User> query = _context.Users
                    .AsNoTracking()
                    .Where(u => u.UserType == "Student" && u.IsActive && u.IsEmailVerified);

                // Kullanıcı kendi bölümündeki öğrencileri görebilir
                if (currentUserDepartmentId.HasValue)
                {
                    query = query.Where(u => u.DepartmentId == currentUserDepartmentId.Value);
                }

                if (!string.IsNullOrWhiteSpace(search))
                {
                    var s = search.Trim().ToLower();
                    query = query.Where(u =>
                        u.FirstName.ToLower().Contains(s) ||
                        u.LastName.ToLower().Contains(s) ||
                        u.Email.ToLower().Contains(s) ||
                        (u.StudentNumber != null && u.StudentNumber.ToLower().Contains(s)));
                }

                var totalCount = await query.CountAsync();

                var students = await query
                    .Select(u => new StudentDto
                    {
                        Id = u.Id,
                        Email = u.Email,
                        FirstName = u.FirstName,
                        LastName = u.LastName,
                        FullName = u.FirstName + " " + u.LastName,
                        StudentNumber = u.StudentNumber ?? "",
                        FacultyId = u.FacultyId,
                        FacultyName = u.Faculty != null ? u.Faculty.Name : null,
                        DepartmentId = u.DepartmentId,
                        DepartmentName = u.Department != null ? u.Department.Name : null,
                        EnrolledCourseCount = u.StudentCourses.Count(sc => sc.IsActive),
                        IsActive = u.IsActive
                    })
                    .OrderBy(u => u.StudentNumber)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var result = new PaginatedResponseDto<StudentDto>
                {
                    Items = students,
                    TotalCount = totalCount,
                    Page = page,
                    PageSize = pageSize
                };

                return Ok(ApiResponseDto<PaginatedResponseDto<StudentDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<PaginatedResponseDto<StudentDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        // Danışman öğretmenleri getir
        [HttpGet("admins")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<AdminDto>>>> GetAdmins()
        {
            try
            {
                var admins = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .Where(u => u.UserType == "Admin" && u.IsActive && u.IsEmailVerified)
                    .Select(u => new AdminDto
                    {
                        Id = u.Id,
                        Email = u.Email,
                        FirstName = u.FirstName,
                        LastName = u.LastName,
                        FullName = u.FirstName + " " + u.LastName,
                        FacultyId = u.FacultyId,
                        FacultyName = u.Faculty != null ? u.Faculty.Name : null,
                        DepartmentId = u.DepartmentId,
                        DepartmentName = u.Department != null ? u.Department.Name : null
                    })
                    .OrderBy(u => u.DepartmentName)
                    .ThenBy(u => u.FullName)
                    .ToListAsync();

                return Ok(ApiResponseDto<List<AdminDto>>.SuccessResult(admins));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<AdminDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        // Bölüme göre kullanıcıları getir
        [HttpGet("department/{departmentId}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<DepartmentUsersDto>>> GetUsersByDepartment(int departmentId)
        {
            try
            {
                var currentUserDepartmentId = GetCurrentUserDepartmentId();
                
                // Admin sadece kendi bölümünü görebilir
                if (currentUserDepartmentId.HasValue && currentUserDepartmentId.Value != departmentId)
                {
                    return Forbid();
                }

                var department = await _context.Departments
                    .Include(d => d.Faculty)
                    .FirstOrDefaultAsync(d => d.Id == departmentId && d.IsActive);

                if (department == null)
                {
                    return NotFound(ApiResponseDto<DepartmentUsersDto>.ErrorResult("Bölüm bulunamadı."));
                }

                var users = await _context.Users
                    .Where(u => u.DepartmentId == departmentId && u.IsActive && u.IsEmailVerified)
                    .ToListAsync();

                var result = new DepartmentUsersDto
                {
                    DepartmentId = department.Id,
                    DepartmentName = department.Name,
                    FacultyName = department.Faculty.Name,
                    TeacherCount = users.Count(u => u.UserType == "Teacher"),
                    StudentCount = users.Count(u => u.UserType == "Student"),
                    AdminCount = users.Count(u => u.UserType == "Admin"),
                    Teachers = users.Where(u => u.UserType == "Teacher")
                        .Select(u => new TeacherDto
                        {
                            Id = u.Id,
                            Email = u.Email,
                            FirstName = u.FirstName,
                            LastName = u.LastName,
                            FullName = u.FirstName + " " + u.LastName
                        })
                        .OrderBy(t => t.FullName)
                        .ToList(),
                    Students = users.Where(u => u.UserType == "Student")
                        .Select(u => new StudentDto
                        {
                            Id = u.Id,
                            Email = u.Email,
                            FirstName = u.FirstName,
                            LastName = u.LastName,
                            FullName = u.FirstName + " " + u.LastName,
                            StudentNumber = u.StudentNumber ?? ""
                        })
                        .OrderBy(s => s.StudentNumber)
                        .ToList()
                };

                return Ok(ApiResponseDto<DepartmentUsersDto>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<DepartmentUsersDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // Kullanıcı güncelle
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<UserDto>>> UpdateUser(int id, [FromBody] UpdateUserDto updateDto)
        {
            try
            {
                var currentUserDepartmentId = GetCurrentUserDepartmentId();
                
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Id == id);

                if (user == null)
                {
                    return NotFound(ApiResponseDto<UserDto>.ErrorResult("Kullanıcı bulunamadı."));
                }

                // Admin sadece kendi bölümündeki kullanıcıları güncelleyebilir
                if (currentUserDepartmentId.HasValue && user.DepartmentId != currentUserDepartmentId.Value)
                {
                    return Forbid();
                }

                // Güncelleme işlemleri
                user.FirstName = updateDto.FirstName;
                user.LastName = updateDto.LastName;
                user.Email = updateDto.Email;
                
                if (updateDto.FacultyId.HasValue && updateDto.DepartmentId.HasValue)
                {
                    // Fakülte-Bölüm uyumu kontrolü
                    var department = await _context.Departments
                        .FirstOrDefaultAsync(d => d.Id == updateDto.DepartmentId.Value && 
                                                  d.FacultyId == updateDto.FacultyId.Value);
                    
                    if (department == null)
                    {
                        return BadRequest(ApiResponseDto<UserDto>.ErrorResult("Geçersiz fakülte-bölüm kombinasyonu."));
                    }

                    user.FacultyId = updateDto.FacultyId.Value;
                    user.DepartmentId = updateDto.DepartmentId.Value;
                }

                if (user.UserType == "Student" && !string.IsNullOrEmpty(updateDto.StudentNumber))
                {
                    // Öğrenci numarası benzersizlik kontrolü
                    var existingStudent = await _context.Users
                        .FirstOrDefaultAsync(u => u.StudentNumber == updateDto.StudentNumber && u.Id != id);
                    
                    if (existingStudent != null)
                    {
                        return BadRequest(ApiResponseDto<UserDto>.ErrorResult("Bu öğrenci numarası zaten kullanımda."));
                    }

                    user.StudentNumber = updateDto.StudentNumber;
                }

                // ✅ FIX: Use DateTime.UtcNow for timezone safety
                user.UpdatedDate = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                var result = new UserDto
                {
                    Id = user.Id,
                    Email = user.Email,
                    FirstName = user.FirstName,
                    LastName = user.LastName,
                    UserType = user.UserType,
                    StudentNumber = user.StudentNumber,
                    FacultyId = user.FacultyId,
                    FacultyName = user.Faculty?.Name,
                    DepartmentId = user.DepartmentId,
                    DepartmentName = user.Department?.Name
                };

                await _auditLogService.LogAsync(AuditActions.UserUpdated, GetCurrentUserId(),
                    $"Kullanıcı güncellendi: {user.FirstName} {user.LastName} ({user.UserType})",
                    HttpContext, entityType: "User", entityId: user.Id);

                return Ok(ApiResponseDto<UserDto>.SuccessResult(result, "Kullanıcı başarıyla güncellendi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<UserDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // Kullanıcı sil (soft delete)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<object>>> DeleteUser(int id)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var currentUserDepartmentId = GetCurrentUserDepartmentId();

                if (id == currentUserId)
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult("Kendinizi silemezsiniz."));
                }

                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Id == id);

                if (user == null)
                {
                    return NotFound(ApiResponseDto<object>.ErrorResult("Kullanıcı bulunamadı."));
                }

                // Admin sadece kendi bölümündeki kullanıcıları silebilir
                if (currentUserDepartmentId.HasValue && user.DepartmentId != currentUserDepartmentId.Value)
                {
                    return Forbid();
                }

                // ✅ FIX: Use DateTime.UtcNow for timezone safety
                // Soft delete
                user.IsActive = false;
                user.UpdatedDate = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.UserDeleted, currentUserId,
                    $"Kullanıcı silindi: {user.FirstName} {user.LastName} ({user.UserType})",
                    HttpContext, entityType: "User", entityId: user.Id);

                return Ok(ApiResponseDto<object>.SuccessResult(null, "Kullanıcı başarıyla silindi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası"));
            }
        }
    }
}