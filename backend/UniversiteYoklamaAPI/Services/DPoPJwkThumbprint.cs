using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// RFC 7638 JWK Thumbprint hesaplama.
    /// EC P-256 ve RSA public key'leri destekler.
    /// Canonical JSON (lexicographic key order) → SHA-256 → Base64URL.
    /// </summary>
    public static class DPoPJwkThumbprint
    {
        /// <summary>
        /// JWK JSON element'inden RFC 7638 thumbprint hesaplar.
        /// </summary>
        public static string ComputeThumbprint(JsonElement jwk)
        {
            if (!jwk.TryGetProperty("kty", out var ktyElement))
                throw new ArgumentException("JWK 'kty' alanı eksik.");

            var kty = ktyElement.GetString()
                ?? throw new ArgumentException("JWK 'kty' alanı null.");

            // RFC 7638: Required members are determined by key type, in lexicographic order
            string canonicalJson = kty switch
            {
                "EC" => BuildEcCanonicalJson(jwk),
                "RSA" => BuildRsaCanonicalJson(jwk),
                _ => throw new ArgumentException($"Desteklenmeyen JWK key tipi: {kty}")
            };

            // SHA-256 hash → Base64URL
            var hashBytes = SHA256.HashData(Encoding.UTF8.GetBytes(canonicalJson));
            return Base64UrlEncode(hashBytes);
        }

        /// <summary>
        /// EC key için canonical JSON: {"crv":"...","kty":"EC","x":"...","y":"..."}
        /// Lexicographic order: crv, kty, x, y
        /// </summary>
        private static string BuildEcCanonicalJson(JsonElement jwk)
        {
            var crv = GetRequiredProperty(jwk, "crv");
            var x = GetRequiredProperty(jwk, "x");
            var y = GetRequiredProperty(jwk, "y");

            return $"{{\"crv\":\"{crv}\",\"kty\":\"EC\",\"x\":\"{x}\",\"y\":\"{y}\"}}";
        }

        /// <summary>
        /// RSA key için canonical JSON: {"e":"...","kty":"RSA","n":"..."}
        /// Lexicographic order: e, kty, n
        /// </summary>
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

        /// <summary>
        /// RFC 4648 Section 5 — Base64URL encoding (padding yok).
        /// </summary>
        public static string Base64UrlEncode(byte[] data)
        {
            return Convert.ToBase64String(data)
                .TrimEnd('=')
                .Replace('+', '-')
                .Replace('/', '_');
        }
    }
}
