using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.IdentityModel.Tokens;
using UniversiteYoklamaAPI.Services;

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

        // DPoP proof freshness window: ±60 saniye
        private static readonly TimeSpan FreshnessWindow = TimeSpan.FromSeconds(60);
        // jti replay store'da saklama süresi
        private static readonly TimeSpan JtiLifetime = TimeSpan.FromMinutes(5);

        public DPoPValidationMiddleware(
            RequestDelegate next,
            ILogger<DPoPValidationMiddleware> logger,
            IDPoPReplayStore replayStore)
        {
            _next = next;
            _logger = logger;
            _replayStore = replayStore;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            // Sadece authenticated DPoP istekleri doğrula
            if (context.User.Identity?.IsAuthenticated != true)
            {
                await _next(context);
                return;
            }

            var authHeader = context.Request.Headers.Authorization.ToString();

            // Step 1: Bearer ise → skip (geriye uyumluluk)
            if (string.IsNullOrEmpty(authHeader) || authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            {
                await _next(context);
                return;
            }

            // Step 2: DPoP scheme ise → DPoP header zorunlu
            if (!authHeader.StartsWith("DPoP ", StringComparison.OrdinalIgnoreCase))
            {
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

            var validationResult = await ValidateDPoPProof(context, dpopProofHeader, accessToken);
            if (!validationResult.IsValid)
            {
                _logger.LogWarning("DPoP doğrulama başarısız: {Error}", validationResult.Error);
                await WriteDPoPError(context, 401, "invalid_dpop_proof", validationResult.Error);
                return;
            }

            // DPoP-Nonce header ekle (server-managed nonce, opsiyonel)
            context.Response.Headers["DPoP-Nonce"] = GenerateNonce();

            await _next(context);
        }

        private async Task<DPoPValidationResult> ValidateDPoPProof(
            HttpContext context, string dpopProof, string accessToken)
        {
            try
            {
                // JWT'yi parse et (imza doğrulamadan önce header/payload oku)
                var handler = new JwtSecurityTokenHandler();
                if (!handler.CanReadToken(dpopProof))
                    return DPoPValidationResult.Fail("DPoP proof geçerli bir JWT değil.");

                var jwt = handler.ReadJwtToken(dpopProof);

                // Step 3: typ = "dpop+jwt"
                if (!jwt.Header.TryGetValue("typ", out var typObj) ||
                    typObj?.ToString()?.Equals("dpop+jwt", StringComparison.OrdinalIgnoreCase) != true)
                {
                    return DPoPValidationResult.Fail("DPoP proof 'typ' header'ı 'dpop+jwt' olmalı.");
                }

                // Step 4: JWK'dan public key çıkar ve imza doğrula
                if (!jwt.Header.TryGetValue("jwk", out var jwkObj) || jwkObj == null)
                    return DPoPValidationResult.Fail("DPoP proof 'jwk' header'ı eksik.");

                var jwkJson = jwkObj is JsonElement je
                    ? je
                    : JsonDocument.Parse(JsonSerializer.Serialize(jwkObj)).RootElement;

                if (!jwkJson.TryGetProperty("kty", out var ktyEl))
                    return DPoPValidationResult.Fail("JWK 'kty' alanı eksik.");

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
                    return DPoPValidationResult.Fail($"Desteklenmeyen JWK key tipi: {kty}");
                }

                // Algoritma kontrolü
                if (!jwt.Header.Alg.Equals(expectedAlg, StringComparison.OrdinalIgnoreCase))
                    return DPoPValidationResult.Fail($"Beklenmeyen algoritma: {jwt.Header.Alg}, beklenen: {expectedAlg}");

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
                    return DPoPValidationResult.Fail("DPoP proof imza doğrulaması başarısız.");
                }

                // Step 5: htm = request method
                var htm = jwt.Claims.FirstOrDefault(c => c.Type == "htm")?.Value;
                if (string.IsNullOrEmpty(htm) ||
                    !htm.Equals(context.Request.Method, StringComparison.OrdinalIgnoreCase))
                {
                    return DPoPValidationResult.Fail(
                        $"DPoP 'htm' eşleşmiyor. Beklenen: {context.Request.Method}, Gelen: {htm}");
                }

                // Step 6: htu = request URL (scheme://host/path, query yok)
                var htu = jwt.Claims.FirstOrDefault(c => c.Type == "htu")?.Value;
                var expectedHtu = $"{context.Request.Scheme}://{context.Request.Host}{context.Request.Path}";
                if (string.IsNullOrEmpty(htu) ||
                    !htu.Equals(expectedHtu, StringComparison.OrdinalIgnoreCase))
                {
                    return DPoPValidationResult.Fail(
                        $"DPoP 'htu' eşleşmiyor. Beklenen: {expectedHtu}, Gelen: {htu}");
                }

                // Step 7: iat freshness (±60 saniye)
                var iatClaim = jwt.Claims.FirstOrDefault(c => c.Type == "iat")?.Value;
                if (string.IsNullOrEmpty(iatClaim) || !long.TryParse(iatClaim, out var iatEpoch))
                    return DPoPValidationResult.Fail("DPoP 'iat' claim'i eksik veya geçersiz.");

                var iatTime = DateTimeOffset.FromUnixTimeSeconds(iatEpoch);
                var now = DateTimeOffset.UtcNow;
                if (Math.Abs((now - iatTime).TotalSeconds) > FreshnessWindow.TotalSeconds)
                {
                    return DPoPValidationResult.Fail(
                        $"DPoP proof süresi dolmuş. iat: {iatTime:u}, şimdi: {now:u}");
                }

                // Step 8: jti uniqueness (replay detection)
                var jti = jwt.Claims.FirstOrDefault(c => c.Type == "jti")?.Value;
                if (string.IsNullOrEmpty(jti))
                    return DPoPValidationResult.Fail("DPoP 'jti' claim'i eksik.");

                if (!await _replayStore.TryConsumeAsync(jti, JtiLifetime))
                    return DPoPValidationResult.Fail("DPoP proof tekrar kullanımı tespit edildi (replay).");

                // Step 9: ath = SHA256(access_token) Base64URL
                var athClaim = jwt.Claims.FirstOrDefault(c => c.Type == "ath")?.Value;
                if (!string.IsNullOrEmpty(athClaim))
                {
                    var tokenHash = SHA256.HashData(Encoding.ASCII.GetBytes(accessToken));
                    var expectedAth = DPoPJwkThumbprint.Base64UrlEncode(tokenHash);
                    if (!athClaim.Equals(expectedAth, StringComparison.Ordinal))
                    {
                        return DPoPValidationResult.Fail("DPoP 'ath' (access token hash) eşleşmiyor.");
                    }
                }

                // Step 10: cnf.jkt eşleşme kontrolü
                // JWT token'daki cnf.jkt claim'i ile DPoP proof'un JWK thumbprint'i eşleşmeli
                var cnfClaim = context.User.FindFirst("cnf")?.Value;
                if (!string.IsNullOrEmpty(cnfClaim))
                {
                    try
                    {
                        using var cnfDoc = JsonDocument.Parse(cnfClaim);
                        if (cnfDoc.RootElement.TryGetProperty("jkt", out var jktEl))
                        {
                            var expectedThumbprint = jktEl.GetString();
                            var actualThumbprint = DPoPJwkThumbprint.ComputeThumbprint(jwkJson);

                            if (!string.Equals(expectedThumbprint, actualThumbprint, StringComparison.Ordinal))
                            {
                                return DPoPValidationResult.Fail(
                                    "DPoP key thumbprint (cnf.jkt) eşleşmiyor. Token başka bir cihaza bağlı.");
                            }
                        }
                    }
                    catch (JsonException)
                    {
                        return DPoPValidationResult.Fail("JWT 'cnf' claim'i geçerli JSON değil.");
                    }
                }

                return DPoPValidationResult.Success();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "DPoP doğrulama sırasında beklenmeyen hata");
                return DPoPValidationResult.Fail("DPoP doğrulama hatası.");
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

        private static async Task WriteDPoPError(HttpContext context, int statusCode, string error, string description)
        {
            context.Response.StatusCode = statusCode;
            context.Response.Headers["WWW-Authenticate"] = $"DPoP error=\"{error}\", error_description=\"{description}\"";
            await context.Response.WriteAsJsonAsync(new
            {
                error,
                error_description = description
            });
        }

        private record DPoPValidationResult(bool IsValid, string Error)
        {
            public static DPoPValidationResult Success() => new(true, string.Empty);
            public static DPoPValidationResult Fail(string error) => new(false, error);
        }
    }
}
