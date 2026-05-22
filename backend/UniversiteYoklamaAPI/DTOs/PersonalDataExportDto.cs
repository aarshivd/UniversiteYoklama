namespace UniversiteYoklamaAPI.DTOs
{
    public class PersonalDataExportDto
    {
        public DateTime ExportDate { get; set; }
        public PersonalDataProfileDto Profile { get; set; } = new();
        public List<PersonalDataAttendanceDto> AttendanceRecords { get; set; } = new();
        public List<PersonalDataDeviceDto> Devices { get; set; } = new();
        public List<PersonalDataExcuseDto> Excuses { get; set; } = new();
    }

    public class PersonalDataProfileDto
    {
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? StudentNumber { get; set; }
        public string UserType { get; set; } = string.Empty;
        public bool IsEmailVerified { get; set; }
        public DateTime CreatedDate { get; set; }
    }

    public class PersonalDataAttendanceDto
    {
        public int SessionId { get; set; }
        public bool IsPresent { get; set; }
        public bool IsExcused { get; set; }
        public DateTime? Timestamp { get; set; }
        public decimal? LocationLatitude { get; set; }
        public decimal? LocationLongitude { get; set; }
        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? DeviceHash { get; set; }
    }

    public class PersonalDataDeviceDto
    {
        public string DeviceName { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public DateTime RegisteredAt { get; set; }
    }

    public class PersonalDataExcuseDto
    {
        public string Reason { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime SubmittedAt { get; set; }
    }
}
