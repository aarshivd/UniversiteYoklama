namespace UniversiteYoklamaAPI.Services
{
    public interface IPushNotificationService
    {
        Task<int> SendToUserAsync(int userId, string title, string body, IDictionary<string, string>? data = null);

        Task<int> SendNewDeviceLoginPromptAsync(int userId, string newDeviceLabel, string ipAddress, string locationHint);

        Task<int> SendDeviceChangeRequestStatusAsync(int userId, bool approved, string? adminNotes);
    }
}
