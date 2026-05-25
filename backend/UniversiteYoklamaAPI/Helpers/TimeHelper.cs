using System;

namespace UniversiteYoklamaAPI.Helpers
{
    public static class TimeHelper
    {
        private static readonly TimeZoneInfo TurkeyTimeZone;

        static TimeHelper()
        {
            try
            {
                // Windows
                TurkeyTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Turkey Standard Time");
            }
            catch (TimeZoneNotFoundException)
            {
                try
                {
                    // Linux / macOS
                    TurkeyTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Istanbul");
                }
                catch (TimeZoneNotFoundException)
                {
                    // Fallback if neither is found (e.g., weird environment)
                    // Turkey is strictly UTC+3 all year round since 2016.
                    TurkeyTimeZone = TimeZoneInfo.CreateCustomTimeZone("TRT", new TimeSpan(3, 0, 0), "Turkey Time", "Turkey Time");
                }
            }
        }

        /// <summary>
        /// Gets the current time in Turkey (UTC+3).
        /// Replaces DateTime.Now and DateTime.UtcNow usage to ensure timezone consistency.
        /// </summary>
        public static DateTime Now => TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, TurkeyTimeZone);

        /// <summary>
        /// Converts a given UTC DateTime to Turkey Time.
        /// </summary>
        public static DateTime ConvertToTurkeyTime(DateTime utcDateTime)
        {
            if (utcDateTime.Kind == DateTimeKind.Local)
            {
                utcDateTime = utcDateTime.ToUniversalTime();
            }
            return TimeZoneInfo.ConvertTimeFromUtc(utcDateTime, TurkeyTimeZone);
        }
    }
}
