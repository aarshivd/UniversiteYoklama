using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using System.Linq;
using System.Threading.Tasks;
using UniversiteYoklamaAPI.Services;

// ILogger kullanmak için bu using ifadesini ekleyelim (Claude'un önerdiği kod parçası hata kaydı içeriyordu)
using Microsoft.Extensions.Logging;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class DepartmentsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IAuditLogService _auditLogService;
        // Eğer GetDepartments metodu içinde loglama yapılacaksa ILogger eklenmeli
        // private readonly ILogger<DepartmentsController> _logger;

        public DepartmentsController(ApplicationDbContext context, IAuditLogService auditLogService /*, ILogger<DepartmentsController> logger */)
        {
            _context = context;
            _auditLogService = auditLogService;
            // _logger = logger;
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

                IQueryable<Department> query = _context.Departments
                    .Include(d => d.Faculty) // Yeni eklenen Include
                    .Include(d => d.Courses)
                    .Where(d => d.IsActive);

                // Admin sadece kendi bölümünü görebilir
                if (userRole == "Admin")
                {
                    // DepartmentId claim'ini doğrudan kullanmak yerine Claude'un istediği gibi User tablosundan çekelim
                    var admin = await _context.Users
                        .Where(u => u.Id == currentUserId)
                        .Select(u => new { u.DepartmentId })
                        .FirstOrDefaultAsync();

                    if (admin?.DepartmentId != null)
                    {
                        query = query.Where(d => d.Id == admin.DepartmentId);
                    }
                    else
                    {
                        // Admin'ın bölümü yoksa boş liste dönmeli, ancak bu Forbid() da olabilir. 
                        // Mevcut yapıda boş liste döndürmeyi tercih edelim.
                        query = query.Where(d => false); // Sonucu boşalt
                    }
                }

                var departments = await query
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

                return Ok(ApiResponseDto<List<DepartmentDto>>.SuccessResult(departments));
            }
            catch (Exception ex)
            {
                // _logger.LogError(ex, "Error fetching departments"); // Eğer ILogger kullanılıyorsa
                return StatusCode(500, ApiResponseDto<List<DepartmentDto>>.ErrorResult("Sunucu hatası", ex.Message));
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
                return StatusCode(500, ApiResponseDto<DepartmentDto>.ErrorResult("Sunucu hatası", ex.Message));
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
                return StatusCode(500, ApiResponseDto<DepartmentDto>.ErrorResult("Sunucu hatası", ex.Message));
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
                return StatusCode(500, ApiResponseDto<DepartmentDto>.ErrorResult("Sunucu hatası", ex.Message));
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

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.DepartmentDeleted, userId,
                    $"{department.Name} ({department.Code}) bölümü silindi",
                    HttpContext, entityType: "Department", entityId: department.Id);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Bölüm başarıyla kaldırıldı."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }
    }
}