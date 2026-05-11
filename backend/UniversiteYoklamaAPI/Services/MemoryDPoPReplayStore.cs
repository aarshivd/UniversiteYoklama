using System.Collections.Concurrent;

namespace UniversiteYoklamaAPI.Services
{
    public class MemoryDPoPReplayStore : IDPoPReplayStore
    {
        private readonly ConcurrentDictionary<string, DateTime> _store = new();
        private DateTime _lastCleanup = DateTime.UtcNow;
        private readonly TimeSpan _cleanupInterval = TimeSpan.FromMinutes(5);

        public Task<bool> TryConsumeAsync(string jti, TimeSpan lifetime)
        {
            var now = DateTime.UtcNow;
            if (now - _lastCleanup > _cleanupInterval)
            {
                _lastCleanup = now;
                CleanupExpired(now);
            }

            var expiresAt = now.Add(lifetime);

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

        public Task<int> CleanupExpiredAsync()
        {
            var now = DateTime.UtcNow;
            var purged = 0;
            foreach (var kvp in _store)
            {
                if (kvp.Value < now && _store.TryRemove(kvp.Key, out _))
                {
                    purged++;
                }
            }
            _lastCleanup = now;
            return Task.FromResult(purged);
        }
    }
}
