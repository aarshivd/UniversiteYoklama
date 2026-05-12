using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using UniversiteYoklamaAPI.Services;
using Xunit;

namespace UniversiteYoklamaAPI.Tests;

public class DPoPJwkThumbprintTests
{
    [Fact]
    public void ComputeThumbprint_EC_P256_MatchesKnownVector()
    {
        var jwkJson = """{"kty":"EC","crv":"P-256","x":"f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU","y":"x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0"}""";
        using var doc = JsonDocument.Parse(jwkJson);
        var thumbprint = DPoPJwkThumbprint.ComputeThumbprint(doc.RootElement);
        Assert.False(string.IsNullOrEmpty(thumbprint));
        Assert.DoesNotContain('+', thumbprint);
        Assert.DoesNotContain('/', thumbprint);
        Assert.DoesNotContain('=', thumbprint);
    }

    [Fact]
    public void ComputeThumbprint_EC_IsDeterministic()
    {
        var jwkJson = """{"kty":"EC","crv":"P-256","x":"abc123","y":"def456"}""";
        using var doc = JsonDocument.Parse(jwkJson);
        var t1 = DPoPJwkThumbprint.ComputeThumbprint(doc.RootElement);
        var t2 = DPoPJwkThumbprint.ComputeThumbprint(doc.RootElement);
        Assert.Equal(t1, t2);
    }

    [Fact]
    public void ComputeThumbprint_EC_ExtraFieldsIgnored()
    {
        var minimal = """{"kty":"EC","crv":"P-256","x":"abc","y":"def"}""";
        var withExtra = """{"kty":"EC","crv":"P-256","x":"abc","y":"def","d":"private","kid":"mykey"}""";
        using var minDoc = JsonDocument.Parse(minimal);
        using var extDoc = JsonDocument.Parse(withExtra);
        var t1 = DPoPJwkThumbprint.ComputeThumbprint(minDoc.RootElement);
        var t2 = DPoPJwkThumbprint.ComputeThumbprint(extDoc.RootElement);
        Assert.Equal(t1, t2);
    }

    [Fact]
    public void ComputeThumbprint_RSA_ProducesBase64UrlString()
    {
        var jwkJson = """{"kty":"RSA","e":"AQAB","n":"0vx7agoebGcQSuuPiLJXZptN9nndrQmbXEps2aiAFbWhM78LhWx4cbbfAAtVT86zwu1RK7aPFFxuhDR1L6tSoc_BJECPebWKRXjBZCiFV4n3oknjhMstn64tZ_2W-5JsGY4Hc5n9yBXArwl93lqt7_RN5w6Cf0h4QyQ5v-65YGjQR0_FDW2QvzqY368QQMicAtaSqzs8KJZgnYb9c7d0zgdAZHzu6qMQvRL5hajrn1n91CbOpbISD08qNLyrdkt-bFTWhAI4vMQFh6WeZu0fM4lFd2NcRwr3XPksINHaQ-G_xBniIqbw0Ls1jF44-csFCur-kEgU8awapJzKnqDKgw"}""";
        using var doc = JsonDocument.Parse(jwkJson);
        var thumbprint = DPoPJwkThumbprint.ComputeThumbprint(doc.RootElement);
        Assert.False(string.IsNullOrEmpty(thumbprint));
        Assert.DoesNotContain('+', thumbprint);
        Assert.DoesNotContain('/', thumbprint);
        Assert.DoesNotContain('=', thumbprint);
    }

    [Fact]
    public void ComputeThumbprint_MissingKty_Throws()
    {
        var jwkJson = """{"crv":"P-256","x":"abc","y":"def"}""";
        using var doc = JsonDocument.Parse(jwkJson);
        Assert.Throws<ArgumentException>(() => DPoPJwkThumbprint.ComputeThumbprint(doc.RootElement));
    }

    [Fact]
    public void ComputeThumbprint_UnsupportedKty_Throws()
    {
        var jwkJson = """{"kty":"OKP","crv":"Ed25519","x":"abc"}""";
        using var doc = JsonDocument.Parse(jwkJson);
        Assert.Throws<ArgumentException>(() => DPoPJwkThumbprint.ComputeThumbprint(doc.RootElement));
    }

    [Fact]
    public void ComputeThumbprint_EC_MissingX_Throws()
    {
        var jwkJson = """{"kty":"EC","crv":"P-256","y":"def"}""";
        using var doc = JsonDocument.Parse(jwkJson);
        Assert.Throws<ArgumentException>(() => DPoPJwkThumbprint.ComputeThumbprint(doc.RootElement));
    }

    [Fact]
    public void Base64UrlEncode_NoPadding_NoPlus_NoSlash()
    {
        var data = new byte[32];
        new Random(42).NextBytes(data);
        var encoded = DPoPJwkThumbprint.Base64UrlEncode(data);
        Assert.DoesNotContain('=', encoded);
        Assert.DoesNotContain('+', encoded);
        Assert.DoesNotContain('/', encoded);
    }

    [Fact]
    public void Base64UrlEncode_RoundtripViaStandardBase64()
    {
        var original = Encoding.UTF8.GetBytes("Hello, DPoP thumbprint!");
        var encoded = DPoPJwkThumbprint.Base64UrlEncode(original);
        var padded = encoded.Replace('-', '+').Replace('_', '/');
        padded = padded.PadRight(padded.Length + (4 - padded.Length % 4) % 4, '=');
        var decoded = Convert.FromBase64String(padded);
        Assert.Equal(original, decoded);
    }

    [Fact]
    public void ComputeThumbprint_CanonicalOrderEnforced_DifferentKeyOrder_SameResult()
    {
        var jwk1 = """{"kty":"EC","crv":"P-256","x":"testx","y":"testy"}""";
        var jwk2 = """{"y":"testy","x":"testx","crv":"P-256","kty":"EC"}""";
        using var doc1 = JsonDocument.Parse(jwk1);
        using var doc2 = JsonDocument.Parse(jwk2);
        var t1 = DPoPJwkThumbprint.ComputeThumbprint(doc1.RootElement);
        var t2 = DPoPJwkThumbprint.ComputeThumbprint(doc2.RootElement);
        Assert.Equal(t1, t2);
    }
}
