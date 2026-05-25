using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;

namespace UniversiteYoklamaAPI.Services.Jobs
{
    public class FileCleanupBackgroundService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<FileCleanupBackgroundService> _logger;
        private static readonly TimeSpan InitialDelay = TimeSpan.FromMinutes(5);
        private static readonly TimeSpan RunInterval = TimeSpan.FromHours(24);
        private const int OrphanRetentionDays = 7;

        public FileCleanupBackgroundService(IServiceScopeFactory scopeFactory, ILogger<FileCleanupBackgroundService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            try { await Task.Delay(InitialDelay, stoppingToken); }
            catch (OperationCanceledException) { return; }

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    var deleted = await CleanupAsync(stoppingToken);
                    _logger.LogInformation("Orphan file cleanup completed: {Count} files deleted", deleted);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Orphan file cleanup failed");
                }

                try { await Task.Delay(RunInterval, stoppingToken); }
                catch (OperationCanceledException) { break; }
            }
        }

        private async Task<int> CleanupAsync(CancellationToken ct)
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

            var threshold = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddDays(-OrphanRetentionDays);

            var orphanExcuses = await db.ExcuseFiles
                .Where(f => f.ExcuseId == null && f.UploadedAt < threshold)
                .ToListAsync(ct);

            var orphanDevices = await db.DeviceChangeRequestFiles
                .Where(f => f.DeviceChangeRequestId == null && f.UploadedAt < threshold)
                .ToListAsync(ct);

            if (orphanExcuses.Count == 0 && orphanDevices.Count == 0)
            {
                return 0;
            }

            db.ExcuseFiles.RemoveRange(orphanExcuses);
            db.DeviceChangeRequestFiles.RemoveRange(orphanDevices);
            await db.SaveChangesAsync(ct);

            return orphanExcuses.Count + orphanDevices.Count;
        }
    }
}
