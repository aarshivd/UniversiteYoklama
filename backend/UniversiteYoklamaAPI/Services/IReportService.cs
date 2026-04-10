using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IReportService
    {
        // ============================================
        // ÖĞRENCİ RAPORLARI
        // ============================================
        
        /// <summary>
        /// Öğrencinin belirli bir dersteki yoklama raporunu getirir
        /// SessionType ve Classroom bilgilerini içerir
        /// </summary>
        Task<StudentAttendanceReportDto> GetStudentAttendanceReportAsync(
            int studentId, int courseId, ReportFilterDto? filter = null);

        /// <summary>
        /// Öğrencinin tüm derslerindeki yoklama raporlarını getirir
        /// </summary>
        Task<List<StudentAttendanceReportDto>> GetStudentAllCoursesReportAsync(
            int studentId, ReportFilterDto? filter = null, int? departmentId = null);

        /// <summary>
        /// Öğrencinin dersleri için detaylı rapor (devamsızlık limitleri dahil)
        /// </summary>
        Task<List<StudentCourseDetailReportDto>> GetStudentCoursesDetailedReportAsync(
            int studentId, ReportFilterDto? filter = null, int? departmentId = null);

        /// <summary>
        /// Öğrencinin bir dersteki tüm oturumları detaylı olarak getirir
        /// </summary>
        Task<List<StudentSessionDetailDto>> GetCourseSessionsForStudentAsync(
            int studentId, int courseId, int? departmentId = null);

        // ============================================
        // ÖĞRETMEN RAPORLARI
        // ============================================
        
        /// <summary>
        /// Dersin yoklama raporunu getirir (Teorik/Pratik ayrımı ile)
        /// </summary>
        Task<CourseAttendanceReportDto> GetCourseAttendanceReportAsync(
            int courseId, ReportFilterDto? filter = null, int? departmentId = null);

        /// <summary>
        /// Öğretmenin tüm derslerinin raporlarını getirir
        /// </summary>
        Task<List<CourseAttendanceReportDto>> GetTeacherCoursesReportAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null);

        /// <summary>
        /// Öğretmenin dersleri için detaylı rapor (oturum detayları ile)
        /// </summary>
        Task<List<DetailedCourseReportDto>> GetDetailedTeacherCoursesReportAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null);

        /// <summary>
        /// Öğretmenin risk altındaki öğrencilerinin özeti
        /// </summary>
        Task<TeacherRiskSummaryDto> GetTeacherRiskSummaryAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null);

        // ============================================
        // YÖNETİCİ RAPORLARI
        // ============================================
        
        /// <summary>
        /// Admin raporu (Bölüm bazlı)
        /// </summary>
        Task<AdminReportDto> GetAdminReportAsync(
            DateTime? startDate, DateTime? endDate, int? departmentId = null);

        /// <summary>
        /// Admin dashboard raporu (Teorik/Pratik ayrımı ve sınıf istatistikleri ile)
        /// </summary>
        Task<AdminAttendanceReportDto> GetAdminDashboardReportAsync(
            ReportFilterDto? filter = null, int? departmentId = null);

        /// <summary>
        /// Tüm derslerin istatistiklerini getirir
        /// </summary>
        Task<List<CourseStatDto>> GetAllCoursesStatisticsAsync(
            ReportFilterDto? filter = null);

        /// <summary>
        /// Yönetici için detaylı ders raporları
        /// </summary>
        Task<List<DetailedCourseReportDto>> GetDetailedAdminCoursesReportAsync(
            ReportFilterDto? filter = null, int? departmentId = null);

        /// <summary>
        /// Risk altındaki öğrencileri ders/oturum tipi bazlı detaylı getirir
        /// </summary>
        Task<List<StudentAtRiskDetailDto>> GetStudentsAtRiskAsync(
            double minAttendancePercentage = 70.0, int? departmentId = null);

        /// <summary>
        /// Yönetici için genel risk özeti
        /// </summary>
        Task<TeacherRiskSummaryDto> GetAdminRiskSummaryAsync(
            ReportFilterDto? filter = null, int? departmentId = null);

        /// <summary>
        /// Departman bazlı raporlar
        /// </summary>
        Task<List<DepartmentReportDto>> GetDepartmentReportsAsync(
            ReportFilterDto? filter = null);

        // ============================================
        // DETAYLI RAPORLAR
        // ============================================
        
        /// <summary>
        /// Öğrencinin bir dersteki yoklama detaylarını getirir
        /// </summary>
        Task<List<AttendanceDetailDto>> GetStudentAttendanceDetailsAsync(
            int studentId, int courseId, ReportFilterDto? filter = null);

        /// <summary>
        /// Oturum raporu (temel bilgiler)
        /// </summary>
        Task<SessionReportDto> GetSessionReportAsync(int sessionId, int? departmentId = null, int? userId = null);

        /// <summary>
        /// Detaylı oturum raporu (öğrenci detayları, sınıf bilgileri ile)
        /// </summary>
        Task<DetailedSessionReportDto> GetDetailedSessionReportAsync(int sessionId, int? departmentId = null, int? userId = null);

        // ============================================
        // RİSK ANALİZİ
        // ============================================
        
        /// <summary>
        /// Dersin risk analizi (Teorik/Pratik devamsızlık limitleri ile)
        /// </summary>
        Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(int courseId);

        /// <summary>
        /// Dersin risk analizi (filtre ile)
        /// </summary>
        Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(
            int courseId, int? departmentId = null, int? teacherId = null);

        /// <summary>
        /// Sistemdeki tüm risk altındaki öğrenciler
        /// </summary>
        Task<List<RiskStudentDto>> GetAllRiskStudentsAsync(
            ReportFilterDto? filter = null);
        Task<List<AdminCourseOverviewDto>> GetAdminCoursesOverviewAsync(int? departmentId = null);
        Task<List<CourseSessionSummaryDto>> GetCourseSessionsSummaryAsync(int courseId, int? departmentId = null);
        Task<SessionAttendanceReportDto> GetSessionAttendanceDetailsAsync(int sessionId, int? departmentId = null, int? userId = null);
    
        /// <summary>
        /// Öğretim görevlisinin tüm derslerinin özet listesi
        /// </summary>
        Task<List<TeacherCourseOverviewDto>> GetTeacherCoursesOverviewAsync(int teacherId, int? departmentId = null);

        /// <summary>
        /// Öğretim görevlisinin belirli bir dersinin tüm oturumlarının listesi
        /// </summary>
        Task<List<TeacherSessionSummaryDto>> GetTeacherCourseSessionsSummaryAsync(
            int teacherId, int courseId, int? departmentId = null);

        /// <summary>
        /// Dönemdeki tüm sınavların yoklama raporu
        /// </summary>
        Task<List<ExamAttendanceReportDto>> GetExamAttendanceReportAsync(
            int semesterId, int? departmentId = null);

    }
}