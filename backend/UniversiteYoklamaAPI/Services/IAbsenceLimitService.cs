using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAbsenceLimitService
    {
        Task<StudentAbsenceLimitDto> GetStudentAbsenceLimitAsync(
            int studentId, int courseId, int? semesterId = null);

        Task<List<StudentAbsenceLimitDto>> GetStudentAllAbsenceLimitsAsync(
            int studentId, int? semesterId = null);

        Task<List<StudentAbsenceLimitDto>> GetCourseAbsenceLimitsAsync(
            int courseId, int? semesterId = null);

        Task<List<StudentAbsenceLimitDto>> GetAtRiskStudentsAsync(
            int? departmentId = null, int? semesterId = null);

        Task<bool> ResetFailedByAbsenceAsync(int studentId, int courseId);
    }
}
