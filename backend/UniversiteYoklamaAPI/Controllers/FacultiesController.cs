using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class FacultiesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IMemoryCache _cache;
        private const string CacheKey = "faculties_all";

        public FacultiesController(ApplicationDbContext context, IMemoryCache cache)
        {
            _context = context;
            _cache = cache;
        }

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
                            Type = f.Type,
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
                        Type = f.Type,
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
    }
}
