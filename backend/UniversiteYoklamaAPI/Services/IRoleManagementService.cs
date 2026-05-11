using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IRoleManagementService
    {

        Task<RoleChangeResultDto> PromoteTeacherToAdminAsync(PromoteToAdminDto dto, int promoterId, int promoterFacultyId);

        Task<RoleChangeResultDto> DemoteAdminToTeacherAsync(DemoteToTeacherDto dto, int promoterId, int promoterFacultyId);

        Task<List<FacultyTeacherDto>> GetFacultyTeachersAsync(int facultyId);

        Task<List<FacultyAdminDto>> GetFacultyAdminsAsync(int facultyId);


        Task<RoleChangeResultDto> PromoteAdminToSuperAdminAsync(PromoteToSuperAdminDto dto, int promoterId);

        Task<RoleChangeResultDto> DemoteSuperAdminToTeacherAsync(int superAdminId, int promoterId);

        Task<List<SuperAdminListDto>> GetAllSuperAdminsAsync();

        Task<List<UserManagementDto>> GetAllAdminsAsync();

        Task<UserRoleDistributionDto> GetUserRoleDistributionAsync();


        Task<UserStatusResultDto> ToggleUserStatusAsync(ToggleUserStatusDto dto, int currentUserId, string currentUserRole);

        Task<UserManagementDto?> GetUserDetailsAsync(int userId);

        Task<bool> CanPromoteUserAsync(int userId, string targetRole, int? facultyId = null);
    }
}
