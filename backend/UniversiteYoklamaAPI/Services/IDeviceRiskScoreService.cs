using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public interface IDeviceRiskScoreService
    {
        Task<DeviceRiskScore> CalculateAsync(int userId, StudentDevice? device, RiskSignals signals);
    }

    public class RiskSignals
    {
        public bool? IsHardwareBacked { get; set; }
        public string? SecurityLevel { get; set; }

        public string? DeviceIntegrityVerdict { get; set; }
        public string? AppIntegrityVerdict { get; set; }

        public bool AttestationVerified { get; set; }

        public int RecentBlockThreats { get; set; }
        public int RecentWarnThreats { get; set; }

        public bool TokenVersionMismatch { get; set; }

        public bool MockLocationDetected { get; set; }

        public bool IosLocationSuspicious { get; set; }
    }

    public enum RiskAction { Allow, Warn, StepUp, Block }

    public class DeviceRiskScore
    {
        public int UserId { get; init; }
        public int Score { get; init; }
        public RiskAction Action { get; init; }
        public List<string> Reasons { get; init; } = new();
        public DateTime CalculatedAt { get; init; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

        public string ActionString => Action switch
        {
            RiskAction.Allow => "allow",
            RiskAction.Warn => "warn",
            RiskAction.StepUp => "stepUp",
            RiskAction.Block => "block",
            _ => "allow",
        };
    }
}
