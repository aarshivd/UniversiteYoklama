namespace UniversiteYoklamaAPI.Constants
{
    public static class DeviceConstants
    {
        public const int RiskScoreWarnThreshold = 25;
        public const int RiskScoreStepUpThreshold = 45;
        public const int AutoBlockThreatThreshold = 3;
        public static readonly TimeSpan AutoBlockLookbackWindow = TimeSpan.FromHours(24);
        public static readonly TimeSpan DPoPNonceTtl = TimeSpan.FromMinutes(5);
        public static readonly TimeSpan JtiReplayWindow = TimeSpan.FromMinutes(10);
        public static readonly TimeSpan OfflineQueueFlushInterval = TimeSpan.FromSeconds(30);
    }
}
