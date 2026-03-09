using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace UniversiteYoklamaAPI.Hubs
{
    /// <summary>
    /// SignalR hub: öğretmen aktif oturum sayfasına canlı yoklama güncellemeleri gönderir.
    /// Bağlantı: /hubs/attendance
    /// </summary>
    [Authorize(Roles = "Teacher,Admin")]
    public class AttendanceHub : Hub
    {
        private readonly ILogger<AttendanceHub> _logger;

        public AttendanceHub(ILogger<AttendanceHub> logger)
        {
            _logger = logger;
        }

        /// <summary>
        /// Öğretmen bir oturum grubuna katılır — o oturuma ait güncellemeleri alır.
        /// </summary>
        public async Task JoinSession(string sessionId)
        {
            var groupName = $"session-{sessionId}";
            await Groups.AddToGroupAsync(Context.ConnectionId, groupName);
            _logger.LogInformation("Client {ConnectionId} joined group {Group}", Context.ConnectionId, groupName);
        }

        /// <summary>
        /// Öğretmen oturum grubundan ayrılır.
        /// </summary>
        public async Task LeaveSession(string sessionId)
        {
            var groupName = $"session-{sessionId}";
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, groupName);
            _logger.LogInformation("Client {ConnectionId} left group {Group}", Context.ConnectionId, groupName);
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            _logger.LogInformation("Client {ConnectionId} disconnected", Context.ConnectionId);
            await base.OnDisconnectedAsync(exception);
        }
    }
}
