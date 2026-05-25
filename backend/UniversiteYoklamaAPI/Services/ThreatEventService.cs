using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;

namespace UniversiteYoklamaAPI.Services
{
    public class ThreatEventService : IThreatEventService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<ThreatEventService> _logger;

        public ThreatEventService(ApplicationDbContext context, ILogger<ThreatEventService> logger)
        {
            _context = context;
            _logger = logger;
        }

        public Task<int> CountBySeverityAsync(string deviceFingerprintHash, string severity, TimeSpan window)
        {
            if (string.IsNullOrEmpty(deviceFingerprintHash)) return Task.FromResult(0);
            var since = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.Subtract(window);
            return _context.ThreatEvents
                .Where(t => t.DeviceFingerprintHash == deviceFingerprintHash
                    && t.Severity == severity
                    && t.CreatedAt >= since)
                .CountAsync();
        }

        public async Task<(int blockCount, int warnCount)> CountBlockAndWarnAsync(string deviceFingerprintHash, TimeSpan window)
        {
            if (string.IsNullOrEmpty(deviceFingerprintHash)) return (0, 0);
            var since = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.Subtract(window);
            var counts = await _context.ThreatEvents
                .Where(t => t.DeviceFingerprintHash == deviceFingerprintHash && t.CreatedAt >= since)
                .GroupBy(t => t.Severity)
                .Select(g => new { Severity = g.Key, Count = g.Count() })
                .ToListAsync();
            var block = counts.FirstOrDefault(x => x.Severity == "block")?.Count ?? 0;
            var warn = counts.FirstOrDefault(x => x.Severity == "warn")?.Count ?? 0;
            return (block, warn);
        }

        public async Task<int> PurgeOlderThanAsync(TimeSpan retention)
        {
            var cutoff = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.Subtract(retention);
            var oldEvents = await _context.ThreatEvents
                .Where(t => t.CreatedAt < cutoff)
                .ToListAsync();
            if (oldEvents.Count > 0)
            {
                _context.ThreatEvents.RemoveRange(oldEvents);
                await _context.SaveChangesAsync();
                _logger.LogInformation("Purged {Count} old threat events older than {Retention}", oldEvents.Count, retention);
            }
            return oldEvents.Count;
        }
    }
}
