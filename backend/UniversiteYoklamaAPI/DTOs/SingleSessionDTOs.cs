namespace UniversiteYoklamaAPI.DTOs
{
    public class SingleSessionDto
    {
        public int Id { get; set; }
        public int CourseId { get; set; }
        public int ClassroomId { get; set; } // YENİ
        public string ClassroomName { get; set; } = ""; // YENİ
        public string BuildingName { get; set; } = ""; // YENİ
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string SessionType { get; set; }
        public DateTime StartDateTime { get; set; }
        public DateTime EndDateTime { get; set; }
        public bool IsOneTime { get; set; }
        public bool IsActive { get; set; }
    }

    public class CreateSingleSessionDto
    {
        public required string SessionType { get; set; } // "Theoretical" or "Practical"
        public required string Date { get; set; } // "YYYY-MM-DD"
        public int ClassroomId { get; set; } // YENİ - ZORUNLU
        public required string StartTime { get; set; } // "HH:mm"
        public required string EndTime { get; set; } // "HH:mm"
    }
    public class AbsenceLimitsDto
    {
        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }
    }
}