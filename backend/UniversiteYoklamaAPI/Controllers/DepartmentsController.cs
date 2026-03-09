using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class DepartmentsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IMemoryCache _cache;

        public DepartmentsController(ApplicationDbContext context, IAuditLogService auditLogService, IMemoryCache cache)
        {
            _context = context;
            _auditLogService = auditLogService;
            _cache = cache;
        }

        private const string DeptCacheKeyAll = "departments_all";

        private void InvalidateDepartmentsCache() => _cache.Remove(DeptCacheKeyAll);

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("Geçerli kullanıcı kimliği bulunamadı.");
            }
            return userId;
        }

        /// <summary>
        /// Tüm aktif bölümleri getirir. Admin rolü için sadece kendi bölümünü gösterir.
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<ApiResponseDto<List<DepartmentDto>>>> GetAllDepartments()
        {
            try
            {
                var userRole = User.FindFirstValue(ClaimTypes.Role);
                var currentUserId = GetCurrentUserId();

                // Admin sees only their own department — query is cheap, no cache needed
                if (userRole == "Admin")
                {
                    var admin = await _context.Users
                        .Where(u => u.Id == currentUserId)
                        .Select(u => new { u.DepartmentId })
                        .FirstOrDefaultAsync();

                    var adminQuery = _context.Departments
                        .Include(d => d.Faculty)
                        .Include(d => d.Courses)
                        .Where(d => d.IsActive);

                    if (admin?.DepartmentId != null)
                        adminQuery = adminQuery.Where(d => d.Id == admin.DepartmentId);
                    else
                        adminQuery = adminQuery.Where(d => false);

                    var adminDepts = await adminQuery
                        .Select(d => new DepartmentDto
                        {
                            Id = d.Id,
                            Name = d.Name,
                            Code = d.Code,
                            FacultyId = d.FacultyId,
                            FacultyName = d.Faculty != null ? d.Faculty.Name : null,
                            IsActive = d.IsActive,
                            CreatedDate = d.CreatedDate,
                            CourseCount = d.Courses.Count(c => c.IsActive)
                        })
                        .OrderBy(d => d.Name)
                        .ToListAsync();

                    return Ok(ApiResponseDto<List<DepartmentDto>>.SuccessResult(adminDepts));
                }

                // SuperAdmin/Teacher see all departments — cache for 30 minutes
                var departments = await _cache.GetOrCreateAsync(DeptCacheKeyAll, async entry =>
                {
                    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(30);
                    return await _context.Departments
                        .Include(d => d.Faculty)
                        .Include(d => d.Courses)
                        .Where(d => d.IsActive)
                        .Select(d => new DepartmentDto
                        {
                            Id = d.Id,
                            Name = d.Name,
                            Code = d.Code,
                            FacultyId = d.FacultyId,
                            FacultyName = d.Faculty != null ? d.Faculty.Name : null,
                            IsActive = d.IsActive,
                            CreatedDate = d.CreatedDate,
                            CourseCount = d.Courses.Count(c => c.IsActive)
                        })
                        .OrderBy(d => d.Name)
                        .AsNoTracking()
                        .ToListAsync();
                });

                return Ok(ApiResponseDto<List<DepartmentDto>>.SuccessResult(departments ?? []));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<DepartmentDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponseDto<DepartmentDto>>> GetDepartment(int id)
        {
            try
            {
                var department = await _context.Departments
                    .Include(d => d.Faculty)
                    .Where(d => d.Id == id && d.IsActive)
                    .Select(d => new DepartmentDto
                    {
                        Id = d.Id,
                        Name = d.Name,
                        Code = d.Code,
                        FacultyId = d.FacultyId,
                        FacultyName = d.Faculty != null ? d.Faculty.Name : null,
                        IsActive = d.IsActive,
                        CreatedDate = d.CreatedDate,
                        CourseCount = d.Courses.Count(c => c.IsActive)
                    })
                    .FirstOrDefaultAsync();

                if (department == null)
                {
                    return NotFound(ApiResponseDto<DepartmentDto>.ErrorResult("Bölüm bulunamadı."));
                }

                return Ok(ApiResponseDto<DepartmentDto>.SuccessResult(department));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<DepartmentDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<DepartmentDto>>> CreateDepartment([FromBody] CreateDepartmentDto departmentDto)
        {
            try
            {
                var department = new Department
                {
                    Name = departmentDto.Name,
                    Code = departmentDto.Code
                };

                _context.Departments.Add(department);
                await _context.SaveChangesAsync();
                InvalidateDepartmentsCache();

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.DepartmentCreated, userId,
                    $"{department.Name} ({department.Code}) bölümü oluşturuldu",
                    HttpContext, entityType: "Department", entityId: department.Id);

                var result = new DepartmentDto
                {
                    Id = department.Id,
                    Name = department.Name,
                    Code = department.Code,
                    IsActive = department.IsActive,
                    CreatedDate = department.CreatedDate,
                    CourseCount = 0
                };

                return Ok(ApiResponseDto<DepartmentDto>.SuccessResult(result, "Bölüm başarıyla oluşturuldu."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<DepartmentDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<DepartmentDto>>> UpdateDepartment(int id, [FromBody] UpdateDepartmentDto updateDto)
        {
            try
            {
                var department = await _context.Departments
                    .FirstOrDefaultAsync(d => d.Id == id && d.IsActive);

                if (department == null)
                {
                    return NotFound(ApiResponseDto<DepartmentDto>.ErrorResult("Bölüm bulunamadı."));
                }

                department.Name = updateDto.Name;
                department.Code = updateDto.Code;

                await _context.SaveChangesAsync();
                InvalidateDepartmentsCache();

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.DepartmentUpdated, userId,
                    $"{department.Name} ({department.Code}) bölümü güncellendi",
                    HttpContext, entityType: "Department", entityId: department.Id);

                var result = new DepartmentDto
                {
                    Id = department.Id,
                    Name = department.Name,
                    Code = department.Code,
                    IsActive = department.IsActive,
                    CreatedDate = department.CreatedDate,
                    CourseCount = department.Courses.Count(c => c.IsActive)
                };

                return Ok(ApiResponseDto<DepartmentDto>.SuccessResult(result, "Bölüm başarıyla güncellendi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<DepartmentDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteDepartment(int id)
        {
            try
            {
                var department = await _context.Departments
                    .Include(d => d.Courses)
                    .FirstOrDefaultAsync(d => d.Id == id && d.IsActive);

                if (department == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Bölüm bulunamadı."));
                }

                // Soft delete
                department.IsActive = false;
                await _context.SaveChangesAsync();
                InvalidateDepartmentsCache();

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.DepartmentDeleted, userId,
                    $"{department.Name} ({department.Code}) bölümü silindi",
                    HttpContext, entityType: "Department", entityId: department.Id);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Bölüm başarıyla kaldırıldı."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
            }
        }
    }
}