using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class DepartmentsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IMemoryCache _cache;

        public DepartmentsController(ApplicationDbContext context, IMemoryCache cache)
        {
            _context = context;
            _cache = cache;
        }

        private const string DeptCacheKeyAll = "departments_all";

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("Geçerli kullanıcı kimliği bulunamadı.");
            }
            return userId;
        }

        [HttpGet]
        public async Task<ActionResult<ApiResponseDto<List<DepartmentDto>>>> GetAllDepartments()
        {
            try
            {
                var userRole = User.FindFirstValue(ClaimTypes.Role);
                var currentUserId = GetCurrentUserId();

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
    }
}
