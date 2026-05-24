using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    public class CreateSessionTemplateDto
    {
        [Required(ErrorMessage = "Oturum türü gereklidir.")]
        [RegularExpression("^(Theoretical|Practical)$", ErrorMessage = "Oturum türü 'Theoretical' veya 'Practical' olmalıdır.")]
        public string SessionType { get; set; } = "Theoretical";
        
        [Required(ErrorMessage = "Gün seçimi gereklidir.")]
        [Range(0, 6, ErrorMessage = "Gün 0-6 arasında olmalıdır (0=Pazar, 6=Cumartesi).")]
        public int DayOfWeek { get; set; }
        
        [Required(ErrorMessage = "Sınıf seçimi gereklidir.")]
        public int ClassroomId { get; set; }
        
        [Required(ErrorMessage = "Başlangıç saati gereklidir.")]
        [RegularExpression(@"^([01]?[0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Geçerli saat formatı: HH:mm")]
        public string StartTime { get; set; } = string.Empty;
        
        [Required(ErrorMessage = "Bitiş saati gereklidir.")]
        [RegularExpression(@"^([01]?[0-9]|2[0-3]):[0-5][0-9]$", ErrorMessage = "Geçerli saat formatı: HH:mm")]
        public string EndTime { get; set; } = string.Empty;
    }

    public class SessionTemplateDto
    {
        public int Id { get; set; }
        public int CourseId { get; set; }
        
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        
        public string SessionType { get; set; } = string.Empty;
        [Obsolete("Use SessionType + client-side i18n. Removed in next major.")]
        public string SessionTypeName => SessionType == "Theoretical" ? "Teorik" : "Uygulamalı";

        public int DayOfWeek { get; set; }
        public string DayOfWeekName => GetDayOfWeekName();
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        
        public bool IsActive { get; set; }

        private string GetDayOfWeekName()
        {
            return DayOfWeek switch
            {
                0 => "Pazar",
                1 => "Pazartesi",
                2 => "Salı",
                3 => "Çarşamba",
                4 => "Perşembe",
                5 => "Cuma",
                6 => "Cumartesi",
                _ => "Bilinmeyen"
            };
        }
    }

    public class StartSessionDto
    {
        [Required(ErrorMessage = "Ders ID gereklidir.")]
        public int CourseId { get; set; }
        
        [Required(ErrorMessage = "Sınıf ID gereklidir.")]
        public int ClassroomId { get; set; }
        
        [Required(ErrorMessage = "Oturum türü gereklidir.")]
        [RegularExpression("^(Theoretical|Practical)$", ErrorMessage = "Oturum türü 'Theoretical' veya 'Practical' olmalıdır.")]
        public string SessionType { get; set; } = "Theoretical";
        
        [Range(1, 120, ErrorMessage = "QR kod geçerlilik süresi 1-120 dakika arasında olmalıdır.")]
        public int ValidityDurationMinutes { get; set; } = 15;
    }

    #region Haftalık Program DTO'ları

    public class WeeklyScheduleDto
    {
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string UserRole { get; set; } = string.Empty;
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public List<ScheduleDayDto> Days { get; set; } = new();
        
        public int TotalSessionCount => Days.Sum(d => d.Sessions.Count);
    }

    public class ScheduleDayDto
    {
        public int DayOfWeek { get; set; }
        public string DayName { get; set; } = string.Empty;
        public List<ScheduleSessionDto> Sessions { get; set; } = new();
        
        public int SessionCount => Sessions.Count;
    }

    public class ScheduleSessionDto
    {
        public int SessionTemplateId { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public string SessionType { get; set; } = string.Empty;
        [Obsolete("Use SessionType + client-side i18n. Removed in next major.")]
        public string SessionTypeName => SessionType == "Theoretical" ? "Teorik"
            : SessionType == "Practical" ? "Uygulamalı"
            : SessionType == "Exam" ? (ExamTypeName ?? "Sınav")
            : SessionType;
        public int? TeacherId { get; set; }
        public string? TeacherName { get; set; }
        public int? ExamSessionId { get; set; }
        public string? ExamType { get; set; }
        public string? ExamTypeName { get; set; }
        public string? ExamDate { get; set; }
    }

    #endregion

    #region Genişletilmiş Oturum DTO'ları

    public class ExpandedSessionDto
    {
        public string Id { get; set; } = string.Empty;
        
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public int? TeacherId { get; set; }
        public string TeacherName { get; set; } = string.Empty;
        
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        
        public string SessionType { get; set; } = string.Empty;
        [Obsolete("Use SessionType + client-side i18n. Removed in next major.")]
        public string SessionTypeName => SessionType == "Theoretical" ? "Teorik" : "Uygulamalı";

        public DateTime Date { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public DateTime StartDateTime { get; set; }
        public DateTime EndDateTime { get; set; }
        
        public bool IsOneTime { get; set; }
        public int? TemplateId { get; set; }
        public int? SingleSessionId { get; set; }
        public int? ExamSessionId { get; set; }
        public string? ExamType { get; set; }
        public string? ExamTypeName { get; set; }
        public string? Notes { get; set; }

        public bool HasOverride { get; set; }
        public int? OverrideId { get; set; }

        public int? OverrideClassroomId { get; set; }
        public string? OverrideClassroomName { get; set; }
        public string? OverrideBuildingName { get; set; }
        public TimeSpan? OverrideStartTimeValue { get; set; }
        public TimeSpan? OverrideEndTimeValue { get; set; }

        public int? OriginalClassroomId { get; set; }
        public string? OriginalClassroomName { get; set; }

        public bool IsCancelled { get; set; }
        public int? OverrideTeacherId { get; set; }
        public string? OverrideTeacherName { get; set; }
        public string? OverrideNotes { get; set; }

        public bool IsPast { get; set; }
        public bool IsCurrentlyActive { get; set; }
        public bool IsUpcoming { get; set; }

        public bool CanCheckIn => !IsCancelled && IsCurrentlyActive;
    }

    public class ConflictCheckResult
    {
        public bool HasConflict { get; set; }
        public List<string> ConflictMessages { get; set; } = new();
        public List<ConflictDetailDto> ConflictDetails { get; set; } = new();
    }

    public class ConflictDetailDto
    {
        public string ConflictType { get; set; } = string.Empty;
        public int ConflictingCourseId { get; set; }
        public string ConflictingCourseName { get; set; } = string.Empty;
        public string ConflictingTime { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
    }

    #endregion
}
