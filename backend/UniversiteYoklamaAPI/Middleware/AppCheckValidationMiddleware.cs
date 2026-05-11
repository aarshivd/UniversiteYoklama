using System.IdentityModel.Tokens.Jwt;
using System.Text.Json;
using Microsoft.IdentityModel.Tokens;

namespace UniversiteYoklamaAPI.Middleware
{
    /// <summary>
    /// Firebase App Check token validation middleware.
    /// Only enforced when X-Client-Platform: mobile header is present.
    /// Pipeline position: after UseAuthentication, before DPoPValidationMiddleware.
    /// </summary>
    public class AppCheckValidationMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<AppCheckValidationMiddleware> _logger;
        private readonly IConfiguration _configuration;

        // Firebase App Check public keys URL
        private const string PublicKeysUrl = "https://firebaseappcheck.googleapis.com/v1/jwks";

        public AppCheckValidationMiddleware(RequestDelegate next, ILogger<AppCheckValidationMiddleware> logger, IConfiguration configuration)
        {
            _next = next;
            _logger = logger;
            _configuration = configuration;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            var enabled = _configuration.GetValue<bool>("FirebaseAppCheck:Enabled", false);
            if (!enabled)
            {
                await _next(context);
                return;
            }

            // Only enforce for mobile clients
            var platform = context.Request.Headers["X-Client-Platform"].FirstOrDefault();
            if (!string.Equals(platform, "mobile", StringComparison.OrdinalIgnoreCase))
            {
                await _next(context);
                return;
            }

            var token = context.Request.Headers["X-Firebase-AppCheck"].FirstOrDefault();
            if (string.IsNullOrEmpty(token))
            {
                _logger.LogWarning("AppCheck: Missing X-Firebase-AppCheck header from mobile client {Path}", context.Request.Path);
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                context.Response.Headers["WWW-Authenticate"] = "AppCheck error=\"appcheck_missing\"";
                await context.Response.WriteAsync("{\"success\":false,\"message\":\"App Check token required\"}");
                return;
            }

            var projectId = _configuration["FirebaseAppCheck:ProjectId"];
            if (string.IsNullOrEmpty(projectId))
            {
                // No project ID configured — skip validation (dev/test mode)
                _logger.LogWarning("AppCheck: ProjectId not configured, skipping validation");
                await _next(context);
                return;
            }

            var validation = await ValidateAppCheckTokenAsync(token, projectId);
            if (!validation.IsValid)
            {
                _logger.LogWarning("AppCheck: Invalid token from mobile client {Path}", context.Request.Path);
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                context.Response.Headers["WWW-Authenticate"] = "AppCheck error=\"appcheck_invalid\"";
                await context.Response.WriteAsync("{\"success\":false,\"message\":\"Invalid App Check token\"}");
                return;
            }

            // Phase 6: Deep claim parsing — verdict bilgisini HttpContext.Items'a yaz, AuthService okur.
            if (!string.IsNullOrEmpty(validation.Provider))
                context.Items["AppCheckProvider"] = validation.Provider;
            if (!string.IsNullOrEmpty(validation.DeviceVerdict))
                context.Items["DeviceIntegrity"] = validation.DeviceVerdict;
            if (!string.IsNullOrEmpty(validation.AppVerdict))
                context.Items["AppIntegrity"] = validation.AppVerdict;

            // H2: Platform claim cross-validation — AppCheck provider'ı UserAgent platform'u ile eşleşmeli.
            // Saldırgan web'den AppCheck token çalıp X-Client-Platform: mobile spoof'larsa
            // provider/UserAgent uyumsuzluğu tespit edilir → suspicious activity log + (strict'te reject).
            var userAgent = context.Request.Headers["User-Agent"].ToString();
            var (uaIsAndroid, uaIsIOS) = DetectMobilePlatformFromUserAgent(userAgent);
            var providerIsAndroid = string.Equals(validation.Provider, "playIntegrity", StringComparison.OrdinalIgnoreCase)
                                 || string.Equals(validation.Provider, "safetyNet", StringComparison.OrdinalIgnoreCase)
                                 || string.Equals(validation.Provider, "debug-android", StringComparison.OrdinalIgnoreCase);
            var providerIsIOS = string.Equals(validation.Provider, "appAttest", StringComparison.OrdinalIgnoreCase)
                             || string.Equals(validation.Provider, "deviceCheck", StringComparison.OrdinalIgnoreCase)
                             || string.Equals(validation.Provider, "debug-ios", StringComparison.OrdinalIgnoreCase);

            var platformMismatch = (providerIsAndroid && uaIsIOS) || (providerIsIOS && uaIsAndroid);

            if (platformMismatch)
            {
                _logger.LogWarning(
                    "AppCheck H2: provider/UserAgent mismatch — provider: {Provider}, ua-android: {Android}, ua-ios: {IOS}, path: {Path}",
                    validation.Provider, uaIsAndroid, uaIsIOS, context.Request.Path);
                context.Items["AppCheckPlatformMismatch"] = true;
            }

            // STRICT enforcement (only when StrictMode = true; transition için flag)
            var strictMode = _configuration.GetValue<bool>("Security:StrictMode", false);

            if (strictMode && platformMismatch)
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                context.Response.Headers["WWW-Authenticate"] = "AppCheck error=\"platform_mismatch\"";
                await context.Response.WriteAsync(JsonSerializer.Serialize(new
                {
                    success = false,
                    error = "platform_mismatch",
                    message = "Cihaz platformu ile AppCheck sağlayıcısı uyumsuz (spoof tespit edildi).",
                }));
                return;
            }
            if (strictMode && validation.Provider == "playIntegrity")
            {
                if (validation.DeviceVerdict != null && validation.DeviceVerdict != "MEETS_DEVICE_INTEGRITY")
                {
                    _logger.LogWarning("AppCheck STRICT: device integrity '{V}' reddedildi (path: {Path})",
                        validation.DeviceVerdict, context.Request.Path);
                    context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    context.Response.Headers["WWW-Authenticate"] = "AppCheck error=\"device_integrity_low\"";
                    await context.Response.WriteAsync(JsonSerializer.Serialize(new
                    {
                        success = false,
                        error = "device_integrity_low",
                        message = "Cihaz bütünlük kontrolünden geçmedi. Yetkisiz cihaz tespit edildi.",
                        verdict = validation.DeviceVerdict,
                    }));
                    return;
                }
                if (validation.AppVerdict != null && validation.AppVerdict != "PLAY_RECOGNIZED")
                {
                    _logger.LogWarning("AppCheck STRICT: app integrity '{V}' reddedildi (path: {Path})",
                        validation.AppVerdict, context.Request.Path);
                    context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    context.Response.Headers["WWW-Authenticate"] = "AppCheck error=\"app_integrity_low\"";
                    await context.Response.WriteAsync(JsonSerializer.Serialize(new
                    {
                        success = false,
                        error = "app_integrity_low",
                        message = "Uygulama Play Store'dan kurulmamış (sideload tespit edildi).",
                        verdict = validation.AppVerdict,
                    }));
                    return;
                }
            }

