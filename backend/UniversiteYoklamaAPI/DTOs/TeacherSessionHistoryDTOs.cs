using System;
using System.Collections.Generic;

namespace UniversiteYoklamaAPI.DTOs
{

    public class TeacherSessionHistoryFiltersDto
    {
        public int? CourseId { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string? Status { get; set; }
    }

    public class TeacherSessionHistoryItemDto
    {
        public int SessionId { get; set; }
        public int CourseId { get; set; }
        public string CourseCode { get; set; } = string.Empty;
        public string CourseName { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public DateTime SessionDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public string SessionType { get; set; } = string.Empty;
        public int TotalEnrolled { get; set; }
        public int PresentCount { get; set; }
        public int AbsentCount { get; set; }
        public int ExcusedCount { get; set; }
        public double AttendanceRate { get; set; }
        public bool IsActive { get; set; }
        public bool IsFinalized { get; set; }
        public string? ExamType { get; set; }
    }

    public class SessionDetailRecordDto
    {
        public int StudentId { get; set; }
        public string StudentNumber { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public int Status { get; set; }
        public string StatusText { get; set; } = string.Empty;
        public bool IsPresent { get; set; }
        public bool IsExcused { get; set; }
        public bool IsLocationValid { get; set; }
        public DateTime? CheckinTime { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public string? ExcuseReason { get; set; }

        public string MarkSource { get; set; } = "Qr";
        public string? MarkedByName { get; set; }

        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? DeviceHash { get; set; }

        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }

    public class SessionDetailDto
    {
        public TeacherSessionHistoryItemDto Session { get; set; } = new();
        public List<SessionDetailRecordDto> Records { get; set; } = new();
    }

    public class CourseStudentWithStatsDto
    {
        public int StudentId { get; set; }
        public string StudentNumber { get; set; } = string.Empty;
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public double AttendanceRate { get; set; }
        public int AttendedSessions { get; set; }
        public int TotalSessions { get; set; }
        public string Status { get; set; } = "Good";
        public int TheoreticalAbsences { get; set; }
        public int PracticalAbsences { get; set; }
        public bool IsAtRisk { get; set; }
        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }
}
