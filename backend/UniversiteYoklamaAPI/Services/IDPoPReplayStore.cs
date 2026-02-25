namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// DPoP proof jti replay detection store.
    /// Her jti değeri sadece bir kez kullanılabilir.
    /// </summary>
    public interface IDPoPReplayStore
    {
        /// <summary>
        /// jti'yi tüketmeye çalışır. İlk kullanımda true döner, tekrar kullanımda false.
        /// </summary>
        /// <param name="jti">DPoP proof'un benzersiz tanımlayıcısı</param>
        /// <param name="lifetime">jti'nin saklanma süresi (freshness window)</param>
        /// <returns>true: jti ilk kez kullanıldı, false: replay tespit edildi</returns>
        Task<bool> TryConsumeAsync(string jti, TimeSpan lifetime);
    }
}
