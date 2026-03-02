using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// SuperAdmin (Dekan) servisi arayüzü
    /// Fakülte yönetimi ve raporlama işlemleri için
    /// </summary>
    public interface ISuperAdminService
    {
        // ============================================
        // BÖLÜM YÖNETİMİ
        // ============================================

        /// <summary>
        /// Fakülte içinde yeni bölüm oluşturur
        /// </summary>
        Task<DepartmentDetailDto> CreateDepartmentAsync(SuperAdminCreateDepartmentDto dto, int facultyId, int creatorId);

        /// <summary>
        /// Bölüm bilgilerini günceller
        /// </summary>
        Task<DepartmentDetailDto> UpdateDepartmentAsync(int departmentId, SuperAdminUpdateDepartmentDto dto, int facultyId);

        /// <summary>
        /// Bölümü siler (soft delete)
        /// </summary>
        Task<bool> DeleteDepartmentAsync(int departmentId, int facultyId);

        /// <summary>
        /// Fakültedeki tüm bölümleri listeler
        /// </summary>
        Task<List<DepartmentDetailDto>> GetFacultyDepartmentsAsync(int facultyId);

        /// <summary>
        /// Bölüm detaylarını getirir
        /// </summary>
        Task<DepartmentDetailDto?> GetDepartmentDetailAsync(int departmentId, int facultyId);

        // ============================================
        // FAKÜLTE RAPORLARI
        // ============================================

        /// <summary>
        /// Fakülte genel devamsızlık özetini getirir
        /// </summary>
        Task<FacultyAttendanceOverviewDto> GetFacultyAttendanceOverviewAsync(int facultyId);

        /// <summary>
        /// Fakültedeki tüm derslerin devamsızlık detaylarını getirir
        /// </summary>
        Task<List<FacultyCourseAttendanceDto>> GetFacultyCourseAttendanceAsync(int facultyId, int? departmentId = null);

        /// <summary>
        /// Bölüm bazında devamsızlık özetini getirir
        /// </summary>
        Task<DepartmentAttendanceSummaryDto?> GetDepartmentAttendanceSummaryAsync(int departmentId, int facultyId);

        /// <summary>
        /// Fakültedeki risk altındaki öğrencileri listeler
        /// </summary>
        Task<List<FacultyStudentRiskDetailDto>> GetFacultyStudentsAtRiskAsync(int facultyId, int? departmentId = null);

        // ============================================
        // KULLANICI YÖNETİMİ
        // ============================================

        /// <summary>
        /// Fakültedeki tüm kullanıcıları listeler
        /// </summary>
        Task<List<UserManagementDto>> GetFacultyUsersAsync(int facultyId, string? userType = null);

        /// <summary>
        /// Fakültedeki öğretmenleri listeler (terfi edilebilir olanları belirler)
        /// </summary>
        Task<List<FacultyTeacherDto>> GetPromotableTeachersAsync(int facultyId);

        /// <summary>
        /// Bölüme danışman atar (öğretmeni admin yapar)
        /// </summary>
        Task<RoleChangeResultDto> AssignDepartmentAdvisorAsync(int teacherId, int departmentId, int superAdminId, int facultyId);

        /// <summary>
        /// Bölüm danışmanını kaldırır (admin'i öğretmen yapar)
        /// </summary>
        Task<RoleChangeResultDto> RemoveDepartmentAdvisorAsync(int adminId, int superAdminId, int facultyId);

        // ============================================
        // TAM KAPSAMLI RAPOR
        // ============================================

        /// <summary>
        /// Fakültenin tam kapsamlı raporunu getirir (PDF/Excel export için)
        /// Hiyerarşi: Fakülte → Bölümler → Dersler → Oturumlar
        /// </summary>
        Task<FacultyCompleteReportDto> GetFacultyCompleteReportAsync(int facultyId);
    }
}