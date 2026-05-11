using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAlfaAdminService
    {

        Task<UniversityAttendanceOverviewDto> GetUniversityAttendanceOverviewAsync();

        Task<List<FacultyAttendanceSummaryDto>> GetAllFacultyAttendanceSummariesAsync();

        Task<FacultyAttendanceOverviewDto> GetFacultyDetailedReportAsync(int facultyId);

        Task<List<StudentRiskDto>> GetUniversityStudentsAtRiskAsync(int? facultyId = null, int? departmentId = null);

        Task<List<FacultyCourseAttendanceDto>> GetAllCoursesAttendanceAsync(int? facultyId = null, int? departmentId = null);


        Task<UserRoleDistributionDto> GetUserRoleDistributionAsync();

        Task<List<SuperAdminListDto>> GetAllSuperAdminsAsync();

        Task<List<UserManagementDto>> GetAllAdminsAsync(int? facultyId = null);

        Task<List<UserManagementDto>> GetAllTeachersAsync(int? facultyId = null, int? departmentId = null);

        Task<List<UserManagementDto>> GetPromotableToSuperAdminAsync();

        Task<RoleChangeResultDto> AssignFacultyDeanAsync(int adminId, int facultyId, int alfaAdminId);

        Task<RoleChangeResultDto> RemoveFacultyDeanAsync(int superAdminId, int alfaAdminId);

        Task<RoleChangeResultDto> ReassignFacultyDeanAsync(int superAdminId, int newFacultyId, int alfaAdminId);

        Task<int> FixDeanAssignmentsAsync();

        Task<RoleChangeResultDto> PromoteTeacherToAdminAsync(int teacherId, int departmentId, int alfaAdminId);

        Task<RoleChangeResultDto> DemoteAdminToTeacherAsync(int adminId, int alfaAdminId);


        Task<List<FacultyDetailDto>> GetAllFacultiesAsync();

        Task<FacultyDetailDto?> GetFacultyDetailAsync(int facultyId);

        Task<FacultyDetailDto> CreateFacultyAsync(CreateFacultyDto dto, int creatorId);

        Task<FacultyDetailDto> UpdateFacultyAsync(int facultyId, UpdateFacultyDto dto);

        Task<bool> DeleteFacultyAsync(int facultyId);


        Task<SystemStatisticsDto> GetSystemStatisticsAsync();

        Task<List<UserManagementDto>> GetUsersByStatusAsync(bool? isActive = null, bool? isEmailVerified = null, string? userType = null);
    }
}
