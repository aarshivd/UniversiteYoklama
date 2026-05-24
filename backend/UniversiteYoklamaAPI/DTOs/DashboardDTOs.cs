namespace UniversiteYoklamaAPI.DTOs
{
    public class SystemStatisticsDto
    {
        public int TotalUsers { get; set; }
        public int ActiveUsers { get; set; }

        public int TotalFaculties { get; set; }
        public int TotalDepartments { get; set; }
        public int TotalCourses { get; set; }

        public int TotalSessions { get; set; }
        public int TotalAttendanceRecords { get; set; }
        public int PendingExcuses { get; set; }

        public double OverallAttendanceRate { get; set; }

        public DateTime LastUpdated { get; set; }
    }

    public class RecentSessionDto
    {
        public int SessionId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string TeacherName { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public int TotalStudents { get; set; }
        public int AttendedStudents { get; set; }
        public double AttendanceRate { get; set; }
        public bool IsActive { get; set; }
    }

    public class TopPerformingCourseDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string TeacherName { get; set; }
        public int TotalSessions { get; set; }
        public int TotalStudents { get; set; }
        public double AttendanceRate { get; set; }
    }

    public class LowPerformingCourseDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string TeacherName { get; set; }
        public int TotalSessions { get; set; }
        public int TotalStudents { get; set; }
        public double AttendanceRate { get; set; }
    }

    public class RiskStatisticsDto
    {
        public int TotalRiskStudents { get; set; }
        public int CriticalRiskCount { get; set; }
        public int WarningRiskCount { get; set; }
        public int CoursesWithRisk { get; set; }
    }

    public class ActiveSessionDto
    {
        public int SessionId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string TeacherName { get; set; }
        public required string ClassroomName { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public int AttendedStudents { get; set; }
        public int TotalStudents { get; set; }
        public double CurrentAttendanceRate { get; set; }
    }

    public class DailyStatDto
    {
        public DateTime Date { get; set; }
        public int SessionsCount { get; set; }
        public int TotalAttendance { get; set; }
        public int PossibleAttendance { get; set; }
        public double AttendanceRate { get; set; }
    }

    public class MonthlyStatDto
    {
        public DateTime Date { get; set; }
        public int SessionsCount { get; set; }
        public int TotalAttendance { get; set; }
        public int PossibleAttendance { get; set; }
        public double AttendanceRate { get; set; }
    }

    public class AdminDashboardDto
    {
        public SystemStatisticsDto SystemStatistics { get; set; } = new SystemStatisticsDto();
        public List<RecentSessionDto> RecentSessions { get; set; } = new List<RecentSessionDto>();
        public List<TopPerformingCourseDto> TopPerformingCourses { get; set; } = new List<TopPerformingCourseDto>();
        public List<LowPerformingCourseDto> LowPerformingCourses { get; set; } = new List<LowPerformingCourseDto>();
        public List<MonthlyStatDto> MonthlyStats { get; set; } = new List<MonthlyStatDto>();
        public RiskStatisticsDto RiskStatistics { get; set; } = new RiskStatisticsDto();
        public List<ActiveSessionDto> ActiveSessions { get; set; } = new List<ActiveSessionDto>();
    }

    public class TodayTeacherScheduleDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string CourseType { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }
        public int StudentCount { get; set; }
        public string SessionType { get; set; } = "";
        public bool HasActiveSession { get; set; }
        public int? ActiveSessionId { get; set; }
        public string Status { get; set; } = "";
    }

    public class TodayStudentScheduleDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string TeacherName { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }
        public string SessionType { get; set; } = "";
        public bool HasActiveSession { get; set; }
        public int? ActiveSessionId { get; set; }
        public bool AlreadyAttended { get; set; }
        public string Status { get; set; } = "";

        public Guid? BlockGroupId { get; set; }
        public byte? BlockSize { get; set; }
        public List<BlockTimeRangeDto>? BlockTimeRanges { get; set; }

        public bool HasOverride { get; set; }
        public string? OverrideClassroomName { get; set; }
        public string? OverrideBuildingName { get; set; }
        public TimeSpan? OverrideStartTime { get; set; }
        public TimeSpan? OverrideEndTime { get; set; }

        public bool IsCancelled { get; set; }
        public int? OverrideTeacherId { get; set; }
        public string? OverrideTeacherName { get; set; }
        public string? OverrideNotes { get; set; }
        public bool CanCheckIn { get; set; }
    }

    public class AdminDepartmentDashboardDto
    {
        public AdminDepartmentStatisticsDto Statistics { get; set; } = new AdminDepartmentStatisticsDto();
        public List<TodaySessionDto> TodaySessions { get; set; } = new List<TodaySessionDto>();
        public List<ActivityLogDto> RecentActivities { get; set; } = new List<ActivityLogDto>();
    }

    public class AdminDepartmentStatisticsDto
    {
        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }
        public int TotalCourses { get; set; }
        public int TotalClassrooms { get; set; }
        public int ActiveSessions { get; set; }
        public int TodaySessions { get; set; }
        public int PendingExcuses { get; set; }
        public double WeeklyAttendanceRate { get; set; }
        public double MonthlyAttendanceRate { get; set; }
        public DepartmentStatsDto DepartmentStats { get; set; } = new DepartmentStatsDto();
    }

    public class DashboardStatisticsDto
    {
        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }
        public int TotalCourses { get; set; }
        public int TotalClassrooms { get; set; }
        public int TotalDepartments { get; set; }
        public int TotalFaculties { get; set; }
        public int ActiveSessions { get; set; }
        public int TodaySessions { get; set; }
        public int PendingExcuses { get; set; }
        public double WeeklyAttendanceRate { get; set; }
        public double MonthlyAttendanceRate { get; set; }
    }

    public class DepartmentStatsDto
    {
        public string DepartmentName { get; set; }
        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }
        public int TotalCourses { get; set; }
    }

    public class TodaySessionDto
    {
        public string CourseName { get; set; }
        public string TeacherName { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public bool IsActive { get; set; }
    }

    public class PendingExcuseDto
    {
        public int ExcuseId { get; set; }
        public string StudentName { get; set; } = "";
        public string StudentNumber { get; set; } = "";
        public string CourseName { get; set; } = "";
        public DateTime SubmittedDate { get; set; }
        public string Reason { get; set; } = "";
    }

    public class AttendanceStatsDto
    {
        public int TotalRecords { get; set; }
        public int ValidRecords { get; set; }
        public int InvalidRecords { get; set; }
    }

    public class ActivityLogDto
    {
        public int Id { get; set; }
        public DateTime Timestamp { get; set; }
        public string Activity { get; set; } = "";
        public string ActivityType { get; set; } = "";
        public string EntityName { get; set; } = "";
        public int? EntityId { get; set; }
    }
}
