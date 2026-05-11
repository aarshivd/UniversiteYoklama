using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace UniversiteYoklamaAPI.Hubs
{
    [Authorize]
    public class DeviceHub : Hub
    {
        private readonly ILogger<DeviceHub> _logger;

        public DeviceHub(ILogger<DeviceHub> logger)
        {
            _logger = logger;
        }

        public override async Task OnConnectedAsync()
        {
            var userId = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!string.IsNullOrEmpty(userId))
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, GroupForUser(userId));
                _logger.LogDebug("DeviceHub: Client {ConnectionId} joined group user-{UserId}", Context.ConnectionId, userId);
            }
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            _logger.LogDebug("DeviceHub: Client {ConnectionId} disconnected", Context.ConnectionId);
            await base.OnDisconnectedAsync(exception);
        }

        public static string GroupForUser(int userId) => $"user-{userId}";
        public static string GroupForUser(string userId) => $"user-{userId}";
    }

    public static class DeviceHubEvents
    {
        public const string DeviceApproved = "DeviceApproved";
        public const string DeviceRejected = "DeviceRejected";
        public const string DeviceDeactivated = "DeviceDeactivated";
        public const string NewDeviceLogin = "NewDeviceLogin";
    }
}
