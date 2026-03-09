using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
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
    public class FacultiesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IMemoryCache _cache;
        private const string CacheKey = "faculties_all";

        public FacultiesController(ApplicationDbContext context, IAuditLogService auditLogService, IMemoryCache cache)
        {
            _context = context;
            _auditLogService = auditLogService;
            _cache = cache;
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

        // Tüm fakülteleri getir (1 saatlik sunucu tarafı önbellek)
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<ApiResponseDto<List<FacultyDto>>>> GetFaculties()
        {
            try
            {
                var faculties = await _cache.GetOrCreateAsync(CacheKey, async entry =>
                {
                    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(1);
                    return await _context.Faculties
                        .Include(f => f.Departments)
                        .Where(f => f.IsActive)
                        .OrderBy(f => f.Name)
                        .Select(f => new FacultyDto
                        {
                            Id = f.Id,
                            Name = f.Name,
                            Code = f.Code,
                            IsActive = f.IsActive,
                            CreatedDate = f.CreatedDate,
                            DepartmentCount = f.Departments.Count(d => d.IsActive)
                        })
                        .ToListAsync();
                });

                return Ok(ApiResponseDto<List<FacultyDto>>.SuccessResult(faculties ?? []));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<FacultyDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        // Fakülte ile birlikte bölümleri getir
        [HttpGet("{id}/with-departments")]
        [AllowAnonymous]
        public async Task<ActionResult<ApiResponseDto<FacultyWithDepartmentsDto>>> GetFacultyWithDepartments(int id)
        {
            try
            {
                var faculty = await _context.Faculties
                    .Include(f => f.Departments)
                    .Where(f => f.Id == id && f.IsActive)
                    .Select(f => new FacultyWithDepartmentsDto
                    {
                        Id = f.Id,
                        Name = f.Name,
                        Code = f.Code,
                        Departments = f.Departments
                            .Where(d => d.IsActive)
                            .Select(d => new DepartmentSimpleDto
                            {
                                Id = d.Id,
                                Name = d.Name,
                                Code = d.Code
                            })
                            .OrderBy(d => d.Name)
                            .ToList()
                    })
                    .FirstOrDefaultAsync();

                if (faculty == null)
                {
                    return NotFound(ApiResponseDto<FacultyWithDepartmentsDto>.ErrorResult("Fakülte bulunamadı."));
                }

                return Ok(ApiResponseDto<FacultyWithDepartmentsDto>.SuccessResult(faculty));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<FacultyWithDepartmentsDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // Fakültenin bölümlerini getir
        [HttpGet("{facultyId}/departments")]
        [AllowAnonymous]
        public async Task<ActionResult<ApiResponseDto<List<DepartmentDto>>>> GetFacultyDepartments(int facultyId)
        {
            try
            {
                var departments = await _context.Departments
                    .Where(d => d.FacultyId == facultyId && d.IsActive)
                    .OrderBy(d => d.Name)
                    .Select(d => new DepartmentDto
                    {
                        Id = d.Id,
                        Name = d.Name,
                        Code = d.Code,
                        IsActive = d.IsActive,
                        CreatedDate = d.CreatedDate,
                        CourseCount = d.Courses.Count(c => c.IsActive)
                    })
                    .ToListAsync();

                return Ok(ApiResponseDto<List<DepartmentDto>>.SuccessResult(departments));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<DepartmentDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        // Fakülte oluştur (Sadece Danışman Öğretmen)
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<FacultyDto>>> CreateFaculty([FromBody] CreateFacultyDto facultyDto)
        {
            try
            {
                // Aynı isimde fakülte var mı kontrol et
                var existingFaculty = await _context.Faculties
                    .FirstOrDefaultAsync(f => f.Name == facultyDto.Name && f.IsActive);

                if (existingFaculty != null)
                {
                    return BadRequest(ApiResponseDto<FacultyDto>.ErrorResult("Bu isimde bir fakülte zaten mevcut."));
                }

                var faculty = new Faculty
                {
                    Name = facultyDto.Name,
                    Code = facultyDto.Code
                };

                _context.Faculties.Add(faculty);
                await _context.SaveChangesAsync();
                _cache.Remove(CacheKey);

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.FacultyCreated, userId,
                    $"{faculty.Name} ({faculty.Code}) fakültesi oluşturuldu",
                    HttpContext, entityType: "Faculty", entityId: faculty.Id);

                var result = new FacultyDto
                {
                    Id = faculty.Id,
                    Name = faculty.Name,
                    Code = faculty.Code,
                    IsActive = faculty.IsActive,
                    CreatedDate = faculty.CreatedDate,
                    DepartmentCount = 0
                };

                return Ok(ApiResponseDto<FacultyDto>.SuccessResult(result, "Fakülte başarıyla oluşturuldu."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<FacultyDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // Fakülte güncelle (Sadece Danışman Öğretmen)
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<FacultyDto>>> UpdateFaculty(int id, [FromBody] UpdateFacultyDto updateDto)
        {
            try
            {
                var faculty = await _context.Faculties
                    .Include(f => f.Departments)
                    .FirstOrDefaultAsync(f => f.Id == id && f.IsActive);

                if (faculty == null)
                {
                    return NotFound(ApiResponseDto<FacultyDto>.ErrorResult("Fakülte bulunamadı."));
                }

                faculty.Name = updateDto.Name;
                faculty.Code = updateDto.Code;

                await _context.SaveChangesAsync();
                _cache.Remove(CacheKey);

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.FacultyUpdated, userId,
                    $"{faculty.Name} ({faculty.Code}) fakültesi güncellendi",
                    HttpContext, entityType: "Faculty", entityId: faculty.Id);

                var result = new FacultyDto
                {
                    Id = faculty.Id,
                    Name = faculty.Name,
                    Code = faculty.Code,
                    IsActive = faculty.IsActive,
                    CreatedDate = faculty.CreatedDate,
                    DepartmentCount = faculty.Departments.Count(d => d.IsActive)
                };

                return Ok(ApiResponseDto<FacultyDto>.SuccessResult(result, "Fakülte başarıyla güncellendi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<FacultyDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // Fakülte sil (Sadece Danışman Öğretmen)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<object>>> DeleteFaculty(int id)
        {
            try
            {
                var faculty = await _context.Faculties
                    .Include(f => f.Departments)
                    .FirstOrDefaultAsync(f => f.Id == id && f.IsActive);

                if (faculty == null)
                {
                    return NotFound(ApiResponseDto<object>.ErrorResult("Fakülte bulunamadı."));
                }

                // Alt bölümleri varsa silme
                if (faculty.Departments.Any(d => d.IsActive))
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult("Bu fakülteye bağlı aktif bölümler bulunduğu için silinemez."));
                }

                faculty.IsActive = false;
                await _context.SaveChangesAsync();
                _cache.Remove(CacheKey);

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.FacultyDeleted, userId,
                    $"{faculty.Name} ({faculty.Code}) fakültesi silindi",
                    HttpContext, entityType: "Faculty", entityId: faculty.Id);

                return Ok(ApiResponseDto<object>.SuccessResult(null, "Fakülte başarıyla silindi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası"));
            }
        }
    }
}