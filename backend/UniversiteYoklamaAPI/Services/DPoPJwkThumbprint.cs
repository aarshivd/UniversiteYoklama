using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace UniversiteYoklamaAPI.Services
{
    public static class DPoPJwkThumbprint
    {
        public static string ComputeThumbprint(JsonElement jwk)
        {
            if (!jwk.TryGetProperty("kty", out var ktyElement))
                throw new ArgumentException("JWK 'kty' alanı eksik.");

            var kty = ktyElement.GetString()
                ?? throw new ArgumentException("JWK 'kty' alanı null.");

            string canonicalJson = kty switch
            {
                "EC" => BuildEcCanonicalJson(jwk),
                "RSA" => BuildRsaCanonicalJson(jwk),
                _ => throw new ArgumentException($"Desteklenmeyen JWK key tipi: {kty}")
            };

            var hashBytes = SHA256.HashData(Encoding.UTF8.GetBytes(canonicalJson));
            return Base64UrlEncode(hashBytes);
        }

        private static string BuildEcCanonicalJson(JsonElement jwk)
        {
            var crv = GetRequiredProperty(jwk, "crv");
            var x = GetRequiredProperty(jwk, "x");
            var y = GetRequiredProperty(jwk, "y");

            return $"{{\"crv\":\"{crv}\",\"kty\":\"EC\",\"x\":\"{x}\",\"y\":\"{y}\"}}";
        }

        private static string BuildRsaCanonicalJson(JsonElement jwk)
        {
            var e = GetRequiredProperty(jwk, "e");
            var n = GetRequiredProperty(jwk, "n");

            return $"{{\"e\":\"{e}\",\"kty\":\"RSA\",\"n\":\"{n}\"}}";
        }

        private static string GetRequiredProperty(JsonElement jwk, string name)
        {
            if (!jwk.TryGetProperty(name, out var element))
                throw new ArgumentException($"JWK '{name}' alanı eksik.");

            return element.GetString()
                ?? throw new ArgumentException($"JWK '{name}' alanı null.");
        }

        public static string Base64UrlEncode(byte[] data)
        {
            return Convert.ToBase64String(data)
                .TrimEnd('=')
                .Replace('+', '-')
                .Replace('/', '_');
        }
    }
}
