using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public interface INotificationService
    {
        Task CreateAsync(
            int userId,
            string type,
            string title,
            string message,
            string? actionUrl = null);

        Task CreateCategorizedAsync(
            int userId,
            NotificationCategory category,
            string type,
            string title,
            string message,
            string? messageKey = null,
            object? messageParams = null,
            string? actionUrl = null);

        Task<int> CreateBulkAsync(
            IEnumerable<int> userIds,
            NotificationCategory category,
            string type,
            string title,
            string message,
            string? messageKey = null,
            object? messageParams = null,
            string? actionUrl = null);

        Task<List<NotificationDto>> GetForUserAsync(int userId, int page, int pageSize);
        Task<int> GetUnreadCountAsync(int userId);
        Task MarkAsReadAsync(int notificationId, int userId);
        Task MarkAllAsReadAsync(int userId);
        Task DeleteAsync(int notificationId, int userId);
        Task DeleteAllAsync(int userId);
    }
}
