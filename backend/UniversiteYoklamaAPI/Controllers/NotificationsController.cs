using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class NotificationsController : ControllerBase
    {
        private readonly INotificationService _notificationService;
        private readonly ILogger<NotificationsController> _logger;

        public NotificationsController(INotificationService notificationService, ILogger<NotificationsController> logger)
        {
            _notificationService = notificationService;
            _logger = logger;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
                throw new UnauthorizedAccessException("Geçerli kullanıcı kimliği bulunamadı.");
            return userId;
        }

        /// <summary>GET /api/notifications?page=1&amp;pageSize=20</summary>
        [HttpGet]
        public async Task<ActionResult<ApiResponseDto<List<NotificationDto>>>> GetAll(
            [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            if (pageSize > 100) pageSize = 100;
            try
            {
                var userId = GetCurrentUserId();
                var items = await _notificationService.GetForUserAsync(userId, page, pageSize);
                return Ok(ApiResponseDto<List<NotificationDto>>.SuccessResult(items));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching notifications");
                return StatusCode(500, ApiResponseDto<List<NotificationDto>>.ErrorResult("Bildirimler alınamadı."));
            }
        }

        /// <summary>GET /api/notifications/unread-count</summary>
        [HttpGet("unread-count")]
        public async Task<ActionResult<ApiResponseDto<UnreadCountDto>>> GetUnreadCount()
        {
            try
            {
                var userId = GetCurrentUserId();
                var count = await _notificationService.GetUnreadCountAsync(userId);
                return Ok(ApiResponseDto<UnreadCountDto>.SuccessResult(new UnreadCountDto { Count = count }));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching unread count");
                return StatusCode(500, ApiResponseDto<UnreadCountDto>.ErrorResult("Okunmamış sayısı alınamadı."));
            }
        }

        /// <summary>PUT /api/notifications/{id}/read</summary>
        [HttpPut("{id}/read")]
        public async Task<ActionResult<ApiResponseDto<object>>> MarkAsRead(int id)
        {
            try
            {
                var userId = GetCurrentUserId();
                await _notificationService.MarkAsReadAsync(id, userId);
                return Ok(ApiResponseDto<object>.SuccessResult(null, "Bildirim okundu olarak işaretlendi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error marking notification {Id} as read", id);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Bildirim güncellenemedi."));
            }
        }

        /// <summary>PUT /api/notifications/read-all</summary>
        [HttpPut("read-all")]
        public async Task<ActionResult<ApiResponseDto<object>>> MarkAllAsRead()
        {
            try
            {
                var userId = GetCurrentUserId();
                await _notificationService.MarkAllAsReadAsync(userId);
                return Ok(ApiResponseDto<object>.SuccessResult(null, "Tüm bildirimler okundu olarak işaretlendi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error marking all notifications as read");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Bildirimler güncellenemedi."));
            }
        }

        /// <summary>DELETE /api/notifications/{id}</summary>
        [HttpDelete("{id}")]
        public async Task<ActionResult<ApiResponseDto<object>>> Delete(int id)
        {
            try
            {
                var userId = GetCurrentUserId();
                await _notificationService.DeleteAsync(id, userId);
                return Ok(ApiResponseDto<object>.SuccessResult(null, "Bildirim silindi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting notification {Id}", id);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Bildirim silinemedi."));
            }
        }

        /// <summary>DELETE /api/notifications</summary>
        [HttpDelete]
        public async Task<ActionResult<ApiResponseDto<object>>> DeleteAll()
        {
            try
            {
                var userId = GetCurrentUserId();
                await _notificationService.DeleteAllAsync(userId);
                return Ok(ApiResponseDto<object>.SuccessResult(null, "Tüm bildirimler silindi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting all notifications");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Bildirimler silinemedi."));
            }
        }
    }
}
