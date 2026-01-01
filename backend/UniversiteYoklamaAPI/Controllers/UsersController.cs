using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class UsersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public UsersController(ApplicationDbContext context)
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
            return User.FindFirstValue(ClaimTypes.Role) ?? "";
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
                return StatusCode(500, ApiResponseDto<List<UserListDto>>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        // Öğretim görevlilerini getir
        [HttpGet("teachers")]
        public async Task<ActionResult<ApiResponseDto<List<TeacherDto>>>> GetTeachers()
        {
            try
            {
                var currentUserRole = GetCurrentUserRole();
                var currentUserDepartmentId = GetCurrentUserDepartmentId();

                IQueryable<User> query = _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .Where(u => u.UserType == "Teacher" && u.IsActive && u.IsEmailVerified);

                // Sadece Admin ve Teacher rolü öğretmenleri görebilir
                if (currentUserRole != "Admin" && currentUserRole != "Teacher")
                {
                    return Forbid();
                }

                // Admin sadece kendi bölümündeki öğretmenleri görebilir
                if (currentUserRole == "Admin" && currentUserDepartmentId.HasValue)
                {
                    query = query.Where(u => u.DepartmentId == currentUserDepartmentId.Value);
                }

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
                        CourseCount = u.TeacherCourses.Count(c => c.IsActive)
                    })
                    .OrderBy(u => u.FullName)
                    .ToListAsync();

                return Ok(ApiResponseDto<List<TeacherDto>>.SuccessResult(teachers));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<TeacherDto>>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        // Öğrencileri getir
        [HttpGet("students")]
        public async Task<ActionResult<ApiResponseDto<List<StudentDto>>>> GetStudents()
        {
            try
            {
                var currentUserRole = GetCurrentUserRole();
                var currentUserDepartmentId = GetCurrentUserDepartmentId();

                IQueryable<User> query = _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .Where(u => u.UserType == "Student" && u.IsActive && u.IsEmailVerified);

                // Admin ve Teacher öğrencileri görebilir
                if (currentUserRole != "Admin" && currentUserRole != "Teacher")
                {
                    return Forbid();
                }

                // Kullanıcı kendi bölümündeki öğrencileri görebilir
                if (currentUserDepartmentId.HasValue)
                {
                    query = query.Where(u => u.DepartmentId == currentUserDepartmentId.Value);
                }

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
                        EnrolledCourseCount = u.StudentCourses.Count(sc => sc.IsActive)
                    })
                    .OrderBy(u => u.StudentNumber)
                    .ToListAsync();

                return Ok(ApiResponseDto<List<StudentDto>>.SuccessResult(students));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<StudentDto>>.ErrorResult("Sunucu hatası", ex.Message));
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
                return StatusCode(500, ApiResponseDto<List<AdminDto>>.ErrorResult("Sunucu hatası", ex.Message));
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
                return StatusCode(500, ApiResponseDto<DepartmentUsersDto>.ErrorResult("Sunucu hatası", ex.Message));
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

                return Ok(ApiResponseDto<UserDto>.SuccessResult(result, "Kullanıcı başarıyla güncellendi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<UserDto>.ErrorResult("Sunucu hatası", ex.Message));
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

                return Ok(ApiResponseDto<object>.SuccessResult(null, "Kullanıcı başarıyla silindi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }
    }
}