using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IReportService
    {
        
        Task<StudentAttendanceReportDto> GetStudentAttendanceReportAsync(
            int studentId, int courseId, ReportFilterDto? filter = null);

        Task<List<StudentAttendanceReportDto>> GetStudentAllCoursesReportAsync(
            int studentId, ReportFilterDto? filter = null, int? departmentId = null);

        Task<List<StudentCourseDetailReportDto>> GetStudentCoursesDetailedReportAsync(
            int studentId, ReportFilterDto? filter = null, int? departmentId = null);

        Task<List<StudentSessionDetailDto>> GetCourseSessionsForStudentAsync(
            int studentId, int courseId, int? departmentId = null);

        
        Task<CourseAttendanceReportDto> GetCourseAttendanceReportAsync(
            int courseId, ReportFilterDto? filter = null, int? departmentId = null);

        Task<List<CourseAttendanceReportDto>> GetTeacherCoursesReportAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null);

        Task<List<DetailedCourseReportDto>> GetDetailedTeacherCoursesReportAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null);

        Task<TeacherRiskSummaryDto> GetTeacherRiskSummaryAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null);

        
        Task<AdminReportDto> GetAdminReportAsync(
            DateTime? startDate, DateTime? endDate, int? departmentId = null);

        Task<AdminAttendanceReportDto> GetAdminDashboardReportAsync(
            ReportFilterDto? filter = null, int? departmentId = null);

        Task<List<CourseStatDto>> GetAllCoursesStatisticsAsync(
            ReportFilterDto? filter = null);

        Task<List<DetailedCourseReportDto>> GetDetailedAdminCoursesReportAsync(
            ReportFilterDto? filter = null, int? departmentId = null);

        Task<List<StudentAtRiskDetailDto>> GetStudentsAtRiskAsync(
            double minAttendancePercentage = 70.0, int? departmentId = null);

        Task<TeacherRiskSummaryDto> GetAdminRiskSummaryAsync(
            ReportFilterDto? filter = null, int? departmentId = null);

        Task<List<DepartmentReportDto>> GetDepartmentReportsAsync(
            ReportFilterDto? filter = null);

        
        Task<List<AttendanceDetailDto>> GetStudentAttendanceDetailsAsync(
            int studentId, int courseId, ReportFilterDto? filter = null);

        Task<SessionReportDto> GetSessionReportAsync(int sessionId, int? departmentId = null, int? userId = null);

        Task<DetailedSessionReportDto> GetDetailedSessionReportAsync(int sessionId, int? departmentId = null, int? userId = null);

        
        Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(int courseId);

        Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(
            int courseId, int? departmentId = null, int? teacherId = null);

        Task<List<RiskStudentDto>> GetAllRiskStudentsAsync(
            ReportFilterDto? filter = null);
        Task<List<AdminCourseOverviewDto>> GetAdminCoursesOverviewAsync(int? departmentId = null);
        Task<List<CourseSessionSummaryDto>> GetCourseSessionsSummaryAsync(int courseId, int? departmentId = null);
        Task<SessionAttendanceReportDto> GetSessionAttendanceDetailsAsync(int sessionId, int? departmentId = null, int? userId = null);
    
        Task<List<TeacherCourseOverviewDto>> GetTeacherCoursesOverviewAsync(int teacherId, int? departmentId = null);

        Task<List<TeacherSessionSummaryDto>> GetTeacherCourseSessionsSummaryAsync(
            int teacherId, int courseId, int? departmentId = null);

        Task<List<ExamAttendanceReportDto>> GetExamAttendanceReportAsync(
            int semesterId, int? departmentId = null, int? facultyId = null);

        Task<PagedResult<AdminCourseOverviewDto>> GetAdminCoursesOverviewPagedAsync(
            int page, int pageSize, string? sortBy, string? sortDir, int? departmentId = null);

        Task<PagedResult<StudentAtRiskDetailDto>> GetStudentsAtRiskPagedAsync(
            int page, int pageSize, double minAttendancePercentage, int? departmentId = null);

        Task<PagedResult<RiskStudentDto>> GetAllRiskStudentsPagedAsync(
            int page, int pageSize, string? sortBy, string? sortDir, ReportFilterDto? filter = null);
    }
}
