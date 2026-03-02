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

    /// <summary>
    /// Bölüm detay bilgisi - öğrenci ve öğretmen sayıları dahil
    /// </summary>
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
    // Mevcut dosyaya eklenecek DTO'lar

// Öğretmen Dashboard DTO
public class TeacherDashboardDto
{
    public TeacherStatisticsDto Statistics { get; set; } = new TeacherStatisticsDto();
    public List<TeacherCourseDto> Courses { get; set; } = new List<TeacherCourseDto>();
    public List<TodayTeacherScheduleDto> TodaySchedule { get; set; } = new List<TodayTeacherScheduleDto>();
    public List<RecentSessionDto> RecentSessions { get; set; } = new List<RecentSessionDto>();
    public required TeacherPerformanceDto Performance { get; set; }
    public List<UpcomingCourseDto> UpcomingCourses { get; set; } = new List<UpcomingCourseDto>();
}

// Öğretmen istatistikleri
public class TeacherStatisticsDto
{
    public int TotalCourses { get; set; }
    public int TotalStudents { get; set; }
    public int TotalSessionsThisMonth { get; set; }
    public int TodaySessions { get; set; }
    public double AverageAttendanceRate { get; set; }
    public int ActiveSessionsCount { get; set; }
    public int LowAttendanceCourses { get; set; }
}

// Öğretmenin dersleri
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

// Öğretmen performansı
public class TeacherPerformanceDto
{
    public double ThisMonthAttendanceRate { get; set; }
    public double LastMonthAttendanceRate { get; set; }
    public double TrendPercentage { get; set; }
    public required string TrendDirection { get; set; } // "up", "down", "stable"
    public int MostAttendedCourseId { get; set; }
    public required string MostAttendedCourseName { get; set; }
    public int LeastAttendedCourseId { get; set; }
    public required string LeastAttendedCourseName { get; set; }
}

// Yaklaşan dersler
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

// Öğrenci Dashboard DTO
public class StudentDashboardDto
{
    public StudentStatisticsDto Statistics { get; set; } = new StudentStatisticsDto();
    public List<StudentCourseStatusDto> Courses { get; set; } = new List<StudentCourseStatusDto>();
    public List<TodayStudentScheduleDto> TodaySchedule { get; set; } = new List<TodayStudentScheduleDto>();
    public List<RecentAttendanceDto> RecentAttendances { get; set; } = new List<RecentAttendanceDto>();
    public required StudentPerformanceDto Performance { get; set; }
    public List<StudentRiskDto> RiskCourses { get; set; } = new List<StudentRiskDto>();
}

// Öğrenci istatistikleri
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

// Öğrencinin ders durumu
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
    public required string Status { get; set; } // "Excellent", "Good", "Warning", "Critical"
    public int? TheoreticalAbsenceLimit { get; set; }
    public int? PracticalAbsenceLimit { get; set; }
    public int TheoreticalAbsences { get; set; }
    public int PracticalAbsences { get; set; }
    public int DayOfWeek { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
}

// Son katılımlar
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

// Öğrenci performansı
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

// Öğrencinin risk altındaki dersleri
public class StudentRiskDto
{
    public int CourseId { get; set; }
    public required string CourseCode { get; set; }
    public required string CourseName { get; set; }
    public required string RiskLevel { get; set; } // "Critical", "Warning"
    public required string RiskType { get; set; } // "Theoretical", "Practical"
    public int CurrentAbsences { get; set; }
    public int AbsenceLimit { get; set; }
    public int RemainingAbsences { get; set; }
}

// Fakülte risk öğrenci detay DTO — SuperAdmin endpoint için
// Frontend StudentAtRiskDetail tipiyle eşleşir
public class FacultyStudentRiskDetailDto
{
    public int StudentId { get; set; }
    public required string StudentName { get; set; }
    public required string StudentNumber { get; set; }
    public required string DepartmentName { get; set; }
    public int CourseId { get; set; }
    public required string CourseName { get; set; }
    public required string CourseCode { get; set; }
    public required string SessionType { get; set; } // "Theoretical" | "Practical"
    public int TotalSessions { get; set; }
    public int AttendedSessions { get; set; }
    public int AbsenceLimit { get; set; }
    public int RemainingAbsences { get; set; }
    public double AttendanceRate { get; set; }
    public required string RiskLevel { get; set; } // "Warning" | "Critical" | "Exceeded"
}

// ✅ Task 3: Absence Limit Calculation DTOs

/// <summary>
/// Öğrenci devamsızlık limiti detay DTO
/// Bir öğrencinin bir dersteki devamsızlık durumunu gösterir
/// </summary>
public class StudentAbsenceLimitDto
{
    public int StudentId { get; set; }
    public string StudentNumber { get; set; } = "";
    public string StudentName { get; set; } = "";

    public int CourseId { get; set; }
    public string CourseCode { get; set; } = "";
    public string CourseName { get; set; } = "";
    public string CourseType { get; set; } = "";

    // Teorik devamsızlık bilgileri
    public int? TheoreticalAbsenceLimit { get; set; }
    public int TheoreticalTotalSessions { get; set; }
    public int TheoreticalAttendedSessions { get; set; }
    public int TheoreticalAbsences { get; set; }
    public int? TheoreticalRemainingAbsences { get; set; }
    public string TheoreticalRiskLevel { get; set; } = "Safe"; // Safe, Warning, Critical, Exceeded

    // Uygulama devamsızlık bilgileri
    public int? PracticalAbsenceLimit { get; set; }
    public int PracticalTotalSessions { get; set; }
    public int PracticalAttendedSessions { get; set; }
    public int PracticalAbsences { get; set; }
    public int? PracticalRemainingAbsences { get; set; }
    public string PracticalRiskLevel { get; set; } = "Safe"; // Safe, Warning, Critical, Exceeded

    // Genel durum
    public string OverallRiskLevel { get; set; } = "Safe"; // En yüksek risk seviyesi
    public bool IsAtRisk { get; set; } // Warning veya üzeri ise true
}

/// <summary>
/// Risk seviyesi enum helper
/// </summary>
public static class AbsenceRiskLevel
{
    public const string Safe = "Safe";           // Limit doluyken > 2 hak kaldı
    public const string Warning = "Warning";     // 1-2 hak kaldı
    public const string Critical = "Critical";   // Limit doldu (tam limitte)
    public const string Exceeded = "Exceeded";   // Limit aşıldı
}
}