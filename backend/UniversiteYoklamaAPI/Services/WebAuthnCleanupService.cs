namespace UniversiteYoklamaAPI.Services
{
    public class WebAuthnCleanupService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<WebAuthnCleanupService> _logger;
        private readonly TimeSpan _checkInterval = TimeSpan.FromMinutes(30);

        public WebAuthnCleanupService(
            IServiceProvider serviceProvider,
            ILogger<WebAuthnCleanupService> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("WebAuthnCleanupService started.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await RunCleanupAsync();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error in WebAuthnCleanupService main loop.");
                }

                await Task.Delay(_checkInterval, stoppingToken);
            }

            _logger.LogInformation("WebAuthnCleanupService stopped.");
        }

        private async Task RunCleanupAsync()
        {
            using var scope = _serviceProvider.CreateScope();
            var webAuthnService = scope.ServiceProvider.GetRequiredService<IWebAuthnService>();
            var deviceService = scope.ServiceProvider.GetRequiredService<IDeviceService>();

            var cleanedChallenges = await webAuthnService.CleanupExpiredChallengesAsync();
            if (cleanedChallenges > 0)
            {
                _logger.LogInformation("Cleaned up {Count} expired WebAuthn challenges", cleanedChallenges);
            }

            var expiredRequests = await deviceService.ExpireOldRequestsAsync();
            if (expiredRequests > 0)
            {
                _logger.LogInformation("Expired {Count} old device change requests", expiredRequests);
            }
        }
    }
}
