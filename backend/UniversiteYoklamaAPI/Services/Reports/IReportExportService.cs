using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services.Reports
{
    public interface IReportExportService
    {
        byte[] GenerateSessionAttendancePdf(SessionAttendanceReportDto report);
        byte[] GenerateSessionAttendanceExcel(SessionAttendanceReportDto report);

        byte[] GenerateStudentReportPdf(StudentAttendanceReportDto report);
        byte[] GenerateStudentReportExcel(StudentAttendanceReportDto report);

        byte[] GenerateExamAttendancePdf(List<ExamAttendanceReportDto> reports, string title);
        byte[] GenerateExamAttendanceExcel(List<ExamAttendanceReportDto> reports, string title);

        byte[] GenerateCourseSummaryPdf(CourseAttendanceReportDto report);
        byte[] GenerateCourseSummaryExcel(CourseAttendanceReportDto report);
    }
}
