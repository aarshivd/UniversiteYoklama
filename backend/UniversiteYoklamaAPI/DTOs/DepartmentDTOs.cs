using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    public class CreateDepartmentDto
    {
        [Required(ErrorMessage = "Bölüm adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Bölüm adı en fazla 100 karakter olabilir.")]
        public required string Name { get; set; }

        [StringLength(20, ErrorMessage = "Bölüm kodu en fazla 20 karakter olabilir.")]
        public string? Code { get; set; }
    }

    public class DepartmentDto
    {
        public int Id { get; set; }
        public required string Name { get; set; }
        public string? Code { get; set; }
        public int FacultyId { get; set; }
        public string? FacultyName { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedDate { get; set; }
        public int CourseCount { get; set; }
    }

    public class DepartmentDetailDto : DepartmentDto
    {
        public int StudentCount { get; set; }
        public int TeacherCount { get; set; }
        public int? AdminId { get; set; }
        public string? AdminName { get; set; }
    }

    public class UpdateDepartmentDto
    {
        [Required(ErrorMessage = "Bölüm adı gereklidir.")]
        [StringLength(100, ErrorMessage = "Bölüm adı en fazla 100 karakter olabilir.")]
        public required string Name { get; set; }

        [StringLength(20, ErrorMessage = "Bölüm kodu en fazla 20 karakter olabilir.")]
        public string? Code { get; set; }
    }

public class TeacherDashboardDto
{
    public TeacherStatisticsDto Statistics { get; set; } = new TeacherStatisticsDto();
    public List<TeacherCourseDto> Courses { get; set; } = new List<TeacherCourseDto>();
    public List<TodayTeacherScheduleDto> TodaySchedule { get; set; } = new List<TodayTeacherScheduleDto>();
    public List<RecentSessionDto> RecentSessions { get; set; } = new List<RecentSessionDto>();
    public required TeacherPerformanceDto Performance { get; set; }
    public List<UpcomingCourseDto> UpcomingCourses { get; set; } = new List<UpcomingCourseDto>();

    public List<TeacherActiveSessionDto> ActiveSessions { get; set; } = new();

    public List<TeacherRiskStudentDto> RiskStudents { get; set; } = new();

    public List<TeacherCoursePerformanceDto> CoursePerformance { get; set; } = new();

    public List<TeacherActivityLogDto> RecentActivities { get; set; } = new();
}

public class TeacherStatisticsDto
{
    public int TotalCourses { get; set; }
    public int TotalStudents { get; set; }
    public int TotalSessionsThisMonth { get; set; }
    public int TodaySessions { get; set; }
    public int TodaySessionsCount { get; set; }
    public double AverageAttendanceRate { get; set; }
    public int ActiveSessionsCount { get; set; }
    public int LowAttendanceCourses { get; set; }
    public int RiskStudentsCount { get; set; }
    public int TotalCompletedSessionsAllTime { get; set; }
}


public class TeacherActiveSessionDto
{
    public int SessionId { get; set; }
    public int CourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;
    public string ClassroomName { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public int AttendeeCount { get; set; }
    public int EnrolledCount { get; set; }
    public double AttendanceRate { get; set; }
    public string SessionCode { get; set; } = string.Empty;
}

public class TeacherRiskStudentDto
{
    public int StudentId { get; set; }
    public string StudentNumber { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public int CourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;
    public string RiskLevel { get; set; } = "Warning";
    public double AttendanceRate { get; set; }
    public int CurrentAbsences { get; set; }
    public int AbsenceLimit { get; set; }
    public int RemainingAbsences { get; set; }
}

public class TeacherCoursePerformanceDto
{
    public int CourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;
    public double AttendanceRate { get; set; }
    public int TotalSessions { get; set; }
    public int EnrolledStudents { get; set; }
    public int AtRiskCount { get; set; }
}

public class TeacherActivityLogDto
{
    public int Id { get; set; }
    public string ActionType { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public string? CourseName { get; set; }
}

public class TeacherCourseDto
{
    public int CourseId { get; set; }
    public required string CourseCode { get; set; }
    public required string CourseName { get; set; }
    public required string CourseType { get; set; }
    public int StudentCount { get; set; }
    public int TotalSessions { get; set; }
    public double AttendanceRate { get; set; }
    public required string ClassroomName { get; set; }
    public required string BuildingName { get; set; }
    public int DayOfWeek { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
}

public class TeacherPerformanceDto
{
    public double ThisMonthAttendanceRate { get; set; }
    public double LastMonthAttendanceRate { get; set; }
    public double TrendPercentage { get; set; }
    public required string TrendDirection { get; set; }
    public int MostAttendedCourseId { get; set; }
    public required string MostAttendedCourseName { get; set; }
    public int LeastAttendedCourseId { get; set; }
    public required string LeastAttendedCourseName { get; set; }
}

public class UpcomingCourseDto
{
    public int CourseId { get; set; }
    public required string CourseCode { get; set; }
    public required string CourseName { get; set; }
    public int DayOfWeek { get; set; }
    public required string DayName { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public required string ClassroomName { get; set; }
    public int StudentCount { get; set; }
}

public class StudentDashboardDto
{
    public StudentStatisticsDto Statistics { get; set; } = new StudentStatisticsDto();
    public List<StudentCourseStatusDto> Courses { get; set; } = new List<StudentCourseStatusDto>();
    public List<TodayStudentScheduleDto> TodaySchedule { get; set; } = new List<TodayStudentScheduleDto>();
    public List<RecentAttendanceDto> RecentAttendances { get; set; } = new List<RecentAttendanceDto>();
    public required StudentPerformanceDto Performance { get; set; }
    public List<StudentRiskDto> RiskCourses { get; set; } = new List<StudentRiskDto>();
}

public class StudentStatisticsDto
{
    public int TotalCourses { get; set; }
    public int TotalSessions { get; set; }
    public int AttendedSessions { get; set; }
    public int MissedSessions { get; set; }
    public double OverallAttendanceRate { get; set; }
    public int CoursesAtRisk { get; set; }
    public int TodayScheduleCount { get; set; }
}

public class StudentCourseStatusDto
{
    public int CourseId { get; set; }
    public required string CourseCode { get; set; }
    public required string CourseName { get; set; }
    public required string CourseType { get; set; }
    public required string TeacherName { get; set; }
    public int TotalSessions { get; set; }
    public int AttendedSessions { get; set; }
    public int MissedSessions { get; set; }
    public double AttendanceRate { get; set; }
    public required string Status { get; set; }
    public int? TheoreticalAbsenceLimit { get; set; }
    public int? PracticalAbsenceLimit { get; set; }
    public int TheoreticalAbsences { get; set; }
    public int PracticalAbsences { get; set; }
    public int DayOfWeek { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
}

public class RecentAttendanceDto
{
    public int SessionId { get; set; }
    public required string CourseCode { get; set; }
    public required string CourseName { get; set; }
    public DateTime SessionDate { get; set; }
    public DateTime? CheckinTime { get; set; }
    public bool IsPresent { get; set; }
    public bool? IsValidLocation { get; set; }
    public double? DistanceFromClassroom { get; set; }
    public required string Status { get; set; }
}

public class StudentPerformanceDto
{
    public double BestCourseRate { get; set; }
    public required string BestCourseName { get; set; }
    public double WorstCourseRate { get; set; }
    public required string WorstCourseName { get; set; }
    public int ConsecutiveAttendance { get; set; }
    public int ThisWeekAttendance { get; set; }
    public int ThisWeekTotal { get; set; }
}

public class StudentRiskDto
{
    public int CourseId { get; set; }
    public required string CourseCode { get; set; }
    public required string CourseName { get; set; }
    public required string RiskLevel { get; set; }
    public required string RiskType { get; set; }
    public int CurrentAbsences { get; set; }
    public int AbsenceLimit { get; set; }
    public int RemainingAbsences { get; set; }
}

public class FacultyStudentRiskDetailDto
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


public class StudentAbsenceLimitDto
{
    public int StudentId { get; set; }
    public string StudentNumber { get; set; } = "";
    public string StudentName { get; set; } = "";

    public int CourseId { get; set; }
    public string CourseCode { get; set; } = "";
    public string CourseName { get; set; } = "";
    public string CourseType { get; set; } = "";

    public int? TheoreticalAbsenceLimit { get; set; }
    public int TheoreticalTotalSessions { get; set; }
    public int TheoreticalAttendedSessions { get; set; }
    public int TheoreticalAbsences { get; set; }
    public int? TheoreticalRemainingAbsences { get; set; }
    public string TheoreticalRiskLevel { get; set; } = "Safe";

    public int? PracticalAbsenceLimit { get; set; }
    public int PracticalTotalSessions { get; set; }
    public int PracticalAttendedSessions { get; set; }
    public int PracticalAbsences { get; set; }
    public int? PracticalRemainingAbsences { get; set; }
    public string PracticalRiskLevel { get; set; } = "Safe";

    public string OverallRiskLevel { get; set; } = "Safe";
    public bool IsAtRisk { get; set; }

    public bool IsFailedByAbsence { get; set; }
    public DateTime? FailedByAbsenceAt { get; set; }
}

public static class AbsenceRiskLevel
{
    public const string Safe = "Safe";
    public const string Warning = "Warning";
    public const string Critical = "Critical";
    public const string Exceeded = "Exceeded";
}
}
