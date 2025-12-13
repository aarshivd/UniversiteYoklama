using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public partial class ReportService : IReportService
    {
        private readonly ApplicationDbContext _context;

        public ReportService(ApplicationDbContext context)
        {
            _context = context;
        }

        private string DetermineSessionSource(AttendanceSession session, Course course)
        {
            // Oturumun Template'ten mi Single'dan mı geldiğini belirle
            var dayOfWeek = (int)session.StartTime.DayOfWeek;
            if (dayOfWeek == 0) dayOfWeek = 7;

            var matchingTemplate = course.SessionTemplates?.FirstOrDefault(st =>
                st.DayOfWeek == dayOfWeek &&
                st.ClassroomId == session.ClassroomId &&
                st.SessionType == session.SessionType);

            if (matchingTemplate != null)
                return "Template";

            var matchingSingle = course.SingleSessions?.FirstOrDefault(ss =>
                ss.StartDateTime.Date == session.StartTime.Date &&
                ss.ClassroomId == session.ClassroomId &&
                ss.SessionType == session.SessionType);

            return matchingSingle != null ? "Single" : "Unknown";
        }

        private string GetRiskStatus(int missedCount, int? absenceLimit)
        {
            if (!absenceLimit.HasValue)
                return "Güvenli";

            if (missedCount >= absenceLimit.Value)
                return "Kritik"; // Limit aşıldı
            else if (missedCount >= absenceLimit.Value - 1)
                return "Risk"; // 1 oturum kaldı
            else
                return "Güvenli";
        }

        private string DetermineCourseType(Course course)
        {
            var hasTheoretical = course.SessionTemplates.Any(st => st.SessionType == "Theoretical");
            var hasPractical = course.SessionTemplates.Any(st => st.SessionType == "Practical");

            if (hasTheoretical && hasPractical)
                return "Teorik/Uygulamalı";
            else if (hasPractical)
                return "Uygulamalı";
            else if (hasTheoretical)
                return "Teorik";
            else
                return "Belirtilmemiş";
        }

        public Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(int courseId)
        {
            return GetCourseRiskAnalysisAsync(courseId, null, null);
        }

        public async Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(
            int courseId, int? departmentId = null, int? teacherId = null)
        {
            return await Task.FromResult(new CourseRiskAnalysisDto
            {
                CourseId = courseId,
                CourseCode = "",
                CourseName = "",
                TotalEnrolledStudents = 0,
                StudentsAtRisk = 0,
                StudentsAtCriticalRisk = 0,
                RiskPercentage = 0,
                RiskStudents = new List<RiskStudentDto>()
            });
        }

        public async Task<SessionReportDto> GetSessionReportAsync(
            int sessionId, int? departmentId = null, int? userId = null)
        {
            return await Task.FromResult(new SessionReportDto
            {
                SessionId = sessionId,
                SessionCode = "Session",
                SessionType = "Theoretical",
                SessionDate = DateTime.Now,
                ClassroomId = 0,
                ClassroomName = "",
                BuildingName = "",
                StartTime = DateTime.Now,
                EndTime = DateTime.Now,
                CourseId = 0,
                CourseName = "",
                CourseCode = "",
                TeacherName = "",
                TotalEnrolled = 0,
                TotalPresent = 0,
                TotalAbsent = 0,
                ValidLocationCount = 0,
                InvalidLocationCount = 0,
                AttendanceRate = 0
            });
        }

        public async Task<DetailedSessionReportDto> GetDetailedSessionReportAsync(
            int sessionId, int? departmentId = null, int? userId = null)
        {
            return await Task.FromResult(new DetailedSessionReportDto
            {
                SessionId = sessionId,
                SessionCode = "Session",
                SessionType = "Theoretical",
                SessionDate = DateTime.Now,
                ClassroomId = 0,
                ClassroomName = "",
                BuildingName = "",
                StartTime = DateTime.Now,
                EndTime = DateTime.Now,
                CourseId = 0,
                CourseName = "",
                CourseCode = "",
                TeacherName = "",
                TotalEnrolled = 0,
                TotalPresent = 0,
                TotalAbsent = 0,
                ValidLocationCount = 0,
                InvalidLocationCount = 0,
                AttendanceRate = 0,
                StudentsAttendance = new List<SessionStudentAttendanceDto>()
            });
        }

        public async Task<List<AdminCourseOverviewDto>> GetAdminCoursesOverviewAsync(int? departmentId = null)
        {
            return await Task.FromResult(new List<AdminCourseOverviewDto>());
        }

        public async Task<List<CourseSessionSummaryDto>> GetCourseSessionsSummaryAsync(
            int courseId, int? departmentId = null)
        {
            return await Task.FromResult(new List<CourseSessionSummaryDto>());
        }

        public async Task<SessionAttendanceReportDto> GetSessionAttendanceDetailsAsync(
            int sessionId, int? departmentId = null, int? userId = null)
        {
            return await Task.FromResult(new SessionAttendanceReportDto
            {
                SessionId = sessionId,
                CourseName = "",
                CourseCode = "",
                SessionDate = DateTime.Now,
                StartTime = "",
                EndTime = "",
                AttendanceStartTime = DateTime.Now,
                AttendanceEndTime = DateTime.Now,
                SessionType = "",
                ClassroomName = "",
                BuildingName = "",
                TeacherName = "",
                EnrolledStudentsCount = 0,
                AttendedStudentsCount = 0,
                AbsentStudentsCount = 0,
                OutOfClassStudentsCount = 0,
                ExcusedStudentsCount = 0,
                AttendanceRate = 0,
                StudentAttendances = new List<SessionStudentAttendanceDetailDto>()
            });
        }

        public async Task<List<TeacherCourseOverviewDto>> GetTeacherCoursesOverviewAsync(
            int teacherId, int? departmentId = null)
        {
            return await Task.FromResult(new List<TeacherCourseOverviewDto>());
        }

        public async Task<List<TeacherSessionSummaryDto>> GetTeacherCourseSessionsSummaryAsync(
            int teacherId, int courseId, int? departmentId = null)
        {
            return await Task.FromResult(new List<TeacherSessionSummaryDto>());
        }
    }
}