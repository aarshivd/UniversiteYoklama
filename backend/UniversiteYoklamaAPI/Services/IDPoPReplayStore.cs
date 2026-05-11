namespace UniversiteYoklamaAPI.Services
{
    public interface IDPoPReplayStore
    {
        Task<bool> TryConsumeAsync(string jti, TimeSpan lifetime);
    }
}
