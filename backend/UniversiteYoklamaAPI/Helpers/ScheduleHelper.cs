namespace UniversiteYoklamaAPI.Helpers
{
    /// <summary>
    /// Ders ve oturum ile ilgili yardımcı metodlar
    /// </summary>
    public static class ScheduleHelper
    {
        /// <summary>
        /// DayOfWeek değerini Türkçe gün adına çevirir
        /// Standart: 0=Pazar, 1=Pazartesi, ..., 6=Cumartesi
        /// </summary>
        public static string GetDayOfWeekName(int dayOfWeek)
        {
            return dayOfWeek switch
            {
                0 => "Pazar",
                1 => "Pazartesi",
                2 => "Salı",
                3 => "Çarşamba",
                4 => "Perşembe",
                5 => "Cuma",
                6 => "Cumartesi",
                _ => "Bilinmeyen"
            };
        }

        /// <summary>
        /// DayOfWeek değerini kısa Türkçe gün adına çevirir
        /// </summary>
        public static string GetShortDayName(int dayOfWeek)
        {
            return dayOfWeek switch
            {
                0 => "Paz",
                1 => "Pzt",
                2 => "Sal",
                3 => "Çar",
                4 => "Per",
                5 => "Cum",
                6 => "Cmt",
                _ => "?"
            };
        }

        /// <summary>
        /// Oturum şablonlarından program özeti oluşturur
        /// Örnek: "Pzt 09:00-10:30 (T), Çar 14:00-15:30 (U)"
        /// </summary>
        public static string GenerateScheduleSummary(IEnumerable<Models.SessionTemplate>? templates)
        {
            if (templates == null || !templates.Any())
                return "Program belirlenmemiş";

            var activeTemplates = templates
                .Where(t => t.IsActive)
                .OrderBy(t => t.DayOfWeek == 0 ? 7 : t.DayOfWeek) // Pazar en sona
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

        /// <summary>
        /// Oturum şablonlarından ders türünü belirler
        /// </summary>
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

        /// <summary>
        /// TimeSpan'ı HH:mm formatına çevirir
        /// </summary>
        public static string FormatTime(TimeSpan time)
        {
            return time.ToString(@"HH\:mm");
        }

        /// <summary>
        /// String'i TimeSpan'a çevirir (HH:mm format)
        /// </summary>
        public static TimeSpan ParseTime(string time)
        {
            if (TimeSpan.TryParse(time, out var result))
                return result;
            return TimeSpan.Zero;
        }

        /// <summary>
        /// String'i DateTime'a çevirir (yyyy-MM-dd format)
        /// </summary>
        public static DateTime ParseDate(string date)
        {
            if (DateTime.TryParse(date, out var result))
                return result.Date;
            return DateTime.UtcNow.Date;
        }

        /// <summary>
        /// İki zaman aralığının çakışıp çakışmadığını kontrol eder
        /// </summary>
        public static bool TimesOverlap(TimeSpan start1, TimeSpan end1, TimeSpan start2, TimeSpan end2)
        {
            return start1 < end2 && end1 > start2;
        }

        /// <summary>
        /// İki DateTime aralığının çakışıp çakışmadığını kontrol eder
        /// </summary>
        public static bool DateTimesOverlap(DateTime start1, DateTime end1, DateTime start2, DateTime end2)
        {
            return start1 < end2 && end1 > start2;
        }
    }
}