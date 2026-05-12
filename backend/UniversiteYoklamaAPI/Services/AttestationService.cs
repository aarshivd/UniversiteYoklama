using System.Formats.Asn1;
using System.Formats.Cbor;
using System.Reflection;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using Microsoft.Extensions.Caching.Memory;

namespace UniversiteYoklamaAPI.Services
{
    public class AttestationService : IAttestationService
    {
        private const string AndroidKeyDescriptionOid = "1.3.6.1.4.1.11129.2.1.17";

        private const string AppleAppAttestNonceOid = "1.2.840.113635.100.8.2";

        private static readonly byte[] AppleAaguidProduction = Encoding.ASCII.GetBytes("appattest\0\0\0\0\0\0\0");
        private static readonly byte[] AppleAaguidDevelopment = Encoding.ASCII.GetBytes("appattestdevelop");

        private enum KeymasterSecurityLevel
        {
            Software = 0,
            TrustedEnvironment = 1,
            StrongBox = 2,
        }

        private static readonly TimeSpan ChallengeTtl = TimeSpan.FromMinutes(5);

        private readonly IMemoryCache _cache;
        private readonly ILogger<AttestationService> _logger;
        private readonly IReadOnlyList<X509Certificate2> _googleRootCerts;
        private readonly X509Certificate2? _appleRootCert;
        private readonly string _appleTeamId;
        private readonly string _appleBundleId;
        private readonly bool _appleProductionEnv;

        public AttestationService(IMemoryCache cache, IConfiguration config, ILogger<AttestationService> logger)
        {
            _cache = cache;
            _logger = logger;
            _googleRootCerts = LoadCertBundle("google_hw_attestation_root.pem", logger);
            _appleRootCert = LoadCertOrNull("apple_appattest_root.pem", logger);
            _appleTeamId = config["AppAttest:TeamId"] ?? "";
            _appleBundleId = config["AppAttest:BundleId"] ?? "";
            _appleProductionEnv = (config["AppAttest:Environment"] ?? "production")
                .Equals("production", StringComparison.OrdinalIgnoreCase);
        }

        public string IssueChallenge(int userId)
        {
            var bytes = RandomNumberGenerator.GetBytes(32);
            var b64 = Base64UrlEncode(bytes);
            _cache.Set(CacheKey(userId), b64, ChallengeTtl);
            return b64;
        }

        public bool TryConsumeChallenge(int userId, string challenge)
        {
            var key = CacheKey(userId);
            if (!_cache.TryGetValue<string>(key, out var stored) || stored != challenge)
                return false;
            _cache.Remove(key);
            return true;
        }

