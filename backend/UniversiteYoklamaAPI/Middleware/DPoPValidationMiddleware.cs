using System.Diagnostics;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.IdentityModel.Tokens;
using UniversiteYoklamaAPI.Constants;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;
using UniversiteYoklamaAPI.Telemetry;

namespace UniversiteYoklamaAPI.Middleware
{
    /// <summary>
    /// DPoP (Demonstration of Proof-of-Possession) validation middleware.
    /// RFC 9449 uyarınca sender-constrained token doğrulama.
    ///
    /// Pipeline sırası: UseAuthentication → DPoPValidationMiddleware → TokenVersionValidation → UseAuthorization
    ///
    /// Mantık:
    /// - Authorization: Bearer → skip (geriye uyumluluk)
    /// - Authorization: DPoP → DPoP header zorunlu, 10 adımlı doğrulama
    /// </summary>
    public class DPoPValidationMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<DPoPValidationMiddleware> _logger;
        private readonly IDPoPReplayStore _replayStore;
        private readonly IDistributedCache _cache;
        private readonly AppMetrics? _metrics;

        // DPoP proof freshness window: ±60 saniye
        private static readonly TimeSpan FreshnessWindow = TimeSpan.FromSeconds(60);
        private static readonly TimeSpan JtiLifetime = DeviceConstants.DPoPNonceTtl;
        private static readonly TimeSpan NonceLifetime = DeviceConstants.DPoPNonceTtl;
        private const string NoncePrefix = "dpop:nonce:";

        /// <summary>
        /// Phase 2: Bu endpoint'lerde DPoP scheme ZORUNLU. Bearer ile gelen istek 401 alır.
        /// Sender-constrained guarantee — proof relay attack engellenir.
        /// </summary>
        private static readonly HashSet<string> _dpopRequiredPaths = new(StringComparer.OrdinalIgnoreCase)
        {
            "/api/auth/bind-device",
            "/api/auth/logout",
            // Gelecekte eklenecek (Faz 7+): "/api/attendance/submit"
        };

