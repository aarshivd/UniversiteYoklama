using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.DTOs
{
    public class NotificationDto
    {
        public int Id { get; set; }
        public string Type { get; set; } = string.Empty;
        public NotificationCategory Category { get; set; }
        public string CategoryName => Category.ToString();
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string? MessageKey { get; set; }
        public string? MessageParamsJson { get; set; }
        public bool IsRead { get; set; }
        public DateTime? ReadAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public string? ActionUrl { get; set; }
    }

    public class UnreadCountDto
    {
        public int Count { get; set; }
    }
}
