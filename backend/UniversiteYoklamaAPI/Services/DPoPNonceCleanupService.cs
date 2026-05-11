using UniversiteYoklamaAPI.Constants;

namespace UniversiteYoklamaAPI.Services
{
    public class DPoPNonceCleanupService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<DPoPNonceCleanupService> _logger;
        private readonly TimeSpan _interval = DeviceConstants.DPoPNonceTtl;

        public DPoPNonceCleanupService(
            IServiceProvider serviceProvider,
            ILogger<DPoPNonceCleanupService> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("DPoPNonceCleanupService started.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    using var scope = _serviceProvider.CreateScope();
                    var store = scope.ServiceProvider.GetRequiredService<IDPoPReplayStore>();

                    if (store is MemoryDPoPReplayStore memoryStore)
                    {
                        var purged = await memoryStore.CleanupExpiredAsync();
                        if (purged > 0)
                        {
                            _logger.LogInformation("DPoP nonce cleanup: {Count} expired jti purged", purged);
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "DPoPNonceCleanupService cleanup error");
                }

                await Task.Delay(_interval, stoppingToken);
            }

            _logger.LogInformation("DPoPNonceCleanupService stopped.");
        }
    }
}
