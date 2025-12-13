namespace UniversiteYoklamaAPI.DTOs
{
public class SessionTemplateDto
    {
        public int Id { get; set; }
        public int CourseId { get; set; }
       public int ClassroomId { get; set; } // YENİ
        public string ClassroomName { get; set; } = ""; // YENİ
        public string BuildingName { get; set; } = ""; // YENİ
        public required string SessionType { get; set; } // "Theoretical" or "Practical"
        public int DayOfWeek { get; set; } // 0-6
        public string StartTime { get; set; } = ""; // "HH:mm" format
        public string EndTime { get; set; } = ""; // "HH:mm" format
        public bool IsActive { get; set; }
        public string DayOfWeekName => GetDayOfWeekName(DayOfWeek);
        
        private string GetDayOfWeekName(int day)
        {
            return day switch
            {
                0 => "Pazar",
                1 => "Pazartesi",
                2 => "Sali",
                3 => "Carsamba",
                4 => "Persembe",
                5 => "Cuma",
                6 => "Cumartesi",
                _ => ""
            };
        }
    }

    public class CreateSessionTemplateDto
    {
        public required string SessionType { get; set; }
        public int DayOfWeek { get; set; }
        public int ClassroomId { get; set; } // YENİ
        public required string StartTime { get; set; } // "HH:mm"
        public required string EndTime { get; set; } // "HH:mm"
    }

    public class StartSessionDto
    {
        public int CourseId { get; set; }
        public int ClassroomId { get; set; }  // YENİ
        public int ValidityDurationMinutes { get; set; } = 15;
    }

    /// <summary>
    /// Haftalık program DTO - Öğrenci, Öğretmen veya Admin için
    /// </summary>
    public class WeeklyScheduleDto
    {
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string UserRole { get; set; } = string.Empty;
        public List<ScheduleDayDto> Days { get; set; } = new List<ScheduleDayDto>();
    }

    /// <summary>
    /// Haftanın bir gününün programı
    /// </summary>
    public class ScheduleDayDto
    {
        public int DayOfWeek { get; set; } // 0 = Pazar, 1 = Pazartesi, vs
        public string DayName { get; set; } = string.Empty;
        public List<ScheduleSessionDto> Sessions { get; set; } = new List<ScheduleSessionDto>();
    }

    /// <summary>
    /// Programdaki bir oturum
    /// </summary>
    public class ScheduleSessionDto
    {
        public int SessionTemplateId { get; set; }
        public int CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public string SessionType { get; set; } = string.Empty; // "Theoretical", "Practical"
        public string? TeacherName { get; set; }
    }
}
