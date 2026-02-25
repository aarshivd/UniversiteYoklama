using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// AlfaAdmin (Rektör) servisi arayüzü
    /// Üniversite geneli yönetim ve raporlama işlemleri için
    /// </summary>
    public interface IAlfaAdminService
    {
        // ============================================
        // ÜNİVERSİTE RAPORLARI
        // ============================================

        /// <summary>
        /// Üniversite genel devamsızlık özetini getirir
        /// </summary>
        Task<UniversityAttendanceOverviewDto> GetUniversityAttendanceOverviewAsync();

        /// <summary>
        /// Tüm fakültelerin devamsızlık özetlerini getirir
        /// </summary>
        Task<List<FacultyAttendanceSummaryDto>> GetAllFacultyAttendanceSummariesAsync();

        /// <summary>
        /// Belirli bir fakültenin detaylı devamsızlık raporunu getirir
        /// </summary>
        Task<FacultyAttendanceOverviewDto> GetFacultyDetailedReportAsync(int facultyId);

        /// <summary>
        /// Üniversite genelinde risk altındaki öğrencileri listeler
        /// </summary>
        Task<List<StudentRiskDto>> GetUniversityStudentsAtRiskAsync(int? facultyId = null, int? departmentId = null);

        /// <summary>
        /// Tüm derslerin devamsızlık detaylarını getirir
        /// </summary>
        Task<List<FacultyCourseAttendanceDto>> GetAllCoursesAttendanceAsync(int? facultyId = null, int? departmentId = null);

        // ============================================
        // KULLANICI VE ROL YÖNETİMİ
        // ============================================

        /// <summary>
        /// Kullanıcı rol dağılımını getirir
        /// </summary>
        Task<UserRoleDistributionDto> GetUserRoleDistributionAsync();

        /// <summary>
        /// Tüm SuperAdminleri (Dekanları) listeler
        /// </summary>
        Task<List<SuperAdminListDto>> GetAllSuperAdminsAsync();

        /// <summary>
        /// Tüm Adminleri (Bölüm Danışmanları) listeler
        /// </summary>
        Task<List<UserManagementDto>> GetAllAdminsAsync(int? facultyId = null);

        /// <summary>
        /// Tüm Öğretmenleri listeler
        /// </summary>
        Task<List<UserManagementDto>> GetAllTeachersAsync(int? facultyId = null, int? departmentId = null);

        /// <summary>
        /// Dekan atanabilecek Adminleri listeler
        /// </summary>
        Task<List<UserManagementDto>> GetPromotableToSuperAdminAsync();

        /// <summary>
        /// Fakülteye dekan atar (Admin'i SuperAdmin yapar)
        /// </summary>
        Task<RoleChangeResultDto> AssignFacultyDeanAsync(int adminId, int facultyId, int alfaAdminId);

        /// <summary>
        /// Fakülte dekanını kaldırır (SuperAdmin'i Admin yapar)
        /// </summary>
        Task<RoleChangeResultDto> RemoveFacultyDeanAsync(int superAdminId, int targetDepartmentId, int alfaAdminId);

        /// <summary>
        /// Dekanı farklı bir fakülteye atar (SuperAdmin kalır, fakülte değişir)
        /// </summary>
        Task<RoleChangeResultDto> ReassignFacultyDeanAsync(int superAdminId, int newFacultyId, int alfaAdminId);

        /// <summary>
        /// Veri tutarsızlıklarını düzeltir (SuperAdmin olan kullanıcıların Faculty.DeanId'lerini senkronize eder)
        /// </summary>
        Task<int> FixDeanAssignmentsAsync();

        /// <summary>
        /// Öğretmeni Danışman (Admin) yapar
        /// </summary>
        Task<RoleChangeResultDto> PromoteTeacherToAdminAsync(int teacherId, int departmentId, int alfaAdminId);

        /// <summary>
        /// Danışmanı (Admin) Öğretmene düşürür
        /// </summary>
        Task<RoleChangeResultDto> DemoteAdminToTeacherAsync(int adminId, int alfaAdminId);

        // ============================================
        // FAKÜLTE YÖNETİMİ
        // ============================================

        /// <summary>
        /// Tüm fakülteleri listeler
        /// </summary>
        Task<List<FacultyDetailDto>> GetAllFacultiesAsync();

        /// <summary>
        /// Fakülte detaylarını getirir
        /// </summary>
        Task<FacultyDetailDto?> GetFacultyDetailAsync(int facultyId);

        /// <summary>
        /// Yeni fakülte oluşturur
        /// </summary>
        Task<FacultyDetailDto> CreateFacultyAsync(CreateFacultyDto dto, int creatorId);

        /// <summary>
        /// Fakülte bilgilerini günceller
        /// </summary>
        Task<FacultyDetailDto> UpdateFacultyAsync(int facultyId, UpdateFacultyDto dto);

        /// <summary>
        /// Fakülteyi siler (soft delete)
        /// </summary>
        Task<bool> DeleteFacultyAsync(int facultyId);

        // ============================================
        // SİSTEM YÖNETİMİ
        // ============================================

        /// <summary>
        /// Sistem istatistiklerini getirir
        /// </summary>
        Task<SystemStatisticsDto> GetSystemStatisticsAsync();

        /// <summary>
        /// Aktiflik durumuna göre tüm kullanıcıları listeler
        /// </summary>
        Task<List<UserManagementDto>> GetUsersByStatusAsync(bool? isActive = null, bool? isEmailVerified = null, string? userType = null);
    }
}