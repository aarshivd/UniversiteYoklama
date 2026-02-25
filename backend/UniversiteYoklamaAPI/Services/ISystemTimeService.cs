namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// Sistem zaman dilimi servisi.
    /// DB'deki SystemSettings tablosundan okunan zaman dilimine göre
    /// UTC zamanları yerel zamana çevirir.
    /// </summary>
    public interface ISystemTimeService
    {
        /// <summary>
        /// Yapılandırılmış zaman diliminde şu anki zamanı döndürür.
        /// </summary>
        DateTime GetNow();

        /// <summary>
        /// UTC zamanı yapılandırılmış zaman dilimine çevirir.
        /// </summary>
        DateTime ToLocalTime(DateTime utcTime);

        /// <summary>
        /// Nullable UTC zamanı yapılandırılmış zaman dilimine çevirir.
        /// </summary>
        DateTime? ToLocalTime(DateTime? utcTime);

        /// <summary>
        /// Yapılandırılmış zaman diliminin UTC offset'ini TimeSpan olarak döndürür.
        /// </summary>
        TimeSpan GetUtcOffset();

        /// <summary>
        /// Aktif zaman dilimi ID'sini döndürür.
        /// </summary>
        string GetTimeZoneId();

        /// <summary>
        /// Yapılandırılmış zaman diliminden UTC'ye çevirir (input parsing için).
        /// </summary>
        DateTime ToUtcTime(DateTime localTime);

        /// <summary>
        /// Nullable yerel zamanı UTC'ye çevirir.
        /// </summary>
        DateTime? ToUtcTime(DateTime? localTime);

        /// <summary>
        /// DB'den zaman dilimini yeniden yükler (ayar değiştiğinde çağrılır).
        /// </summary>
        Task ReloadTimeZoneAsync();
    }
}
