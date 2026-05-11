namespace UniversiteYoklamaAPI.Services
{
    public interface ISystemTimeService
    {
        DateTime GetNow();

        DateTime ToLocalTime(DateTime utcTime);

        DateTime? ToLocalTime(DateTime? utcTime);

        TimeSpan GetUtcOffset();

        string GetTimeZoneId();

        string GetIanaTimeZoneId();

        DateTime ToUtcTime(DateTime localTime);

        DateTime? ToUtcTime(DateTime? localTime);

        Task ReloadTimeZoneAsync();
    }
}
