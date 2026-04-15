using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// Rol yönetimi servisi arayüzü
    /// Terfi, tenzil ve kullanıcı durum değişiklikleri için
    /// </summary>
    public interface IRoleManagementService
    {
        // ============================================
        // SUPERADMIN İŞLEMLERİ
        // ============================================

        /// <summary>
        /// Öğretmeni Admin'e (Bölüm Danışmanı) terfi ettirir
        /// </summary>
        Task<RoleChangeResultDto> PromoteTeacherToAdminAsync(PromoteToAdminDto dto, int promoterId, int promoterFacultyId);

        /// <summary>
        /// Admin'i Teacher'a tenzil ettirir
        /// </summary>
        Task<RoleChangeResultDto> DemoteAdminToTeacherAsync(DemoteToTeacherDto dto, int promoterId, int promoterFacultyId);

        /// <summary>
        /// Fakültedeki öğretmenleri listeler
        /// </summary>
        Task<List<FacultyTeacherDto>> GetFacultyTeachersAsync(int facultyId);

        /// <summary>
        /// Fakültedeki adminleri listeler
        /// </summary>
        Task<List<FacultyAdminDto>> GetFacultyAdminsAsync(int facultyId);

        // ============================================
        // ALFA ADMIN İŞLEMLERİ
        // ============================================

        /// <summary>
        /// Admin'i SuperAdmin'e (Dekan) terfi ettirir
        /// </summary>
        Task<RoleChangeResultDto> PromoteAdminToSuperAdminAsync(PromoteToSuperAdminDto dto, int promoterId);

        /// <summary>
        /// SuperAdmin'i (Dekan) Öğretmene tenzil ettirir
        /// </summary>
        Task<RoleChangeResultDto> DemoteSuperAdminToTeacherAsync(int superAdminId, int promoterId);

        /// <summary>
        /// Tüm SuperAdminleri listeler
        /// </summary>
        Task<List<SuperAdminListDto>> GetAllSuperAdminsAsync();

        /// <summary>
        /// Tüm Adminleri listeler
        /// </summary>
        Task<List<UserManagementDto>> GetAllAdminsAsync();

        /// <summary>
        /// Kullanıcı rol dağılımını getirir
        /// </summary>
        Task<UserRoleDistributionDto> GetUserRoleDistributionAsync();

        // ============================================
        // ORTAK İŞLEMLER
        // ============================================

        /// <summary>
        /// Kullanıcıyı aktif/pasif yapar
        /// </summary>
        Task<UserStatusResultDto> ToggleUserStatusAsync(ToggleUserStatusDto dto, int currentUserId, string currentUserRole);

        /// <summary>
        /// Kullanıcı detaylarını getirir
        /// </summary>
        Task<UserManagementDto?> GetUserDetailsAsync(int userId);

        /// <summary>
        /// Kullanıcının terfi edilebilir olup olmadığını kontrol eder
        /// </summary>
        Task<bool> CanPromoteUserAsync(int userId, string targetRole, int? facultyId = null);
    }
}