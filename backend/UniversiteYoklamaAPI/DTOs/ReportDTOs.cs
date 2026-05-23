using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.DTOs
{

    public class StudentAttendanceReportDto
    {
        public int StudentId { get; set; }
        public required string StudentName { get; set; }
        public required string StudentNumber { get; set; }
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseType { get; set; }
        public required string TeacherName { get; set; }

        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; }
        public int TotalPracticalSessions { get; set; }

        public int AttendedSessions { get; set; }
        public int AttendedTheoreticalSessions { get; set; }
        public int AttendedPracticalSessions { get; set; }

        public int MissedSessions { get; set; }
        public int MissedTheoreticalSessions { get; set; }
        public int MissedPracticalSessions { get; set; }

        public int ValidLocationAttendance { get; set; }
        public int InvalidLocationAttendance { get; set; }

        public double AttendancePercentage { get; set; }
        public double TheoreticalAttendancePercentage { get; set; }
        public double PracticalAttendancePercentage { get; set; }

        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }
        public int RemainingTheoreticalAbsences { get; set; }
        public int RemainingPracticalAbsences { get; set; }

        public required string Status { get; set; }
        public required string TheoreticalStatus { get; set; }
        public required string PracticalStatus { get; set; }

        public List<AttendanceDetailDto> AttendanceDetails { get; set; } = new List<AttendanceDetailDto>();
    }

    public class AttendanceDetailDto
    {
        public int SessionId { get; set; }
        public DateTime SessionDate { get; set; }
        public required string SessionCode { get; set; }
        public required string SessionType { get; set; }
        public required string SessionSource { get; set; }

        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }

        public DateTime? CheckinTime { get; set; }
        public bool IsPresent { get; set; }
        public bool? IsValidLocation { get; set; }
        public double? DistanceFromClassroom { get; set; }
        public required string Status { get; set; }

        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? DeviceHash { get; set; }
    }


    public class CourseAttendanceReportDto
    {
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseType { get; set; }
        public int? TeacherId { get; set; }
        public required string TeacherName { get; set; }

        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; }
        public int TotalPracticalSessions { get; set; }
        public int TemplateBasedSessions { get; set; }
        public int SingleBasedSessions { get; set; }

        public int TotalStudents { get; set; }

        public double AverageAttendanceRate { get; set; }
        public double TheoreticalAttendanceRate { get; set; }
        public double PracticalAttendanceRate { get; set; }

        public int StudentsAtRisk { get; set; }
        public int TheoreticalRiskCount { get; set; }
        public int PracticalRiskCount { get; set; }
        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }

        public List<SessionReportDto> Sessions { get; set; } = [];
        public List<StudentSummaryDto> StudentSummaries { get; set; } = [];
        public List<ClassroomUsageDto> ClassroomUsages { get; set; } = [];
    }

    public class SessionReportDto
    {
        public int SessionId { get; set; }
        public required string SessionCode { get; set; }
        public required string SessionType { get; set; }
        public DateTime SessionDate { get; set; }

        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }

        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }

        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string TeacherName { get; set; }

        public int TotalEnrolled { get; set; }
        public int TotalPresent { get; set; }
        public int TotalAbsent { get; set; }
        public int ValidLocationCount { get; set; }
        public int InvalidLocationCount { get; set; }
        public double AttendanceRate { get; set; }
    }

    public class ClassroomUsageDto
    {
        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }
        public int SessionCount { get; set; }
        public int TheoreticalCount { get; set; }
        public int PracticalCount { get; set; }
        public double AverageAttendanceRate { get; set; }
    }

    public class StudentSummaryDto
    {
        public int StudentId { get; set; }
        public required string StudentName { get; set; }
        public required string StudentNumber { get; set; }

        public int AttendedSessions { get; set; }
        public int TotalSessions { get; set; }
        public double AttendancePercentage { get; set; }

        public int AttendedTheoreticalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; }
        public double TheoreticalAttendancePercentage { get; set; }

        public int AttendedPracticalSessions { get; set; }
        public int TotalPracticalSessions { get; set; }
        public double PracticalAttendancePercentage { get; set; }

        public required string Status { get; set; }
        public DateTime? LastAttendance { get; set; }

        public bool IsAtRisk { get; set; }
        public string? RiskType { get; set; }

        public int TheoreticalAbsenceLimit { get; set; }
        public int PracticalAbsenceLimit { get; set; }
        public int TheoreticalRemainingAbsences { get; set; }
        public int PracticalRemainingAbsences { get; set; }
    }


    public class DetailedSessionReportDto
    {
        public int SessionId { get; set; }
        public required string SessionCode { get; set; }
        public required string SessionType { get; set; }
        public DateTime SessionDate { get; set; }

        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }

        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }

        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string TeacherName { get; set; }

        public int TotalEnrolled { get; set; }
        public int TotalPresent { get; set; }
        public int TotalAbsent { get; set; }
        public int ValidLocationCount { get; set; }
        public int InvalidLocationCount { get; set; }
        public double AttendanceRate { get; set; }

        public List<SessionStudentAttendanceDto> StudentsAttendance { get; set; } = [];
    }

    public class SessionStudentAttendanceDto
    {
        public int StudentId { get; set; }
        public required string StudentName { get; set; }
        public required string StudentNumber { get; set; }
        public DateTime? CheckinTime { get; set; }
        public bool IsPresent { get; set; }
        public bool? IsValidLocation { get; set; }
        public double? DistanceFromClassroom { get; set; }
        public required string AttendanceStatus { get; set; }
        public string? NotAttendedReason { get; set; }
        public bool IsAtRiskInCourse { get; set; }
        public int TotalAbsencesInCourse { get; set; }
        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }

    public class SessionStudentDetailDto
    {
        public int StudentId { get; set; }
        public required string StudentNumber { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public DateTime? CheckinTime { get; set; }
        public bool IsPresent { get; set; }
        public bool? IsValidLocation { get; set; }
        public double? DistanceFromClassroom { get; set; }
        public required string AttendanceStatus { get; set; }
        public string? NotAttendedReason { get; set; }

        public bool IsAtRiskInCourse { get; set; }
        public int TotalAbsencesInCourse { get; set; }
    }

    public class DetailedCourseReportDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string CourseType { get; set; }
        public int? TeacherId { get; set; }
        public required string TeacherName { get; set; }

        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }

        public int TotalEnrolledStudents { get; set; }
        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; }
        public int TotalPracticalSessions { get; set; }

        public double OverallAbsenceRate { get; set; }
        public double TheoreticalAbsenceRate { get; set; }
        public double PracticalAbsenceRate { get; set; }

        public int StudentsAtRiskCount { get; set; }
        public int TheoreticalRiskCount { get; set; }
        public int PracticalRiskCount { get; set; }

        public List<ClassroomUsageDto> ClassroomUsages { get; set; } = new List<ClassroomUsageDto>();

        public List<DetailedSessionReportDto> Sessions { get; set; } = new List<DetailedSessionReportDto>();
    }


    public class AdminAttendanceReportDto
    {
        public DateTime ReportDate { get; set; }

        public int TotalCourses { get; set; }
        public int TotalTheoreticalCourses { get; set; }
        public int TotalPracticalCourses { get; set; }
        public int TotalBothTypeCourses { get; set; }

        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; }
        public int TotalPracticalSessions { get; set; }
        public int TemplateBasedSessions { get; set; }
        public int SingleBasedSessions { get; set; }

        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }

        public double OverallAttendanceRate { get; set; }
        public double TheoreticalAttendanceRate { get; set; }
        public double PracticalAttendanceRate { get; set; }

        public List<CourseStatDto> CourseStats { get; set; } = new List<CourseStatDto>();
        public List<DepartmentStatDto> DepartmentStats { get; set; } = new List<DepartmentStatDto>();
        public List<DailyAttendanceDto> DailyAttendance { get; set; } = new List<DailyAttendanceDto>();
        public List<ClassroomStatDto> ClassroomStats { get; set; } = new List<ClassroomStatDto>();
        public List<ClassroomStatisticDto> ClassroomStatistics { get; set; } = new List<ClassroomStatisticDto>();
        public List<DepartmentStatisticDto> DepartmentStatistics { get; set; } = new List<DepartmentStatisticDto>();
    }

    public class CourseStatDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string CourseType { get; set; }
        public required string TeacherName { get; set; }

        public int TotalSessions { get; set; }
        public int TheoreticalSessions { get; set; }
        public int PracticalSessions { get; set; }

        public double AttendanceRate { get; set; }
        public double TheoreticalAttendanceRate { get; set; }
        public double PracticalAttendanceRate { get; set; }

        public int StudentCount { get; set; }
        public int StudentsAtRisk { get; set; }
    }

    public class ClassroomStatDto
    {
        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }
        public int TotalSessions { get; set; }
        public int TheoreticalSessions { get; set; }
        public int PracticalSessions { get; set; }
        public int DifferentCoursesCount { get; set; }
        public double AverageAttendance { get; set; }
        public double UtilizationRate { get; set; }
    }

    public class ClassroomStatisticDto
    {
        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }
        public int TotalSessions { get; set; }
        public int TheoreticalSessions { get; set; }
        public int PracticalSessions { get; set; }
        public double AverageAttendance { get; set; }
        public double UtilizationRate { get; set; }
    }

    public class DailyAttendanceDto
    {
        public DateTime Date { get; set; }
        public int TotalSessions { get; set; }
        public int TheoreticalSessions { get; set; }
        public int PracticalSessions { get; set; }
        public int TotalAttendance { get; set; }
        public double AttendanceRate { get; set; }
    }


    public class CourseRiskAnalysisDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public int TotalEnrolledStudents { get; set; }
        public int StudentsAtRisk { get; set; }
        public int StudentsAtCriticalRisk { get; set; }
        public double RiskPercentage { get; set; }

        public List<RiskStudentDto> RiskStudents { get; set; } = [];
    }

    public class StudentAtRiskDetailDto
    {
        public int StudentId { get; set; }
        public required string StudentName { get; set; }
        public required string StudentNumber { get; set; }
        public required string DepartmentName { get; set; }

        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string SessionType { get; set; }

        public int TotalSessions { get; set; }
        public int AttendedSessions { get; set; }
        public int AbsenceLimit { get; set; }
        public int RemainingAbsences { get; set; }
        public double AttendanceRate { get; set; }

        public required string RiskLevel { get; set; }
    }

    public class TeacherRiskSummaryDto
    {
        public int TeacherId { get; set; }
        public int TotalCourses { get; set; }
        public int TotalStudents { get; set; }
        public int TotalRiskStudents { get; set; }
        public int CriticalRiskCount { get; set; }
        public int HighRiskCount { get; set; }

        public List<CourseRiskAnalysisDto> CourseRisks { get; set; } = [];
    }


    public class StudentCourseDetailReportDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string CourseType { get; set; }

        public required string TeacherName { get; set; }

        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }

        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; }
        public int TotalPracticalSessions { get; set; }

        public int AttendedSessions { get; set; }
        public int AttendedTheoreticalSessions { get; set; }
        public int AttendedPracticalSessions { get; set; }

        public int MissedSessions { get; set; }
        public int MissedTheoreticalSessions { get; set; }
        public int MissedPracticalSessions { get; set; }

        public double AttendancePercentage { get; set; }
        public double? TheoreticalAttendancePercentage { get; set; }
        public double? PracticalAttendancePercentage { get; set; }

        public int ValidLocationAttendance { get; set; }
        public int InvalidLocationAttendance { get; set; }

        public int? RemainingTheoreticalAbsences { get; set; }
        public int? RemainingPracticalAbsences { get; set; }

        public required string Status { get; set; }
        public string? TheoreticalStatus { get; set; }
        public string? PracticalStatus { get; set; }
    }

    public class StudentSessionDetailDto
    {
        public int SessionId { get; set; }
        
        public required string CourseName { get; set; }
        public int SessionNumber { get; set; }
        
        public DateTime SessionDate { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        
        public required string SessionType { get; set; }
        public required string SessionSource { get; set; }

        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }

        public int AttendanceCount { get; set; }

        public bool IsAttended { get; set; }
        public DateTime? CheckinTime { get; set; }
        public bool? IsValidLocation { get; set; }
        public double? DistanceFromClassroom { get; set; }
    }


    public class DepartmentStatDto
    {
        public required string DepartmentName { get; set; }
        public int CourseCount { get; set; }
        public int StudentCount { get; set; }
        public double AverageAttendance { get; set; }
    }

    public class DepartmentStatisticDto
    {
        public int DepartmentId { get; set; }
        public required string DepartmentName { get; set; }
        public int TotalCourses { get; set; }
        public int TotalStudents { get; set; }
        public int TotalSessions { get; set; }
        public double AverageAttendanceRate { get; set; }
    }

    public class DepartmentReportDto
    {
        public int DepartmentId { get; set; }
        public required string DepartmentName { get; set; }
        public int TotalCourses { get; set; }
        public int TotalStudents { get; set; }
        public int TotalSessions { get; set; }
        public int TotalAttendanceRecords { get; set; }
        public double AverageAttendanceRate { get; set; }
    }

    public class RiskStudentDto
    {
        public int StudentId { get; set; }
        public required string StudentName { get; set; }
        public required string StudentNumber { get; set; }
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public int TheoreticalAbsences { get; set; }
        public int PracticalAbsences { get; set; }
        public int? TheoreticalLimit { get; set; }
        public int? PracticalLimit { get; set; }
        public required string TheoreticalRiskLevel { get; set; }
        public required string PracticalRiskLevel { get; set; }
        public required string OverallRiskLevel { get; set; }
        public DateTime? LastAttendanceDate { get; set; }
    }

    public class ReportFilterDto
    {
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public int? CourseId { get; set; }
        public int? StudentId { get; set; }
        public int? TeacherId { get; set; }
        public int? DepartmentId { get; set; }
        public int? ClassroomId { get; set; }
        public int? SemesterId { get; set; }
        public string? SessionType { get; set; }
        public string? ReportType { get; set; }
    }


    public class AdminCourseOverviewDto
    {
        public int CourseId { get; set; }
        public string CourseCode { get; set; } = string.Empty;
        public string CourseName { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public string CourseType { get; set; } = string.Empty;
        public int EnrolledStudentsCount { get; set; }
        public int TotalSessionsCount { get; set; }
        public int CompletedSessionsCount { get; set; }
        public int PlannedTotalSessionsCount { get; set; }
        public double AttendanceRate { get; set; }
        public int StudentsAtRisk { get; set; }
        public DateTime? LastSessionDate { get; set; }
    }

    public class CourseSessionSummaryDto
    {
        public int SessionId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public DateTime SessionDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public DateTime? AttendanceStartTime { get; set; }
        public DateTime? AttendanceEndTime { get; set; }
        public int AttendedStudentsCount { get; set; }
        public int EnrolledStudentsCount { get; set; }
        public string SessionType { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public bool IsCompleted { get; set; }
        public int? ExamSessionId { get; set; }
        public string? ExamType { get; set; }
        public string? ExamTypeName { get; set; }
        public Guid? BlockGroupId { get; set; }
        public bool IsBlockOwner { get; set; }
        public byte? BlockSize { get; set; }
        public List<int>? BlockMemberSessionIds { get; set; }
    }

    public class SessionStudentAttendanceDetailDto
    {
        public int RecordId { get; set; }
        public int StudentId { get; set; }
        public string StudentNumber { get; set; } = string.Empty;
        public string StudentName { get; set; } = string.Empty;
        public bool IsPresent { get; set; }
        public DateTime? AttendanceTime { get; set; }
        public bool IsLocationValid { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public string AttendanceStatus { get; set; } = string.Empty;
        public bool IsExcused { get; set; }
        public string? ExcuseReason { get; set; }
        public string? ExcuseStatus { get; set; }

        public int AttemptCount { get; set; }
        public DateTime? LastAttemptTime { get; set; }
        public string? LastFailureReason { get; set; }

        public string MarkSource { get; set; } = "Qr";
        public string? MarkedByName { get; set; }

        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? DeviceHash { get; set; }

        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }

    public class TeacherCourseOverviewDto
    {
        public int CourseId { get; set; }
        public string CourseCode { get; set; } = string.Empty;
        public string CourseName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public string CourseType { get; set; } = string.Empty;
        public int EnrolledStudentsCount { get; set; }
        public int TotalSessionsCount { get; set; }
        public int CompletedSessionsCount { get; set; }
    }

    public class TeacherSessionSummaryDto
    {
        public int SessionId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public DateTime SessionDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public DateTime? AttendanceStartTime { get; set; }
        public DateTime? AttendanceEndTime { get; set; }
        public int AttendedStudentsCount { get; set; }
        public int EnrolledStudentsCount { get; set; }
        public string SessionType { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public bool IsCompleted { get; set; }
        public int? ExamSessionId { get; set; }
        public string? ExamType { get; set; }
        public string? ExamTypeName { get; set; }
    }


    public class SessionAttendanceReportDto
    {
        public int SessionId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public DateTime SessionDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public DateTime AttendanceStartTime { get; set; }
        public DateTime AttendanceEndTime { get; set; }
        public string SessionType { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public int EnrolledStudentsCount { get; set; }
        public int AttendedStudentsCount { get; set; }
        public int AbsentStudentsCount { get; set; }
        public int OutOfClassStudentsCount { get; set; }
        public int ExcusedStudentsCount { get; set; }
        public double AttendanceRate { get; set; }
        public List<SessionStudentAttendanceDetailDto> StudentAttendances { get; set; } = new List<SessionStudentAttendanceDetailDto>();
    }

    public class StudentAbsenceReportDto
    {
        public int StudentId { get; set; }
        public string StudentName { get; set; } = string.Empty;
        public string StudentNumber { get; set; } = string.Empty;
        public int TotalSessions { get; set; }
        public int TotalPresent { get; set; }
        public int TotalAbsent { get; set; }
        public int TotalExcused { get; set; }
        public int TotalOutOfClass { get; set; }
        public double AttendanceRate { get; set; }
        public List<StudentSessionAbsenceDto> AbsenceDetails { get; set; } = new List<StudentSessionAbsenceDto>();
    }

    public class StudentSessionAbsenceDto
    {
        public int SessionId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public DateTime SessionDate { get; set; }
        public string SessionType { get; set; } = string.Empty;
        public string AttendanceStatus { get; set; } = string.Empty;
        public bool IsAbsent { get; set; }
        public bool IsExcused { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public bool HasExcuse { get; set; }
        public string? ExcuseStatus { get; set; }
        public string? ExcuseReason { get; set; }
    }

    public class AdminReportDto
    {
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public DateTime ReportDate { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }

        public int TotalCourses { get; set; }
        public int TotalTheoreticalCourses { get; set; }
        public int TotalPracticalCourses { get; set; }
        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; }
        public int TotalPracticalSessions { get; set; }
        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }

        public double OverallAttendanceRate { get; set; }
        public double TheoreticalAttendanceRate { get; set; }
        public double PracticalAttendanceRate { get; set; }

        public int PendingExcuses { get; set; }

        public int StudentsAtRisk { get; set; }
        public int CriticalRiskStudents { get; set; }

        public List<CourseStatDto> CourseStats { get; set; } = new List<CourseStatDto>();
        public List<DailyAttendanceDto> DailyAttendance { get; set; } = new List<DailyAttendanceDto>();
        public List<DepartmentStatisticDto> ClassroomStatistics { get; set; } = new List<DepartmentStatisticDto>();
    }


    public class CourseSessionSummaryForReportDto
    {
        public int SessionId { get; set; }
        public DateTime SessionDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public string SessionType { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public int EnrolledStudents { get; set; }
        public int AttendedStudents { get; set; }
        public double AttendanceRate { get; set; }
    }

    public class FacultyCompleteReportDto
    {
        public string FacultyName { get; set; } = string.Empty;
        public int TotalDepartments { get; set; }
        public int TotalCourses { get; set; }
        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }
        public int TotalSessions { get; set; }
        public double OverallAttendanceRate { get; set; }
        public int TotalStudentsAtRisk { get; set; }
        public List<DepartmentCompleteReportDto> Departments { get; set; } = new();
    }

    public class DepartmentCompleteReportDto
    {
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public string DepartmentCode { get; set; } = string.Empty;
        public int CourseCount { get; set; }
        public int StudentCount { get; set; }
        public int TeacherCount { get; set; }
        public int TotalSessions { get; set; }
        public double AttendanceRate { get; set; }
        public int StudentsAtRisk { get; set; }
        public List<CourseCompleteReportDto> Courses { get; set; } = new();
    }

    public class CourseCompleteReportDto
    {
        public int CourseId { get; set; }
        public string CourseCode { get; set; } = string.Empty;
        public string CourseName { get; set; } = string.Empty;
        public string CourseType { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public int StudentCount { get; set; }
        public int TotalSessions { get; set; }
        public double AttendanceRate { get; set; }
        public int StudentsAtRisk { get; set; }
        public DateTime? LastSessionDate { get; set; }
        public List<CourseSessionSummaryForReportDto> Sessions { get; set; } = new();
    }


    public class ExamAttendanceReportDto
    {
        public int ExamSessionId { get; set; }
        public int CourseId { get; set; }
        public int? AttendanceSessionId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string ExamType { get; set; } = string.Empty;
        public string ExamTypeName { get; set; } = string.Empty;
        public string ExamDate { get; set; } = string.Empty;
        public string TimeRange { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public string? TeacherName { get; set; }
        public int EnrolledCount { get; set; }
        public int AttendedCount { get; set; }
        public double AttendanceRate { get; set; }
        public bool IsFinalized { get; set; }
        public int OutOfClassCount { get; set; }
        public int ExcusedCount { get; set; }
        public List<ExamStudentAttendanceDto> Students { get; set; } = new();
    }

    public class ExamStudentAttendanceDto
    {
        public string StudentNumber { get; set; } = string.Empty;
        public string StudentName { get; set; } = string.Empty;
        public bool IsPresent { get; set; }
        public string? AttendanceTime { get; set; }
        public string Status { get; set; } = string.Empty;
        public bool IsLocationValid { get; set; }
        public double? DistanceFromClassroom { get; set; }
        public bool IsExcused { get; set; }
        public string? ExcuseReason { get; set; }
        public string? ExcuseStatus { get; set; }
    }
}