        public async Task<AttestationValidationResult> ValidateAndroidAsync(
            string pemChain, byte[] expectedChallenge)
        {
            await Task.Yield();

            try
            {
                var chain = ParsePemChain(pemChain);
                if (chain.Count == 0)
                    return AttestationValidationResult.Fail("PEM chain boş");

                var leaf = chain[0];

                if (_googleRootCerts.Count > 0)
                {
                    using var x509Chain = new X509Chain
                    {
                        ChainPolicy =
                        {
                            RevocationMode = X509RevocationMode.NoCheck,
                            TrustMode = X509ChainTrustMode.CustomRootTrust,
                        },
                    };
                    foreach (var root in _googleRootCerts)
                        x509Chain.ChainPolicy.CustomTrustStore.Add(root);
                    foreach (var c in chain.Skip(1))
                        x509Chain.ChainPolicy.ExtraStore.Add(c);

                    if (!x509Chain.Build(leaf))
                    {
                        var statuses = string.Join(", ",
                            x509Chain.ChainStatus.Select(s => s.StatusInformation.Trim()));
                        return AttestationValidationResult.Fail(
                            $"Cert chain Google HW Root'a güvenli zincire bağlanmıyor: {statuses}");
                    }
                }
                else
                {
                    _logger.LogWarning(
                        "Google HW Root CA cert yüklü değil — chain doğrulaması SKIP edildi (PROD'DA KAPATMAYIN!)");
                }

                var keyDescExt = leaf.Extensions.FirstOrDefault(
                    e => e.Oid?.Value == AndroidKeyDescriptionOid);
                if (keyDescExt == null)
                    return AttestationValidationResult.Fail(
                        $"Leaf cert'te Key Description extension yok (OID {AndroidKeyDescriptionOid})");

                var (challenge, securityLevel) = ParseKeyDescription(keyDescExt.RawData);
                if (challenge == null)
                    return AttestationValidationResult.Fail("Key Description'da attestationChallenge bulunamadı");

                if (!challenge.AsSpan().SequenceEqual(expectedChallenge))
                    return AttestationValidationResult.Fail(
                        "Attestation challenge eşleşmiyor (replay riski) — bind reddedildi");

                var levelString = securityLevel switch
                {
                    KeymasterSecurityLevel.StrongBox => "strongbox",
                    KeymasterSecurityLevel.TrustedEnvironment => "tee",
                    KeymasterSecurityLevel.Software => "software",
                    _ => "unknown",
                };

                if (securityLevel == KeymasterSecurityLevel.Software)
                    return AttestationValidationResult.Fail(
                        "STRICT mode: SW-only key reddedilir (TEE/StrongBox zorunlu)");

                _logger.LogInformation(
                    "Android Key Attestation OK — securityLevel: {Level}", levelString);

                return AttestationValidationResult.Success(levelString);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Android attestation doğrulama hatası");
                return AttestationValidationResult.Fail("Attestation parse hatası");
            }
        }