            await _next(context);
        }

        private record AppCheckValidation(
            bool IsValid,
            string? Provider = null,
            string? DeviceVerdict = null,
            string? AppVerdict = null);

        private async Task<AppCheckValidation> ValidateAppCheckTokenAsync(string token, string projectId)
        {
            try
            {
                // Fetch Firebase App Check JWKS
                using var httpClient = new HttpClient();
                httpClient.Timeout = TimeSpan.FromSeconds(5);
                var jwksJson = await httpClient.GetStringAsync(PublicKeysUrl);
                var jwks = new JsonWebKeySet(jwksJson);

                var handler = new JwtSecurityTokenHandler();
                var validationParams = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = $"https://firebaseappcheck.googleapis.com/{projectId}",
                    ValidateAudience = true,
                    ValidAudience = $"projects/{projectId}",
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKeys = jwks.Keys,
                    ClockSkew = TimeSpan.FromSeconds(30),
                };

                handler.ValidateToken(token, validationParams, out var validatedToken);

                // Phase 6: claim'leri parse et — provider, verdict
                var jwt = (JwtSecurityToken)validatedToken;
                string? provider = jwt.Claims.FirstOrDefault(c => c.Type == "provider")?.Value;
                string? deviceVerdict = ExtractFirstStringFromArrayClaim(jwt, "deviceIntegrity");
                string? appVerdict = ExtractFirstStringFromArrayClaim(jwt, "appIntegrity");

                return new AppCheckValidation(true, provider, deviceVerdict, appVerdict);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "AppCheck token validation failed");
                return new AppCheckValidation(false);
            }
        }

        /// <summary>
        /// H2: User-Agent'tan Android/iOS tespiti — AppCheck provider'ı ile cross-check için.
        /// Native React Native app'ten gelen UserAgent örnekleri:
        ///   Android: "okhttp/4.x" + custom (genelde DeviceInfo.systemName "Android")
        ///   iOS: "CFNetwork/x" + Darwin/x veya custom
        /// Web Mobile için: "Mobile" + "iPhone"/"Android" string'leri
        /// </summary>
        private static (bool isAndroid, bool isIOS) DetectMobilePlatformFromUserAgent(string? ua)
        {
            if (string.IsNullOrEmpty(ua)) return (false, false);
            var lower = ua.ToLowerInvariant();
            var isAndroid = lower.Contains("android");
            var isIOS = lower.Contains("iphone") || lower.Contains("ipad") || lower.Contains("ios")
                     || lower.Contains("darwin") || lower.Contains("cfnetwork");
            return (isAndroid, isIOS);
        }

        /// <summary>
        /// Firebase App Check Play Integrity claim'leri Array veya String olabilir.
        /// Array varsa ilk öğesini, string varsa direkt değerini döndürür.
        /// </summary>
        private static string? ExtractFirstStringFromArrayClaim(JwtSecurityToken jwt, string claimType)
        {
            var claim = jwt.Claims.FirstOrDefault(c => c.Type == claimType)?.Value;
            if (string.IsNullOrEmpty(claim)) return null;
            try
            {
                var doc = JsonDocument.Parse(claim);
                if (doc.RootElement.ValueKind == JsonValueKind.Array && doc.RootElement.GetArrayLength() > 0)
                    return doc.RootElement[0].GetString();
                if (doc.RootElement.ValueKind == JsonValueKind.String)
                    return doc.RootElement.GetString();
            }
            catch
            {
                // Plain string claim (JsonDocument.Parse fail) → direkt döndür
                return claim;
            }
            return claim;
        }
    }
}
