using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace UniversiteYoklamaAPI.Services
{
    public static class DPoPThumbprintParser
    {
        public static string? ExtractThumbprintFromProof(string dpopProofHeader)
        {
            if (string.IsNullOrWhiteSpace(dpopProofHeader)) return null;

            try
            {
                var handler = new JwtSecurityTokenHandler();
                if (!handler.CanReadToken(dpopProofHeader)) return null;

                var jwt = handler.ReadJwtToken(dpopProofHeader);

                if (!jwt.Header.TryGetValue("typ", out var typObj) ||
                    typObj?.ToString()?.Equals("dpop+jwt", StringComparison.OrdinalIgnoreCase) != true)
                {
                    return null;
                }

                if (!jwt.Header.TryGetValue("jwk", out var jwkObj) || jwkObj == null) return null;

                var jwkJson = jwkObj is JsonElement je
                    ? je
                    : JsonDocument.Parse(JsonSerializer.Serialize(jwkObj)).RootElement;

                return ComputeJwkThumbprint(jwkJson);
            }
            catch
            {
                return null;
            }
        }

        public static string? ComputeJwkThumbprint(JsonElement jwk)
        {
            try
            {
                if (!jwk.TryGetProperty("kty", out var ktyEl)) return null;
                var kty = ktyEl.GetString();

                string canonical;
                if (kty == "EC")
                {
                    if (!jwk.TryGetProperty("crv", out var crv)) return null;
                    if (!jwk.TryGetProperty("x", out var x)) return null;
                    if (!jwk.TryGetProperty("y", out var y)) return null;

                    canonical = $"{{\"crv\":\"{crv.GetString()}\",\"kty\":\"EC\",\"x\":\"{x.GetString()}\",\"y\":\"{y.GetString()}\"}}";
                }
                else if (kty == "RSA")
                {
                    if (!jwk.TryGetProperty("e", out var e)) return null;
                    if (!jwk.TryGetProperty("n", out var n)) return null;

                    canonical = $"{{\"e\":\"{e.GetString()}\",\"kty\":\"RSA\",\"n\":\"{n.GetString()}\"}}";
                }
                else
                {
                    return null;
                }

                var hash = SHA256.HashData(Encoding.UTF8.GetBytes(canonical));
                return Base64UrlEncode(hash);
            }
            catch
            {
                return null;
            }
        }

        private static string Base64UrlEncode(byte[] bytes)
        {
            return Convert.ToBase64String(bytes)
                .Replace('+', '-')
                .Replace('/', '_')
                .TrimEnd('=');
        }
    }
}
