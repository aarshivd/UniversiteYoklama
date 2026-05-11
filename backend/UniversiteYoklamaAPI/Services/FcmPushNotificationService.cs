using FirebaseAdmin;
using FirebaseAdmin.Messaging;
using Google.Apis.Auth.OAuth2;
using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class FcmPushNotificationService : IPushNotificationService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<FcmPushNotificationService> _logger;
        private readonly bool _isInitialized;

        public FcmPushNotificationService(
            ApplicationDbContext context,
            IConfiguration configuration,
            ILogger<FcmPushNotificationService> logger)
        {
            _context = context;
            _logger = logger;

            if (FirebaseApp.DefaultInstance == null)
            {
                try
                {
                    var credPath = configuration["Firebase:CredentialsFile"]
                        ?? Environment.GetEnvironmentVariable("GOOGLE_APPLICATION_CREDENTIALS");

                    if (!string.IsNullOrEmpty(credPath) && File.Exists(credPath))
                    {
                        FirebaseApp.Create(new AppOptions
                        {
                            Credential = GoogleCredential.FromFile(credPath),
                        });
                        _isInitialized = true;
                        _logger.LogInformation("FCM initialized from {Path}", credPath);
                    }
                    else
                    {
                        _logger.LogWarning("FCM not initialized — Firebase:CredentialsFile bulunamadı. " +
                            "Push gönderim no-op modda çalışacak.");
                        _isInitialized = false;
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "FCM initialization hatası. Push gönderim devre dışı.");
                    _isInitialized = false;
                }
            }
            else
            {
                _isInitialized = true;
            }
        }

        public async Task<int> SendToUserAsync(int userId, string title, string body, IDictionary<string, string>? data = null)
        {
            if (!_isInitialized)
            {
                _logger.LogDebug("FCM no-op — userId: {UserId}, title: {Title}", userId, title);
                return 0;
            }

            var devices = await _context.PushDevices
                .Where(p => p.UserId == userId && p.IsActive)
                .ToListAsync();

            if (devices.Count == 0) return 0;

            var sentCount = 0;
            foreach (var device in devices)
            {
                try
                {
                    var message = new Message
                    {
                        Token = device.Token,
                        Notification = new FirebaseAdmin.Messaging.Notification
                        {
                            Title = title,
                            Body = body,
                        },
                        Data = data?.ToDictionary(k => k.Key, k => k.Value) ?? new Dictionary<string, string>(),
                    };

                    await FirebaseMessaging.DefaultInstance.SendAsync(message);
                    sentCount++;
                }
                catch (FirebaseMessagingException fmex)
                {
                    if (fmex.MessagingErrorCode == MessagingErrorCode.Unregistered ||
                        fmex.MessagingErrorCode == MessagingErrorCode.InvalidArgument)
                    {
                        device.IsActive = false;
                        _logger.LogInformation("Push token pasifleştirildi (invalid): {DeviceId}", device.Id);
                    }
                    else
                    {
                        _logger.LogWarning(fmex, "FCM send failed for device {DeviceId}", device.Id);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Unexpected push send error for device {DeviceId}", device.Id);
                }
            }

            await _context.SaveChangesAsync();
            return sentCount;
        }

        public Task<int> SendNewDeviceLoginPromptAsync(int userId, string newDeviceLabel, string ipAddress, string locationHint)
        {
            var title = "Yeni Cihaz Giriş Denemesi";
            var body = $"{newDeviceLabel} cihazından hesabınıza giriş yapılmaya çalışıldı. " +
                       $"Bu sizseniz ek bir işlem gerekmez. Değilseniz şifrenizi değiştirin.";

            var data = new Dictionary<string, string>
            {
                { "type", "new_device_login" },
                { "deviceLabel", newDeviceLabel },
                { "ipAddress", ipAddress ?? "" },
                { "location", locationHint ?? "" },
                { "timestamp", DateTime.UtcNow.ToString("o") },
            };

            return SendToUserAsync(userId, title, body, data);
        }

        public Task<int> SendDeviceChangeRequestStatusAsync(int userId, bool approved, string? adminNotes)
        {
            var title = approved ? "Cihaz Değişikliği Onaylandı" : "Cihaz Değişikliği Reddedildi";
            var body = approved
                ? "Cihaz değişiklik talebiniz onaylandı. Yeni cihazınızdan giriş yapabilirsiniz."
                : $"Cihaz değişiklik talebiniz reddedildi. {(string.IsNullOrEmpty(adminNotes) ? "" : "Sebep: " + adminNotes)}";

            var data = new Dictionary<string, string>
            {
                { "type", "device_change_status" },
                { "approved", approved.ToString().ToLowerInvariant() },
                { "timestamp", DateTime.UtcNow.ToString("o") },
            };

            return SendToUserAsync(userId, title, body, data);
        }
    }
}
