using System.Collections.Concurrent;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// In-memory DPoP jti replay detection.
    /// ConcurrentDictionary ile thread-safe.
    /// Lazy cleanup ile expire olan entry'ler temizlenir.
    /// Not: Tek sunucu için uygundur. Dağıtık ortamda Redis tabanlı store gereklidir.
    /// </summary>
    public class MemoryDPoPReplayStore : IDPoPReplayStore
    {
        private readonly ConcurrentDictionary<string, DateTime> _store = new();
        private DateTime _lastCleanup = DateTime.UtcNow;
        private readonly TimeSpan _cleanupInterval = TimeSpan.FromMinutes(5);

        public Task<bool> TryConsumeAsync(string jti, TimeSpan lifetime)
        {
            // Lazy cleanup — her 5 dakikada bir eski entry'leri temizle
            var now = DateTime.UtcNow;
            if (now - _lastCleanup > _cleanupInterval)
            {
                _lastCleanup = now;
                CleanupExpired(now);
            }

            var expiresAt = now.Add(lifetime);

            // TryAdd: true = ilk kez eklendi (geçerli), false = zaten var (replay)
            var consumed = _store.TryAdd(jti, expiresAt);
            return Task.FromResult(consumed);
        }

        private void CleanupExpired(DateTime now)
        {
            foreach (var kvp in _store)
            {
                if (kvp.Value < now)
                {
                    _store.TryRemove(kvp.Key, out _);
                }
            }
        }
    }
}
