using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class RoleManagementController : ControllerBase
    {
        private readonly IRoleManagementService _roleManagementService;
        private readonly ILogger<RoleManagementController> _logger;

        public RoleManagementController(IRoleManagementService roleManagementService, ILogger<RoleManagementController> logger)
        {
            _roleManagementService = roleManagementService;
            _logger = logger;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                throw new UnauthorizedAccessException("Kullanıcı kimliği bulunamadı.");
            }
            return userId;
        }

        private int? GetCurrentUserFacultyId()
        {
            var facultyIdClaim = User.FindFirstValue("FacultyId");
            if (string.IsNullOrEmpty(facultyIdClaim) || !int.TryParse(facultyIdClaim, out var facultyId))
            {
                return null;
            }
            return facultyId;
        }

        private string GetCurrentUserRole()
        {
            return User.FindFirstValue(ClaimTypes.Role) ?? "";
        }

        // ============================================
        // KULLANICI DETAY VE DURUM İŞLEMLERİ
        // ============================================

        /// <summary>
        /// Kullanıcı detaylarını getirir
        /// </summary>
        [HttpGet("users/{userId}")]
        [Authorize(Policy = "AdminOrAbove")]
        public async Task<ActionResult<ApiResponseDto<UserManagementDto>>> GetUserDetails(int userId)
        {
            try
            {
                var user = await _roleManagementService.GetUserDetailsAsync(userId);
                if (user == null)
                {
                    return NotFound(ApiResponseDto<UserManagementDto>.ErrorResult("Kullanıcı bulunamadı."));
                }
                return Ok(ApiResponseDto<UserManagementDto>.SuccessResult(user));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Kullanıcı detayları alınırken hata oluştu");
                return StatusCode(500, ApiResponseDto<UserManagementDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Kullanıcıyı aktif/pasif yapar
        /// </summary>
        [HttpPost("users/toggle-status")]
        [Authorize(Policy = "AdminOrAbove")]
        public async Task<ActionResult<ApiResponseDto<UserStatusResultDto>>> ToggleUserStatus([FromBody] ToggleUserStatusDto dto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var currentUserRole = GetCurrentUserRole();
                
                var result = await _roleManagementService.ToggleUserStatusAsync(dto, currentUserId, currentUserRole);
                
                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<UserStatusResultDto>.ErrorResult(result.Message ?? "İşlem başarısız."));
                }

                return Ok(ApiResponseDto<UserStatusResultDto>.SuccessResult(result, result.Message ?? "İşlem başarılı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Kullanıcı durumu değiştirilirken hata oluştu");
                return StatusCode(500, ApiResponseDto<UserStatusResultDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Kullanıcı rol dağılımını getirir
        /// </summary>
        [HttpGet("role-distribution")]
        [Authorize(Policy = "SuperAdminOrAbove")]
        public async Task<ActionResult<ApiResponseDto<UserRoleDistributionDto>>> GetRoleDistribution()
        {
            try
            {
                var distribution = await _roleManagementService.GetUserRoleDistributionAsync();
                return Ok(ApiResponseDto<UserRoleDistributionDto>.SuccessResult(distribution));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Rol dağılımı alınırken hata oluştu");
                return StatusCode(500, ApiResponseDto<UserRoleDistributionDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Kullanıcının terfi edilebilir olup olmadığını kontrol eder
        /// </summary>
        [HttpGet("users/{userId}/can-promote/{targetRole}")]
        [Authorize(Policy = "SuperAdminOrAbove")]
        public async Task<ActionResult<ApiResponseDto<bool>>> CanPromoteUser(int userId, string targetRole)
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var canPromote = await _roleManagementService.CanPromoteUserAsync(userId, targetRole, facultyId);
                return Ok(ApiResponseDto<bool>.SuccessResult(canPromote));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Terfi kontrolü yapılırken hata oluştu");
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        // ============================================
        // SUPERADMIN TERFİ/TENZİL İŞLEMLERİ
        // ============================================

        /// <summary>
        /// Öğretmeni Admin'e terfi ettirir (SuperAdmin tarafından)
        /// </summary>
        [HttpPost("promote/teacher-to-admin")]
        [Authorize(Policy = "SuperAdminOnly")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> PromoteTeacherToAdmin([FromBody] PromoteToAdminDto dto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var facultyId = GetCurrentUserFacultyId();

                if (!facultyId.HasValue)
                {
                    return Forbid("Fakülte bilgisi bulunamadı.");
                }

                var result = await _roleManagementService.PromoteTeacherToAdminAsync(dto, currentUserId, facultyId.Value);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Terfi başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Terfi başarılı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Öğretmen terfi edilirken hata oluştu");
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Admin'i Teacher'a tenzil ettirir (SuperAdmin tarafından)
        /// </summary>
        [HttpPost("demote/admin-to-teacher")]
        [Authorize(Policy = "SuperAdminOnly")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> DemoteAdminToTeacher([FromBody] DemoteToTeacherDto dto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var facultyId = GetCurrentUserFacultyId();

                if (!facultyId.HasValue)
                {
                    return Forbid("Fakülte bilgisi bulunamadı.");
                }

                var result = await _roleManagementService.DemoteAdminToTeacherAsync(dto, currentUserId, facultyId.Value);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Tenzil başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Tenzil başarılı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin tenzil edilirken hata oluştu");
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Fakültedeki öğretmenleri listeler (SuperAdmin tarafından)
        /// </summary>
        [HttpGet("faculty/teachers")]
        [Authorize(Policy = "SuperAdminOnly")]
        public async Task<ActionResult<ApiResponseDto<List<FacultyTeacherDto>>>> GetFacultyTeachers()
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();

                if (!facultyId.HasValue)
                {
                    return Forbid("Fakülte bilgisi bulunamadı.");
                }

                var teachers = await _roleManagementService.GetFacultyTeachersAsync(facultyId.Value);
                return Ok(ApiResponseDto<List<FacultyTeacherDto>>.SuccessResult(teachers));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülte öğretmenleri listelenirken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<FacultyTeacherDto>>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Fakültedeki adminleri listeler (SuperAdmin tarafından)
        /// </summary>
        [HttpGet("faculty/admins")]
        [Authorize(Policy = "SuperAdminOnly")]
        public async Task<ActionResult<ApiResponseDto<List<FacultyAdminDto>>>> GetFacultyAdmins()
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();

                if (!facultyId.HasValue)
                {
                    return Forbid("Fakülte bilgisi bulunamadı.");
                }

                var admins = await _roleManagementService.GetFacultyAdminsAsync(facultyId.Value);
                return Ok(ApiResponseDto<List<FacultyAdminDto>>.SuccessResult(admins));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülte adminleri listelenirken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<FacultyAdminDto>>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        // ============================================
        // ALFA ADMIN TERFİ/TENZİL İŞLEMLERİ
        // ============================================

        /// <summary>
        /// Admin'i SuperAdmin'e terfi ettirir (AlfaAdmin tarafından)
        /// </summary>
        [HttpPost("promote/admin-to-superadmin")]
        [Authorize(Policy = "AlfaAdminOnly")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> PromoteAdminToSuperAdmin([FromBody] PromoteToSuperAdminDto dto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var result = await _roleManagementService.PromoteAdminToSuperAdminAsync(dto, currentUserId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Terfi başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Terfi başarılı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin SuperAdmin'e terfi edilirken hata oluştu");
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// SuperAdmin'i Admin'e tenzil ettirir (AlfaAdmin tarafından)
        /// </summary>
        [HttpPost("demote/superadmin-to-admin")]
        [Authorize(Policy = "AlfaAdminOnly")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> DemoteSuperAdminToAdmin([FromBody] DemoteToAdminDto dto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var result = await _roleManagementService.DemoteSuperAdminToAdminAsync(dto, currentUserId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Tenzil başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Tenzil başarılı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SuperAdmin tenzil edilirken hata oluştu");
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Tüm SuperAdminleri listeler (AlfaAdmin tarafından)
        /// </summary>
        [HttpGet("superadmins")]
        [Authorize(Policy = "AlfaAdminOnly")]
        public async Task<ActionResult<ApiResponseDto<List<SuperAdminListDto>>>> GetAllSuperAdmins()
        {
            try
            {
                var superAdmins = await _roleManagementService.GetAllSuperAdminsAsync();
                return Ok(ApiResponseDto<List<SuperAdminListDto>>.SuccessResult(superAdmins));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SuperAdmin listesi alınırken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<SuperAdminListDto>>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Tüm Adminleri listeler (AlfaAdmin tarafından)
        /// </summary>
        [HttpGet("admins")]
        [Authorize(Policy = "AlfaAdminOnly")]
        public async Task<ActionResult<ApiResponseDto<List<UserManagementDto>>>> GetAllAdmins()
        {
            try
            {
                var admins = await _roleManagementService.GetAllAdminsAsync();
                return Ok(ApiResponseDto<List<UserManagementDto>>.SuccessResult(admins));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin listesi alınırken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<UserManagementDto>>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }
    }
}