        public async Task<AttestationValidationResult> ValidateIosAsync(
            string attestationCBORB64, string keyId, byte[] expectedChallenge)
        {
            await Task.Yield();

            try
            {
                if (string.IsNullOrEmpty(_appleTeamId) || string.IsNullOrEmpty(_appleBundleId))
                {
                    _logger.LogWarning(
                        "AppAttest:TeamId veya BundleId yapılandırılmamış — iOS attestation reddedilir.");
                    return AttestationValidationResult.Fail(
                        "Backend AppAttest yapılandırması eksik (TeamId/BundleId)");
                }

                var cborBytes = Convert.FromBase64String(attestationCBORB64);

                var cbor = new CborReader(cborBytes, CborConformanceMode.Strict);
                cbor.ReadStartMap();

                string? fmt = null;
                byte[]? authData = null;
                List<byte[]>? x5c = null;

                while (cbor.PeekState() != CborReaderState.EndMap)
                {
                    var key = cbor.ReadTextString();
                    switch (key)
                    {
                        case "fmt":
                            fmt = cbor.ReadTextString();
                            break;
                        case "authData":
                            authData = cbor.ReadByteString();
                            break;
                        case "attStmt":
                            x5c = ReadAttStmtX5c(cbor);
                            break;
                        default:
                            cbor.SkipValue();
                            break;
                    }
                }
                cbor.ReadEndMap();

                if (fmt != "apple-appattest")
                    return AttestationValidationResult.Fail($"fmt = '{fmt}', beklenen 'apple-appattest'");
                if (authData == null || authData.Length < 37)
                    return AttestationValidationResult.Fail("authData eksik veya çok kısa");
                if (x5c == null || x5c.Count < 2)
                    return AttestationValidationResult.Fail("attStmt.x5c chain eksik (en az leaf + intermediate)");

                var leafCert = new X509Certificate2(x5c[0]);
                if (_appleRootCert != null)
                {
                    using var chain = new X509Chain
                    {
                        ChainPolicy =
                        {
                            RevocationMode = X509RevocationMode.NoCheck,
                            TrustMode = X509ChainTrustMode.CustomRootTrust,
                        },
                    };
                    chain.ChainPolicy.CustomTrustStore.Add(_appleRootCert);
                    for (int i = 1; i < x5c.Count; i++)
                        chain.ChainPolicy.ExtraStore.Add(new X509Certificate2(x5c[i]));

                    if (!chain.Build(leafCert))
                    {
                        var statuses = string.Join(", ",
                            chain.ChainStatus.Select(s => s.StatusInformation.Trim()));
                        return AttestationValidationResult.Fail(
                            $"Apple App Attest chain doğrulanamadı: {statuses}");
                    }
                }
                else
                {
                    _logger.LogWarning(
                        "Apple Root CA cert yüklü değil — chain doğrulaması SKIP (PROD'DA KAPATMAYIN!)");
                }

                var nonceExt = leafCert.Extensions.FirstOrDefault(e => e.Oid?.Value == AppleAppAttestNonceOid);
                if (nonceExt == null)
                    return AttestationValidationResult.Fail(
                        $"Leaf cert'te App Attest nonce extension yok (OID {AppleAppAttestNonceOid})");

                var certNonce = ExtractAppleNonceFromExtension(nonceExt.RawData);
                if (certNonce == null)
                    return AttestationValidationResult.Fail("Cert nonce extension parse hatası");

                var clientDataHash = SHA256.HashData(expectedChallenge);
                var nonceInput = new byte[authData.Length + clientDataHash.Length];
                Buffer.BlockCopy(authData, 0, nonceInput, 0, authData.Length);
                Buffer.BlockCopy(clientDataHash, 0, nonceInput, authData.Length, clientDataHash.Length);
                var expectedNonce = SHA256.HashData(nonceInput);

                if (!certNonce.AsSpan().SequenceEqual(expectedNonce))
                    return AttestationValidationResult.Fail("App Attest nonce eşleşmiyor (replay riski)");

                var rpIdHash = authData.AsSpan(0, 32);
                var expectedRpIdHash = SHA256.HashData(Encoding.UTF8.GetBytes($"{_appleTeamId}.{_appleBundleId}"));
                if (!rpIdHash.SequenceEqual(expectedRpIdHash))
                    return AttestationValidationResult.Fail(
                        "rpIdHash eşleşmiyor — yanlış team/bundle id (uygulama gerçekliği sorunu)");

                var aaguid = authData.AsSpan(37, 16).ToArray();
                var expectedAaguid = _appleProductionEnv ? AppleAaguidProduction : AppleAaguidDevelopment;
                if (!aaguid.AsSpan().SequenceEqual(expectedAaguid))
                {
                    var detected = _appleProductionEnv ? "production" : "development";
                    return AttestationValidationResult.Fail(
                        $"AAGUID environment uyuşmuyor — beklenen: {detected}");
                }

                _logger.LogInformation(
                    "iOS App Attest OK — keyId: {KeyId}, env: {Env}",
                    keyId, _appleProductionEnv ? "production" : "development");

                return AttestationValidationResult.Success("secure_enclave");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "iOS App Attest doğrulama hatası");
                return AttestationValidationResult.Fail("App Attest parse hatası");
            }
        }

        private static List<byte[]> ReadAttStmtX5c(CborReader cbor)
        {
            var result = new List<byte[]>();
            cbor.ReadStartMap();
            while (cbor.PeekState() != CborReaderState.EndMap)
            {
                var key = cbor.ReadTextString();
                if (key == "x5c")
                {
                    cbor.ReadStartArray();
                    while (cbor.PeekState() != CborReaderState.EndArray)
                        result.Add(cbor.ReadByteString());
                    cbor.ReadEndArray();
                }
                else
                {
                    cbor.SkipValue();
                }
            }
            cbor.ReadEndMap();
            return result;
        }

        private static byte[]? ExtractAppleNonceFromExtension(byte[] extensionDer)
        {
            try
            {
                var reader = new AsnReader(extensionDer, AsnEncodingRules.DER);
                var seq = reader.ReadSequence();
                var inner = seq.ReadSequence(new Asn1Tag(TagClass.ContextSpecific, 1, true));
                return inner.ReadOctetString();
            }
            catch
            {
                return null;
            }
        }


        private static string CacheKey(int userId) => $"attest:challenge:{userId}";

        private static string Base64UrlEncode(byte[] bytes) =>
            Convert.ToBase64String(bytes)
                .Replace('+', '-').Replace('/', '_').TrimEnd('=');

