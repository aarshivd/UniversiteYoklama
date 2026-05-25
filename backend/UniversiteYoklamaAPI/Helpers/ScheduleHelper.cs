namespace UniversiteYoklamaAPI.Helpers
{
    public static class ScheduleHelper
    {
        public static string GetDayOfWeekName(int dayOfWeek)
        {
            return dayOfWeek switch
            {
                0 => "Pazar",
                1 => "Pazartesi",
                2 => "SalÄ±",
                3 => "Ã‡arÅŸamba",
                4 => "PerÅŸembe",
                5 => "Cuma",
                6 => "Cumartesi",
                _ => "Bilinmeyen"
            };
        }

        public static string GetShortDayName(int dayOfWeek)
        {
            return dayOfWeek switch
            {
                0 => "Paz",
                1 => "Pzt",
                2 => "Sal",
                3 => "Ã‡ar",
                4 => "Per",
                5 => "Cum",
                6 => "Cmt",
                _ => "?"
            };
        }

        public static string GenerateScheduleSummary(IEnumerable<Models.SessionTemplate>? templates)
        {
            if (templates == null || !templates.Any())
                return "Program belirlenmemiÅŸ";

            var activeTemplates = templates
                .Where(t => t.IsActive)
                .OrderBy(t => t.DayOfWeek == 0 ? 7 : t.DayOfWeek)
                .ThenBy(t => t.StartTime);

            var summaryParts = activeTemplates.Select(t =>
            {
                var dayShort = GetShortDayName(t.DayOfWeek);
                var startTime = t.StartTime.ToString(@"HH\:mm");
                var endTime = t.EndTime.ToString(@"HH\:mm");
                var typeShort = t.SessionType == "Theoretical" ? "T" : "U";
                return $"{dayShort} {startTime}-{endTime} ({typeShort})";
            });

            return string.Join(", ", summaryParts);
        }

        public static string DetermineCourseType(IEnumerable<DTOs.CreateSessionTemplateDto>? templates)
        {
            if (templates == null || !templates.Any())
                return "Both";

            var hasTheoretical = templates.Any(t => t.SessionType == "Theoretical");
            var hasPractical = templates.Any(t => t.SessionType == "Practical");

            if (hasTheoretical && hasPractical) return "Both";
            if (hasTheoretical) return "Theoretical";
            if (hasPractical) return "Practical";
            return "Both";
        }

        public static string FormatTime(TimeSpan time)
        {
            return time.ToString(@"HH\:mm");
        }

        public static TimeSpan ParseTime(string time)
        {
            if (TimeSpan.TryParse(time, out var result))
                return result;
            return TimeSpan.Zero;
        }

        public static DateTime ParseDate(string date)
        {
            if (DateTime.TryParse(date, out var result))
                return result.Date;
            return UniversiteYoklamaAPI.Helpers.TimeHelper.Now.Date;
        }

        public static bool TimesOverlap(TimeSpan start1, TimeSpan end1, TimeSpan start2, TimeSpan end2)
        {
            return start1 < end2 && end1 > start2;
        }

        public static bool DateTimesOverlap(DateTime start1, DateTime end1, DateTime start2, DateTime end2)
        {
            return start1 < end2 && end1 > start2;
        }
    }
}
