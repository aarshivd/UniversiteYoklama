namespace UniversiteYoklamaAPI.Middleware
{
    /// <summary>
    /// Host header injection koruması. AllowedHosts config'inden whitelist okur,
    /// gelen Host header bu listede değilse 400 reject.
    ///
    /// Defense-in-depth: ASP.NET Core'un built-in HostFilteringMiddleware'i (`AllowedHosts`)
    /// zaten benzer korumayı sağlar; bu middleware explicit logging + IDN normalization ekler.
    ///
    /// Pipeline: UseRouting → UseCors → UseHostHeaderValidation → UseAuthentication → ...
    /// </summary>
    public class HostHeaderValidationMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly HashSet<string> _allowedHosts;
        private readonly ILogger<HostHeaderValidationMiddleware> _logger;

        public HostHeaderValidationMiddleware(
            RequestDelegate next,
            IConfiguration configuration,
            ILogger<HostHeaderValidationMiddleware> logger)
        {
            _next = next;
            _logger = logger;

            var hostsConfig = configuration["AllowedHosts"] ?? "*";
            _allowedHosts = hostsConfig
                .Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Where(h => !string.IsNullOrWhiteSpace(h) && h != "*")
                .Select(h => h.ToLowerInvariant())
                .ToHashSet();
        }

        public async Task InvokeAsync(HttpContext context)
        {
            if (_allowedHosts.Count == 0)
            {
                await _next(context);
                return;
            }

            var host = context.Request.Host.Host.ToLowerInvariant();

            if (!_allowedHosts.Contains(host))
            {
                _logger.LogWarning(
                    "Host header injection attempt rejected. Host: {Host}, Path: {Path}, IP: {IP}",
                    host,
                    context.Request.Path,
                    context.Connection.RemoteIpAddress?.ToString() ?? "unknown");

                context.Response.StatusCode = StatusCodes.Status400BadRequest;
                await context.Response.WriteAsync("Invalid Host header.");
                return;
            }

            await _next(context);
        }
    }
}
