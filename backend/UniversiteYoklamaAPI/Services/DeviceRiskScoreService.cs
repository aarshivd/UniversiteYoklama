using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Constants;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class DeviceRiskScoreService : IDeviceRiskScoreService
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly ILogger<DeviceRiskScoreService> _logger;

        public DeviceRiskScoreService(
            ApplicationDbContext context,
            IConfiguration configuration,
            ILogger<DeviceRiskScoreService> logger)
        {
            _context = context;
            _configuration = configuration;
            _logger = logger;
        }

        public async Task<DeviceRiskScore> CalculateAsync(int userId, StudentDevice? device, RiskSignals signals)
        {
            int score = 0;
            var reasons = new List<string>();
            var strictMode = _configuration.GetValue<bool>("Security:StrictMode", false);

            if (device != null && !device.IsHardwareBacked)
            {
                score += strictMode ? 50 : 35;
                reasons.Add("Software-only DPoP key (no HW backing)");
            }

            if (device != null && device.IsHardwareBacked && !signals.AttestationVerified)
            {
                score += 10;
                reasons.Add("Hardware-backed key but attestation chain not verified");
            }

            if (!string.IsNullOrEmpty(signals.DeviceIntegrityVerdict)
                && signals.DeviceIntegrityVerdict != "MEETS_DEVICE_INTEGRITY")
            {
                score += 30;
                reasons.Add($"Device integrity: {signals.DeviceIntegrityVerdict}");
            }

            if (!string.IsNullOrEmpty(signals.AppIntegrityVerdict)
                && signals.AppIntegrityVerdict != "PLAY_RECOGNIZED")
            {
                score += 25;
                reasons.Add($"App verdict: {signals.AppIntegrityVerdict}");
            }

            if (signals.RecentBlockThreats > 0)
            {
                score += 40;
                reasons.Add($"RASP block-threat ({signals.RecentBlockThreats} kez son 1 saat)");
            }

            if (signals.RecentWarnThreats > 0)
            {
                score += 10;
                reasons.Add($"RASP warn-threat ({signals.RecentWarnThreats} kez son 1 saat)");
            }


            if (signals.TokenVersionMismatch)
            {
                score += 25;
                reasons.Add("Token version mismatch");
            }

            if (signals.MockLocationDetected)
            {
                score += 50;
                reasons.Add("Mock GPS detected (24sa içinde)");
            }

            if (signals.IosLocationSuspicious)
            {
                score += 10;
                reasons.Add("iOS GPS heuristic suspicious (accuracy/speed/altitude)");
            }

            var action = ResolveAction(score, strictMode);

            _logger.LogInformation(
                "RiskScore user {UserId}: {Score} → {Action} ({Reasons})",
                userId, score, action, string.Join("; ", reasons));

            await Task.CompletedTask;
            return new DeviceRiskScore
            {
                UserId = userId,
                Score = score,
                Action = action,
                Reasons = reasons,
            };
        }

        private RiskAction ResolveAction(int score, bool strictMode)
        {
            if (score < 10) return RiskAction.Allow;
            if (score < DeviceConstants.RiskScoreWarnThreshold) return RiskAction.Warn;
            if (score < DeviceConstants.RiskScoreStepUpThreshold) return strictMode ? RiskAction.StepUp : RiskAction.Warn;
            return strictMode ? RiskAction.Block : RiskAction.Warn;
        }
    }
}