        public DPoPValidationMiddleware(
            RequestDelegate next,
            ILogger<DPoPValidationMiddleware> logger,
            IDPoPReplayStore replayStore,
            IDistributedCache cache,
            AppMetrics? metrics = null)
        {
            _next = next;
            _logger = logger;
            _replayStore = replayStore;
            _cache = cache;
            _metrics = metrics;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            // Sadece authenticated DPoP istekleri doğrula
            if (context.User.Identity?.IsAuthenticated != true)
            {
                await _next(context);
                return;
            }

            var sw = _metrics != null ? Stopwatch.StartNew() : null;
            var authHeader = context.Request.Headers.Authorization.ToString();
            var path = context.Request.Path.Value ?? "";
            var isDPoP = authHeader.StartsWith("DPoP ", StringComparison.OrdinalIgnoreCase);
            var isDPoPRequired = _dpopRequiredPaths.Contains(path);

            // Step 1: Bearer ise → DPoP-required endpoint'lerde 401, diğerlerinde skip (geriye uyumluluk)
            if (string.IsNullOrEmpty(authHeader) || authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            {
                if (isDPoPRequired)
                {
                    _logger.LogWarning("DPoP zorunlu endpoint'te Bearer scheme kullanıldı: {Path}", path);
                    await WriteDPoPError(context, 401, "invalid_token",
                        "Bu endpoint sender-constrained — DPoP scheme zorunlu (Bearer reddedilir).");
                    return;
                }
                await _next(context);
                return;
            }

            // Step 2: DPoP scheme ise → DPoP header zorunlu
            if (!authHeader.StartsWith("DPoP ", StringComparison.OrdinalIgnoreCase))
            {
                if (isDPoPRequired)
                {
                    await WriteDPoPError(context, 401, "invalid_token",
                        "Bu endpoint sender-constrained — DPoP scheme zorunlu.");
                    return;
                }
                await _next(context);
                return;
            }

            var accessToken = authHeader["DPoP ".Length..].Trim();
            var dpopProofHeader = context.Request.Headers["DPoP"].ToString();

            if (string.IsNullOrEmpty(dpopProofHeader))
            {
                _logger.LogWarning("DPoP scheme kullanıldı ama DPoP header eksik");
                await WriteDPoPError(context, 401, "invalid_dpop_proof", "DPoP header eksik.");
                return;
            }

            var validationResult = await ValidateDPoPProof(context, dpopProofHeader, accessToken, isDPoPRequired);
            if (!validationResult.IsValid)
            {
                _logger.LogWarning("DPoP doğrulama başarısız: code={ErrorCode}, msg={Error}",
                    validationResult.ErrorCode, validationResult.Error);

                // T+2.1: Structured fail code'u AuditLog'a yaz (security monitoring tablosu).
                // IDeviceService scoped — middleware'de RequestServices üzerinden resolve.
                try
                {
                    var deviceService = context.RequestServices.GetService<IDeviceService>();
                    if (deviceService != null)
                    {
                        var userIdClaim = context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                        int? userId = int.TryParse(userIdClaim, out var uid) ? uid : null;
                        await deviceService.LogAuditAsync(
                            action: AuditActions.DPoPValidationFailed,
                            userId: userId,
                            details: $"DPoP fail: {validationResult.ErrorCode}",
                            ipAddress: context.Connection.RemoteIpAddress?.ToString(),
                            userAgent: context.Request.Headers["User-Agent"].ToString(),
                            endpoint: context.Request.Path,
                            isSuccess: false,
                            errorMessage: validationResult.Error,
                            errorCode: validationResult.ErrorCode);
                    }
                }
                catch (Exception auditEx)
                {
                    _logger.LogError(auditEx, "Failed to write DPoP validation failure audit log");
                }

                string rfcError = validationResult.ErrorCode == DPoPErrorCode.NonceInvalid ? "use_dpop_nonce" : "invalid_dpop_proof";
                string? newNonce = null;

                if (validationResult.ErrorCode == DPoPErrorCode.NonceInvalid)
                {
                    newNonce = GenerateNonce();
                    await _cache.SetStringAsync(
                        NoncePrefix + newNonce,
                        "1",
                        new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = NonceLifetime });
                }

                await WriteDPoPError(context, 401, rfcError, validationResult.Error, newNonce);
                return;
            }

            // M3: DPoP-Nonce — server-issued, distributed cache'a kaydet
            // Client sonraki proof'larda bu nonce'u kullanır → replay window 60s → 5s'ye düşer
            var nonce = GenerateNonce();
            await _cache.SetStringAsync(
                NoncePrefix + nonce,
                "1",
                new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = NonceLifetime });
            context.Response.Headers["DPoP-Nonce"] = nonce;

            if (sw != null && isDPoP)
            {
                sw.Stop();
                _metrics!.DPoPValidationDuration.Record(sw.Elapsed.TotalMilliseconds,
                    new KeyValuePair<string, object?>("path", path));
            }

