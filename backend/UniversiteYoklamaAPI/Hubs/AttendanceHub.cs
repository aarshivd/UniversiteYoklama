using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace UniversiteYoklamaAPI.Hubs
{
    [Authorize(Roles = "Teacher,Admin")]
    public class AttendanceHub : Hub
    {
        private readonly ILogger<AttendanceHub> _logger;

        public AttendanceHub(ILogger<AttendanceHub> logger)
        {
            _logger = logger;
        }

        public async Task JoinSession(string sessionId)
        {
            var groupName = $"session-{sessionId}";
            await Groups.AddToGroupAsync(Context.ConnectionId, groupName);
            _logger.LogInformation("Client {ConnectionId} joined group {Group}", Context.ConnectionId, groupName);
        }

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
