using System.Text.Json;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Hubs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class NotificationService : INotificationService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<NotificationService> _logger;
        private readonly IHubContext<NotificationHub>? _hubContext;
        private readonly IAuditLogService? _auditLogService;

        public NotificationService(
            ApplicationDbContext context,
            ILogger<NotificationService> logger,
            IHubContext<NotificationHub>? hubContext = null,
            IAuditLogService? auditLogService = null)
        {
            _context = context;
            _logger = logger;
            _hubContext = hubContext;
            _auditLogService = auditLogService;
        }

        public Task CreateAsync(int userId, string type, string title, string message, string? actionUrl = null)
            => CreateCategorizedAsync(userId, NotificationCategory.System, type, title, message, null, null, actionUrl);

        public async Task CreateCategorizedAsync(
            int userId,
            NotificationCategory category,
            string type,
            string title,
            string message,
            string? messageKey = null,
            object? messageParams = null,
            string? actionUrl = null)
        {
            try
            {
                var notification = new Notification
                {
                    UserId = userId,
                    Type = type,
                    Category = category,
                    Title = title,
                    Message = message,
                    MessageKey = messageKey,
                    MessageParamsJson = messageParams != null ? JsonSerializer.Serialize(messageParams) : null,
                    ActionUrl = actionUrl,
                    CreatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    IsRead = false,
                };
                _context.Notifications.Add(notification);
                await _context.SaveChangesAsync();

                await TryBroadcastAsync(userId, MapToDto(notification));
                await TryAuditAsync(userId, type, category);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to create notification for user {UserId} type {Type}", userId, type);
            }
        }

        public async Task<int> CreateBulkAsync(
            IEnumerable<int> userIds,
            NotificationCategory category,
            string type,
            string title,
            string message,
            string? messageKey = null,
            object? messageParams = null,
            string? actionUrl = null)
        {
            var ids = userIds.Distinct().ToList();
            if (ids.Count == 0) return 0;

            var paramsJson = messageParams != null ? JsonSerializer.Serialize(messageParams) : null;
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

            try
            {
                var entities = ids.Select(uid => new Notification
                {
                    UserId = uid,
                    Type = type,
                    Category = category,
                    Title = title,
                    Message = message,
                    MessageKey = messageKey,
                    MessageParamsJson = paramsJson,
                    ActionUrl = actionUrl,
                    CreatedAt = now,
                    IsRead = false,
                }).ToList();

                _context.Notifications.AddRange(entities);
                await _context.SaveChangesAsync();

                foreach (var entity in entities)
                {
                    await TryBroadcastAsync(entity.UserId, MapToDto(entity));
                }

                if (_auditLogService != null)
                {
                    try
                    {
                        await _auditLogService.LogAsync(
                            AuditActions.NotificationCreated,
                            null,
                            $"Bulk notification: {type} â†’ {ids.Count} kullanÄ±cÄ± (category={category})",
                            entityType: "Notification",
                            entityId: null);
                    }
                    catch (Exception auditEx)
                    {
                        _logger.LogWarning(auditEx, "Bulk audit log failed for {Type}", type);
                    }
                }

                return entities.Count;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed bulk notification create type={Type} userCount={Count}", type, ids.Count);
                return 0;
            }
        }

        public async Task<List<NotificationDto>> GetForUserAsync(int userId, int page, int pageSize)
        {
            return await _context.Notifications
                .Where(n => n.UserId == userId)
                .OrderByDescending(n => n.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .AsNoTracking()
                .Select(n => new NotificationDto
                {
                    Id = n.Id,
                    Type = n.Type,
                    Category = n.Category,
                    Title = n.Title,
                    Message = n.Message,
                    MessageKey = n.MessageKey,
                    MessageParamsJson = n.MessageParamsJson,
                    IsRead = n.IsRead,
                    ReadAt = n.ReadAt,
                    CreatedAt = n.CreatedAt,
                    ActionUrl = n.ActionUrl,
                })
                .ToListAsync();
        }

        public async Task<int> GetUnreadCountAsync(int userId)
        {
            return await _context.Notifications
                .Where(n => n.UserId == userId && !n.IsRead)
                .CountAsync();
        }

        public async Task MarkAsReadAsync(int notificationId, int userId)
        {
            var notification = await _context.Notifications
                .FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == userId);
            if (notification != null && !notification.IsRead)
            {
                notification.IsRead = true;
                notification.ReadAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                await _context.SaveChangesAsync();
                await TryBroadcastUnreadCountAsync(userId);
            }
        }

        public async Task MarkAllAsReadAsync(int userId)
        {
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            await _context.Notifications
                .Where(n => n.UserId == userId && !n.IsRead)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(n => n.IsRead, true)
                    .SetProperty(n => n.ReadAt, now));
            await TryBroadcastUnreadCountAsync(userId);
        }

        public async Task DeleteAsync(int notificationId, int userId)
        {
            await _context.Notifications
                .Where(n => n.Id == notificationId && n.UserId == userId)
                .ExecuteUpdateAsync(s => s.SetProperty(n => n.IsDeleted, true));
            await TryBroadcastUnreadCountAsync(userId);
        }

        public async Task DeleteAllAsync(int userId)
        {
            await _context.Notifications
                .Where(n => n.UserId == userId)
                .ExecuteUpdateAsync(s => s.SetProperty(n => n.IsDeleted, true));
            await TryBroadcastUnreadCountAsync(userId);
        }

        private static NotificationDto MapToDto(Notification n) => new()
        {
            Id = n.Id,
            Type = n.Type,
            Category = n.Category,
            Title = n.Title,
            Message = n.Message,
            MessageKey = n.MessageKey,
            MessageParamsJson = n.MessageParamsJson,
            IsRead = n.IsRead,
            ReadAt = n.ReadAt,
            CreatedAt = n.CreatedAt,
            ActionUrl = n.ActionUrl,
        };

        private async Task TryBroadcastAsync(int userId, NotificationDto dto)
        {
            if (_hubContext == null) return;
            try
            {
                await _hubContext.Clients
                    .Group($"user-{userId}")
                    .SendAsync(NotificationHubEvents.NotificationReceived, dto);

                var unread = await _context.Notifications
                    .Where(n => n.UserId == userId && !n.IsRead)
                    .CountAsync();

                await _hubContext.Clients
                    .Group($"user-{userId}")
                    .SendAsync(NotificationHubEvents.UnreadCountChanged, unread);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Hub broadcast failed for user {UserId}", userId);
            }
        }

        private async Task TryBroadcastUnreadCountAsync(int userId)
        {
            if (_hubContext == null) return;
            try
            {
                var unread = await _context.Notifications
                    .Where(n => n.UserId == userId && !n.IsRead)
                    .CountAsync();
                await _hubContext.Clients
                    .Group($"user-{userId}")
                    .SendAsync(NotificationHubEvents.UnreadCountChanged, unread);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Hub unread broadcast failed for user {UserId}", userId);
            }
        }

        private async Task TryAuditAsync(int userId, string type, NotificationCategory category)
        {
            if (_auditLogService == null) return;
            try
            {
                await _auditLogService.LogAsync(
                    AuditActions.NotificationCreated,
                    userId,
                    $"Notification: {type} (category={category})",
                    entityType: "Notification",
                    entityId: null);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Notification audit log failed for {Type}", type);
            }
        }
    }
}
