using UniversiteYoklamaAPI.DTOs;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace UniversiteYoklamaAPI.Services
{
    public interface IDashboardService
    {
        Task<AdminDashboardDto> GetAdminDashboardAsync();
        Task<AdminDepartmentDashboardDto> GetAdminDepartmentDashboardAsync(int userId, int departmentId, int? semesterId = null);
        Task<TeacherDashboardDto> GetTeacherDashboardAsync(int teacherId, int? semesterId = null);
        Task<StudentDashboardDto> GetStudentDashboardAsync(int studentId, int? semesterId = null);
        Task<List<TodaySessionDto>> GetTodayDepartmentSessionsAsync(int departmentId);
        Task<DepartmentStatsDto> GetDepartmentStatsAsync(int departmentId);
        Task<AttendanceStatsDto> GetAttendanceStatsAsync(int departmentId, DateTime? startDate, DateTime? endDate);
        Task<List<ActivityLogDto>> GetDepartmentActivitiesAsync(int departmentId, int limit);
        Task<List<ActivityLogDto>> GetTeacherActivitiesAsync(int teacherId, int limit);
        Task<List<ActivityLogDto>> GetStudentActivitiesAsync(int studentId, int limit);
    }
}