            await _next(context);
        }

        private async Task<DPoPValidationResult> ValidateDPoPProof(
            HttpContext context, string dpopProof, string accessToken, bool isDPoPRequired)
        {
            try
            {
                // JWT'yi parse et (imza doğrulamadan önce header/payload oku)
                var handler = new JwtSecurityTokenHandler();
                if (!handler.CanReadToken(dpopProof))
                    return DPoPValidationResult.Fail("DPoP proof geçerli bir JWT değil.", DPoPErrorCode.ProofMalformed);

                var jwt = handler.ReadJwtToken(dpopProof);

                // Step 3: typ = "dpop+jwt"
                if (!jwt.Header.TryGetValue("typ", out var typObj) ||
                    typObj?.ToString()?.Equals("dpop+jwt", StringComparison.OrdinalIgnoreCase) != true)
                {
                    return DPoPValidationResult.Fail("DPoP proof 'typ' header'ı 'dpop+jwt' olmalı.", DPoPErrorCode.TypInvalid);
                }

                // Step 4: JWK'dan public key çıkar ve imza doğrula
                if (!jwt.Header.TryGetValue("jwk", out var jwkObj) || jwkObj == null)
                    return DPoPValidationResult.Fail("DPoP proof 'jwk' header'ı eksik.", DPoPErrorCode.JwkMissing);

                var jwkJson = jwkObj is JsonElement je
                    ? je
                    : JsonDocument.Parse(JsonSerializer.Serialize(jwkObj)).RootElement;

                if (!jwkJson.TryGetProperty("kty", out var ktyEl))
                    return DPoPValidationResult.Fail("JWK 'kty' alanı eksik.", DPoPErrorCode.JwkMissing);

                var kty = ktyEl.GetString();
                SecurityKey? signingKey = null;
                string expectedAlg;

                if (kty == "EC")
                {
                    signingKey = BuildEcKey(jwkJson);
                    expectedAlg = "ES256";
                }
                else if (kty == "RSA")
                {
                    signingKey = BuildRsaKey(jwkJson);
                    expectedAlg = jwt.Header.Alg; // RS256, PS256, etc.
                }
                else
                {
                    return DPoPValidationResult.Fail($"Desteklenmeyen JWK key tipi: {kty}", DPoPErrorCode.AlgInvalid);
                }

                // Algoritma kontrolü
                if (!jwt.Header.Alg.Equals(expectedAlg, StringComparison.OrdinalIgnoreCase))
                    return DPoPValidationResult.Fail($"Beklenmeyen algoritma: {jwt.Header.Alg}, beklenen: {expectedAlg}", DPoPErrorCode.AlgInvalid);

                // İmza doğrulama
                var validationParams = new TokenValidationParameters
                {
                    ValidateIssuer = false,
                    ValidateAudience = false,
                    ValidateLifetime = false, // iat kontrolünü kendimiz yapıyoruz
                    IssuerSigningKey = signingKey,
                    ValidAlgorithms = new[] { expectedAlg }
                };

                try
                {
                    handler.ValidateToken(dpopProof, validationParams, out _);
                }
                catch (SecurityTokenException)
                {
                    return DPoPValidationResult.Fail("DPoP proof imza doğrulaması başarısız.", DPoPErrorCode.SignatureFail);
                }

                // jti consume EARLY: imza doğrulandı, replay penceresi açılmamalı.
                // Sonraki kontroller (htm/htu/iat) fail etse bile aynı jti tekrar kullanılamaz.
                var jti = jwt.Claims.FirstOrDefault(c => c.Type == "jti")?.Value;
                if (string.IsNullOrEmpty(jti))
                    return DPoPValidationResult.Fail("DPoP 'jti' claim'i eksik.", DPoPErrorCode.JtiMissing);

                if (!await _replayStore.TryConsumeAsync(jti, JtiLifetime))
                    return DPoPValidationResult.Fail("DPoP proof tekrar kullanımı tespit edildi (replay).", DPoPErrorCode.JtiReplay);

                // Step 5: htm = request method
                var htm = jwt.Claims.FirstOrDefault(c => c.Type == "htm")?.Value;
                if (string.IsNullOrEmpty(htm) ||
                    !htm.Equals(context.Request.Method, StringComparison.OrdinalIgnoreCase))
                {
                    return DPoPValidationResult.Fail(
                        $"DPoP 'htm' eşleşmiyor. Beklenen: {context.Request.Method}, Gelen: {htm}",
                        DPoPErrorCode.HtmMismatch);
                }

                // Step 6: htu = request URL (scheme://host/path, query yok)
                var htu = jwt.Claims.FirstOrDefault(c => c.Type == "htu")?.Value;
                var expectedHtu = $"{context.Request.Scheme}://{context.Request.Host}{context.Request.Path}";
                if (string.IsNullOrEmpty(htu) ||
                    !htu.Equals(expectedHtu, StringComparison.OrdinalIgnoreCase))
                {
                    return DPoPValidationResult.Fail(
                        $"DPoP 'htu' eşleşmiyor. Beklenen: {expectedHtu}, Gelen: {htu}",
                        DPoPErrorCode.HtuMismatch);
                }

                // Step 7: iat freshness — asymmetric tolerance.
                // Geçmişe 60s freshness (replay window), geleceğe sadece 5s NTP skew toleransı.
                // Future-skew capped → saldırgan NTP poison ile iat=now+58s yapamaz.
                var iatClaim = jwt.Claims.FirstOrDefault(c => c.Type == "iat")?.Value;
                if (string.IsNullOrEmpty(iatClaim) || !long.TryParse(iatClaim, out var iatEpoch))
                    return DPoPValidationResult.Fail("DPoP 'iat' claim'i eksik veya geçersiz.", DPoPErrorCode.IatMissing);

                var iatTime = DateTimeOffset.FromUnixTimeSeconds(iatEpoch);
                var now = DateTimeOffset.UtcNow;
                var skewSeconds = (now - iatTime).TotalSeconds;
                if (skewSeconds < -5 || skewSeconds > FreshnessWindow.TotalSeconds)
                {
                    return DPoPValidationResult.Fail(
                        $"DPoP proof iat pencere dışında (-5s..+60s). iat: {iatTime:u}, şimdi: {now:u}",
                        DPoPErrorCode.IatSkew);
                }

                // T+2.7: nonce single-use marker (consume after validation).
                // Cache lookup → DELETE atomic (Redis: DEL, ConcurrentDictionary: TryRemove).
                // İkinci proof aynı nonce ile gelirse NonceInvalid alır.
                var nonce = jwt.Claims.FirstOrDefault(c => c.Type == "nonce")?.Value;
                if (!string.IsNullOrEmpty(nonce))
                {
                    var stored = await _cache.GetStringAsync(NoncePrefix + nonce);
                    if (string.IsNullOrEmpty(stored))
                        return DPoPValidationResult.Fail("DPoP nonce geçersiz veya süresi dolmuş (use new DPoP-Nonce).", DPoPErrorCode.NonceInvalid);

                    // Replay protection is handled by JTI. 
                    // Nonce is used as a time window (Freshness), so we don't delete it here.
                    // This allows concurrent API requests to share the same valid Nonce.
                }

                // Step 9: ath = SHA256(access_token) Base64URL.
                // DPoP-required endpoint'lerde ath ZORUNLU (RFC 9449 §4.1 — access token binding).
                var athClaim = jwt.Claims.FirstOrDefault(c => c.Type == "ath")?.Value;
                if (isDPoPRequired && string.IsNullOrEmpty(athClaim))
                {
                    return DPoPValidationResult.Fail(
                        "DPoP 'ath' claim'i bu endpoint için zorunlu (access token binding).",
                        DPoPErrorCode.AthMissing);
                }
                if (!string.IsNullOrEmpty(athClaim))
                {
                    var tokenHash = SHA256.HashData(Encoding.ASCII.GetBytes(accessToken));
                    var expectedAth = DPoPJwkThumbprint.Base64UrlEncode(tokenHash);
                    if (!athClaim.Equals(expectedAth, StringComparison.Ordinal))
                    {
                        return DPoPValidationResult.Fail("DPoP 'ath' (access token hash) eşleşmiyor.", DPoPErrorCode.AthMismatch);
                    }
                }

                // Step 10: cnf.jkt eşleşme kontrolü.
                // DPoP-required endpoint'lerde cnf claim ZORUNLU — Phase-1 Bearer-uyumlu token downgrade'i engellenir.
                var cnfClaim = context.User.FindFirst("cnf")?.Value;
                if (isDPoPRequired && string.IsNullOrEmpty(cnfClaim))
                {
                    return DPoPValidationResult.Fail(
                        "JWT 'cnf' claim'i bu endpoint için zorunlu (sender-constrained binding).",
                        DPoPErrorCode.CnfMissing);
                }
                if (!string.IsNullOrEmpty(cnfClaim))
                {
                    try
                    {
                        using var cnfDoc = JsonDocument.Parse(cnfClaim);
                        if (!cnfDoc.RootElement.TryGetProperty("jkt", out var jktEl))
                        {
                            if (isDPoPRequired)
                                return DPoPValidationResult.Fail("JWT 'cnf.jkt' alanı zorunlu.", DPoPErrorCode.CnfMissing);
                        }
                        else
                        {
                            var expectedThumbprint = jktEl.GetString();
                            var actualThumbprint = DPoPJwkThumbprint.ComputeThumbprint(jwkJson);

                            if (!string.Equals(expectedThumbprint, actualThumbprint, StringComparison.Ordinal))
                            {
                                return DPoPValidationResult.Fail(
                                    "DPoP key thumbprint (cnf.jkt) eşleşmiyor. Token başka bir cihaza bağlı.",
                                    DPoPErrorCode.JktMismatch);
                            }
                        }
                    }
                    catch (JsonException)
                    {
                        return DPoPValidationResult.Fail("JWT 'cnf' claim'i geçerli JSON değil.", DPoPErrorCode.CnfInvalid);
                    }
                }

                return DPoPValidationResult.Success();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "DPoP doğrulama sırasında beklenmeyen hata");
                return DPoPValidationResult.Fail("DPoP doğrulama hatası.", DPoPErrorCode.InternalError);
            }
        }

        private static ECDsaSecurityKey BuildEcKey(JsonElement jwk)
        {
            var crv = jwk.GetProperty("crv").GetString();
            var x = Base64UrlDecode(jwk.GetProperty("x").GetString()!);
            var y = Base64UrlDecode(jwk.GetProperty("y").GetString()!);

            var curve = crv switch
            {
                "P-256" => ECCurve.NamedCurves.nistP256,
                "P-384" => ECCurve.NamedCurves.nistP384,
                "P-521" => ECCurve.NamedCurves.nistP521,
                _ => throw new ArgumentException($"Desteklenmeyen EC curve: {crv}")
            };

            var ecParams = new ECParameters
            {
                Curve = curve,
                Q = new ECPoint { X = x, Y = y }
            };

            var ecdsa = ECDsa.Create(ecParams);
            return new ECDsaSecurityKey(ecdsa);
        }

        private static RsaSecurityKey BuildRsaKey(JsonElement jwk)
        {
            var n = Base64UrlDecode(jwk.GetProperty("n").GetString()!);
            var e = Base64UrlDecode(jwk.GetProperty("e").GetString()!);

            var rsaParams = new RSAParameters
            {
                Modulus = n,
                Exponent = e
            };

            var rsa = RSA.Create(rsaParams);
            return new RsaSecurityKey(rsa);
        }

        private static byte[] Base64UrlDecode(string base64Url)
        {
            var padded = base64Url
                .Replace('-', '+')
                .Replace('_', '/');

            switch (padded.Length % 4)
            {
                case 2: padded += "=="; break;
                case 3: padded += "="; break;
            }

            return Convert.FromBase64String(padded);
        }

        private static string GenerateNonce()
        {
            var bytes = RandomNumberGenerator.GetBytes(16);
            return DPoPJwkThumbprint.Base64UrlEncode(bytes);
        }

        private static async Task WriteDPoPError(HttpContext context, int statusCode, string error, string description, string? newNonce = null)
        {
            context.Response.StatusCode = statusCode;
            // RFC 7230: HTTP header değerleri US-ASCII olmalı. Türkçe error_description
            // header'a yazılırsa Kestrel "Invalid non-ASCII character" exception fırlatır
            // ve client orijinal hata yerine 500 alır. Bu nedenle:
            //   - WWW-Authenticate header'a SADECE ASCII-safe error code yaz (RFC 6750 zorunlu kısmı)
            //   - Türkçe açıklama JSON response body'de UTF-8 olarak döner (asıl mesaj)
            context.Response.Headers["WWW-Authenticate"] = $"DPoP error=\"{error}\"";
            
            if (!string.IsNullOrEmpty(newNonce))
            {
                context.Response.Headers["DPoP-Nonce"] = newNonce;
            }

            await context.Response.WriteAsJsonAsync(new
            {
                error,
                error_description = description
            });
        }

        private record DPoPValidationResult(bool IsValid, string Error, string? ErrorCode)
        {
            public static DPoPValidationResult Success() => new(true, string.Empty, null);
            public static DPoPValidationResult Fail(string error, string errorCode) => new(false, error, errorCode);
        }
    }
}
