using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Caching.Distributed;

namespace UniversiteYoklamaAPI.Filters
{
    public class IdempotencyKeyAttribute : Attribute, IAsyncActionFilter
    {
        private static readonly TimeSpan Ttl = TimeSpan.FromHours(24);
        private const string KeyPrefix = "idem:";
        private const int MaxResponseBodySize = 10 * 1024;

        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var key = context.HttpContext.Request.Headers["Idempotency-Key"].FirstOrDefault();
            if (string.IsNullOrWhiteSpace(key) || key.Length < 8 || key.Length > 128)
            {
                await next();
                return;
            }

            var cache = context.HttpContext.RequestServices.GetRequiredService<IDistributedCache>();
            var cacheKey = $"{KeyPrefix}{key}";

            var cached = await cache.GetStringAsync(cacheKey);
            if (!string.IsNullOrEmpty(cached))
            {
                try
                {
                    var snapshot = JsonSerializer.Deserialize<IdempotencyResponseSnapshot>(cached);
                    if (snapshot != null)
                    {
                        context.HttpContext.Response.Headers["Idempotency-Replay"] = "true";
                        context.Result = new ObjectResult(snapshot.Body)
                        {
                            StatusCode = snapshot.StatusCode,
                        };
                        return;
                    }
                }
                catch (JsonException)
                {
                    await cache.RemoveAsync(cacheKey);
                }
            }

            var executed = await next();

            if (executed.Result is ObjectResult result && result.StatusCode is >= 200 and < 300)
            {
                try
                {
                    var bodyJson = JsonSerializer.Serialize(result.Value);
                    if (bodyJson.Length <= MaxResponseBodySize)
                    {
                        var snapshot = new IdempotencyResponseSnapshot
                        {
                            StatusCode = result.StatusCode ?? 200,
                            Body = result.Value,
                        };
                        await cache.SetStringAsync(
                            cacheKey,
                            JsonSerializer.Serialize(snapshot),
                            new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = Ttl });
                    }
                }
                catch
                {
                }
            }
        }

        private class IdempotencyResponseSnapshot
        {
            public int StatusCode { get; set; }
            public object? Body { get; set; }
        }
    }
}