        private static X509Certificate2? LoadCertOrNull(string fileName, ILogger logger)
        {
            try
            {
                var resourcePath = Path.Combine(AppContext.BaseDirectory, "Resources", fileName);
                if (!File.Exists(resourcePath))
                {
                    var srcPath = Path.Combine(Directory.GetCurrentDirectory(), "Resources", fileName);
                    if (File.Exists(srcPath))
                        resourcePath = srcPath;
                    else
                    {
                        logger.LogWarning(
                            "Cert {File} bulunamadı (path'ler: {P1}, {P2}). Chain doğrulaması SKIP.",
                            fileName, resourcePath, srcPath);
                        return null;
                    }
                }
                var pem = File.ReadAllText(resourcePath);
                return X509Certificate2.CreateFromPem(pem);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Cert {File} yükleme hatası — chain doğrulaması SKIP", fileName);
                return null;
            }
        }

        private static IReadOnlyList<X509Certificate2> LoadCertBundle(string fileName, ILogger logger)
        {
            try
            {
                var resourcePath = Path.Combine(AppContext.BaseDirectory, "Resources", fileName);
                if (!File.Exists(resourcePath))
                {
                    var srcPath = Path.Combine(Directory.GetCurrentDirectory(), "Resources", fileName);
                    if (File.Exists(srcPath))
                        resourcePath = srcPath;
                    else
                    {
                        logger.LogWarning(
                            "Cert bundle {File} bulunamadı — chain doğrulaması SKIP.", fileName);
                        return [];
                    }
                }
                var pem = File.ReadAllText(resourcePath);
                var certs = new List<X509Certificate2>();
                var remaining = pem.AsSpan();
                while (true)
                {
                    var start = remaining.IndexOf("-----BEGIN CERTIFICATE-----", StringComparison.Ordinal);
                    if (start < 0) break;
                    var end = remaining[start..].IndexOf("-----END CERTIFICATE-----", StringComparison.Ordinal);
                    if (end < 0) break;
                    var block = remaining[start..(start + end + "-----END CERTIFICATE-----".Length)].ToString();
                    certs.Add(X509Certificate2.CreateFromPem(block));
                    remaining = remaining[(start + end + "-----END CERTIFICATE-----".Length)..];
                }
                logger.LogInformation("Cert bundle {File}: {Count} sertifika yüklendi.", fileName, certs.Count);
                return certs;
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Cert bundle {File} yükleme hatası — chain doğrulaması SKIP", fileName);
                return [];
            }
        }

        private static List<X509Certificate2> ParsePemChain(string pemChain)
        {
            var certs = new List<X509Certificate2>();
            const string begin = "-----BEGIN CERTIFICATE-----";
            const string end = "-----END CERTIFICATE-----";
            int idx = 0;
            while ((idx = pemChain.IndexOf(begin, idx, StringComparison.Ordinal)) >= 0)
            {
                int endIdx = pemChain.IndexOf(end, idx, StringComparison.Ordinal);
                if (endIdx < 0) break;
                var pem = pemChain.Substring(idx, endIdx - idx + end.Length);
                certs.Add(X509Certificate2.CreateFromPem(pem));
                idx = endIdx + end.Length;
            }
            return certs;
        }

        private static (byte[]? challenge, KeymasterSecurityLevel securityLevel) ParseKeyDescription(byte[] extensionDer)
        {
            try
            {
                var reader = new AsnReader(extensionDer, AsnEncodingRules.DER);
                var inner = reader.ReadOctetString();
                var seq = new AsnReader(inner, AsnEncodingRules.DER).ReadSequence();

                seq.ReadInteger();
                seq.ReadEnumeratedValue<KeymasterSecurityLevel>();
                seq.ReadInteger();
                var securityLevel = seq.ReadEnumeratedValue<KeymasterSecurityLevel>();
                byte[] challenge = seq.ReadOctetString();

                return (challenge, securityLevel);
            }
            catch
            {
                return (null, (KeymasterSecurityLevel)(-1));
            }
        }
    }
}
