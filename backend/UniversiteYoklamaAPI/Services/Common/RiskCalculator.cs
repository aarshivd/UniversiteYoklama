namespace UniversiteYoklamaAPI.Services.Common
{
    public enum RiskLevel
    {
        Excellent = 0,
        Good = 1,
        Warning = 2,
        Critical = 3,
        Exceeded = 4
    }

    public static class RiskCalculator
    {
        public static RiskLevel Calculate(
            int theoreticalAbsences,
            int? theoreticalLimit,
            int practicalAbsences,
            int? practicalLimit,
            double attendanceRate = 0.0)
        {
            var theoreticalExceeded = theoreticalLimit.HasValue && theoreticalLimit.Value > 0 && theoreticalAbsences >= theoreticalLimit.Value;
            var practicalExceeded = practicalLimit.HasValue && practicalLimit.Value > 0 && practicalAbsences >= practicalLimit.Value;

            if (theoreticalExceeded || practicalExceeded)
                return RiskLevel.Exceeded;

            var theoreticalAtRisk = theoreticalLimit.HasValue && theoreticalLimit.Value > 0 && theoreticalAbsences >= theoreticalLimit.Value - 1;
            var practicalAtRisk = practicalLimit.HasValue && practicalLimit.Value > 0 && practicalAbsences >= practicalLimit.Value - 1;

            if (theoreticalAtRisk || practicalAtRisk)
                return RiskLevel.Critical;

            if (attendanceRate >= 85.0) return RiskLevel.Excellent;
            if (attendanceRate >= 70.0) return RiskLevel.Good;
            if (attendanceRate >= 50.0) return RiskLevel.Warning;

            return RiskLevel.Critical;
        }

        public static string ToStatusString(RiskLevel level) => level switch
        {
            RiskLevel.Excellent => "Excellent",
            RiskLevel.Good => "Good",
            RiskLevel.Warning => "Warning",
            RiskLevel.Critical => "Critical",
            RiskLevel.Exceeded => "Exceeded",
            _ => "Good"
        };

        public static bool IsAtRisk(RiskLevel level) =>
            level == RiskLevel.Warning || level == RiskLevel.Critical || level == RiskLevel.Exceeded;

        public static string GetRiskStatusString(int missedCount, int? absenceLimit)
        {
            if (!absenceLimit.HasValue || absenceLimit.Value <= 0)
                return "Güvenli";
            if (missedCount >= absenceLimit.Value)
                return "Aştı";
            if (missedCount >= absenceLimit.Value - 1)
                return "Kritik";
            return "Güvenli";
        }
    }
}
