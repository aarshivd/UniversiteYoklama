using Microsoft.EntityFrameworkCore;
using Quartz;
using UniversiteYoklamaAPI.Constants;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Jobs
{
    [DisallowConcurrentExecution]
    public class AutoBlockSuspiciousDevicesJob : IJob
    {

        private readonly ApplicationDbContext _context;
        private readonly IDeviceService _deviceService;
        private readonly IEmailService _emailService;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AutoBlockSuspiciousDevicesJob> _logger;

        public AutoBlockSuspiciousDevicesJob(
            ApplicationDbContext context,
            IDeviceService deviceService,
            IEmailService emailService,
            IConfiguration configuration,
            ILogger<AutoBlockSuspiciousDevicesJob> logger)
        {
            _context = context;
            _deviceService = deviceService;
            _emailService = emailService;
            _configuration = configuration;
            _logger = logger;
        }

        public async Task Execute(IJobExecutionContext jobContext)
        {
            if (!_configuration.GetValue<bool>("Security:StrictMode", false))
            {
                _logger.LogDebug("AutoBlockSuspiciousDevicesJob: StrictMode kapalÄ± â€” atlanÄ±yor");
                return;
            }

            var since = UniversiteYoklamaAPI.Helpers.TimeHelper.Now - DeviceConstants.AutoBlockLookbackWindow;
            var ct = jobContext.CancellationToken;

            var groups = await _context.ThreatEvents
                .Where(t => t.CreatedAt >= since
                            && t.Severity == "block"
                            && t.DeviceFingerprintHash != null)
                .GroupBy(t => t.DeviceFingerprintHash!)
                .Where(g => g.Count() >= DeviceConstants.AutoBlockThreatThreshold)
                .Select(g => new
                {
                    FingerprintHash = g.Key,
                    Count = g.Count(),
                    Threats = g.Select(t => t.ThreatType).Distinct().ToList(),
                })
                .ToListAsync(ct);

            if (groups.Count == 0)
            {
                _logger.LogDebug("AutoBlockSuspiciousDevicesJob: tehdit eÅŸiÄŸi aÅŸan cihaz yok");
                return;
            }

            int totalBlocked = 0;
            foreach (var grp in groups)
            {
                var devices = await _context.StudentDevices
                    .Where(d => d.DeviceHash == grp.FingerprintHash && d.IsActive)
                    .ToListAsync(ct);

                if (devices.Count == 0)
                {
                    _logger.LogInformation(
                        "Suspicious fingerprint {Fp} bilinen aktif cihaz deÄŸil â€” skip",
                        Truncate(grp.FingerprintHash));
                    continue;
                }

                foreach (var dev in devices)
                {
                    dev.IsActive = false;
                    dev.DeactivatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                    dev.DeactivationReason =
                        $"Auto-block: 24sa iÃ§inde {grp.Count} block-threat ({string.Join(", ", grp.Threats)})";

                    await _deviceService.IncrementTokenVersionAsync(dev.UserId);

                    await _deviceService.LogAuditAsync(
                        AuditActions.DeviceDeactivated,
                        dev.UserId,
                        $"AutoBlock: {grp.Count} threat ({string.Join(", ", grp.Threats)})",
                        null, null, "/jobs/AutoBlockSuspiciousDevicesJob", true);

                    totalBlocked++;
                }
                await _context.SaveChangesAsync(ct);

                try
                {
                    await _emailService.SendSuspiciousDeviceAlertAsync(
                        grp.FingerprintHash, grp.Count, grp.Threats);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Suspicious device alert email gÃ¶nderilemedi (fp: {Fp})",
                        Truncate(grp.FingerprintHash));
                }
            }

            _logger.LogWarning(
                "AutoBlockSuspiciousDevicesJob: {Total} cihaz auto-block edildi (24sa pencere, eÅŸik={Threshold})",
                totalBlocked, DeviceConstants.AutoBlockThreatThreshold);
        }

        private static string Truncate(string s) =>
            string.IsNullOrEmpty(s) ? "" : (s.Length > 8 ? "..." + s[^8..] : s);
    }
}
