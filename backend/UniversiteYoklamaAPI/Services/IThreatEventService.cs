namespace UniversiteYoklamaAPI.Services
{
    public interface IThreatEventService
    {
        Task<int> CountBySeverityAsync(string deviceFingerprintHash, string severity, TimeSpan window);

        Task<(int blockCount, int warnCount)> CountBlockAndWarnAsync(string deviceFingerprintHash, TimeSpan window);

        Task<int> PurgeOlderThanAsync(TimeSpan retention);
    }
}
