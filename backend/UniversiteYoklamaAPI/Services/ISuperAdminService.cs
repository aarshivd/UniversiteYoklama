using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface ISuperAdminService
    {

        Task<DepartmentDetailDto> CreateDepartmentAsync(SuperAdminCreateDepartmentDto dto, int facultyId, int creatorId);

        Task<DepartmentDetailDto> UpdateDepartmentAsync(int departmentId, SuperAdminUpdateDepartmentDto dto, int facultyId);

        Task<bool> DeleteDepartmentAsync(int departmentId, int facultyId);

        Task<List<DepartmentDetailDto>> GetFacultyDepartmentsAsync(int facultyId);

        Task<DepartmentDetailDto?> GetDepartmentDetailAsync(int departmentId, int facultyId);


        Task<FacultyAttendanceOverviewDto> GetFacultyAttendanceOverviewAsync(int facultyId);

        Task<List<FacultyCourseAttendanceDto>> GetFacultyCourseAttendanceAsync(int facultyId, int? departmentId = null);

        Task<DepartmentAttendanceSummaryDto?> GetDepartmentAttendanceSummaryAsync(int departmentId, int facultyId);

        Task<List<FacultyStudentRiskDetailDto>> GetFacultyStudentsAtRiskAsync(int facultyId, int? departmentId = null);


        Task<List<UserManagementDto>> GetFacultyUsersAsync(int facultyId, string? userType = null);

        Task<List<FacultyTeacherDto>> GetPromotableTeachersAsync(int facultyId);

        Task<RoleChangeResultDto> AssignDepartmentAdvisorAsync(int teacherId, int departmentId, int superAdminId, int facultyId);

        Task<RoleChangeResultDto> RemoveDepartmentAdvisorAsync(int adminId, int superAdminId, int facultyId);


        Task<FacultyCompleteReportDto> GetFacultyCompleteReportAsync(int facultyId);
    }
}
