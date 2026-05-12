using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Xunit;

namespace UniversiteYoklamaAPI.Tests;

public class QrHmacTests
{
    private static readonly byte[] TestKey = Encoding.UTF8.GetBytes("test-hmac-key-with-at-least-32-b");

    private static string Sign(string payload, byte[] key)
    {
        using var hmac = new HMACSHA256(key);
        var sig = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
        return Convert.ToBase64String(sig);
    }

    private static bool Verify(string payload, string sig, byte[] key)
    {
        using var hmac = new HMACSHA256(key);
        var expected = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
        var actual = Convert.FromBase64String(sig);
        return CryptographicOperations.FixedTimeEquals(expected, actual);
    }

    private static string BuildQrJson(int sessionId, string sessionCode)
    {
        var data = JsonSerializer.Serialize(new { sessionId, sessionCode }, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        });
        var sig = Sign(data, TestKey);
        return JsonSerializer.Serialize(new { payload = data, sig }, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        });
    }

    [Fact]
    public void SignAndVerify_Roundtrip_Succeeds()
    {
        var payload = """{"sessionId":1,"sessionCode":"ABCD1234"}""";
        var sig = Sign(payload, TestKey);
        Assert.True(Verify(payload, sig, TestKey));
    }

    [Fact]
    public void Verify_TamperedPayload_Fails()
    {
        var original = """{"sessionId":1,"sessionCode":"ABCD1234"}""";
        var tampered = """{"sessionId":2,"sessionCode":"ABCD1234"}""";
        var sig = Sign(original, TestKey);
        Assert.False(Verify(tampered, sig, TestKey));
    }

    [Fact]
    public void Verify_TamperedSig_Fails()
    {
        var payload = """{"sessionId":1,"sessionCode":"ABCD1234"}""";
        var sig = Sign(payload, TestKey);
        var sigBytes = Convert.FromBase64String(sig);
        sigBytes[0] ^= 0xFF;
        var corruptSig = Convert.ToBase64String(sigBytes);
        Assert.False(Verify(payload, corruptSig, TestKey));
    }

    [Fact]
    public void Sign_IsDeterministic_SameKeyAndPayload()
    {
        var payload = """{"sessionId":42,"sessionCode":"TEST0000"}""";
        var sig1 = Sign(payload, TestKey);
        var sig2 = Sign(payload, TestKey);
        Assert.Equal(sig1, sig2);
    }

    [Fact]
    public void Sign_DifferentKey_DifferentSig()
    {
        var payload = """{"sessionId":1,"sessionCode":"ABCD1234"}""";
        var otherKey = Encoding.UTF8.GetBytes("different-key-with-at-least-32-bb");
        var sig1 = Sign(payload, TestKey);
        var sig2 = Sign(payload, otherKey);
        Assert.NotEqual(sig1, sig2);
    }

    [Fact]
    public void QrJson_Structure_ContainsPayloadAndSig()
    {
        var qrJson = BuildQrJson(sessionId: 7, sessionCode: "XY123456");
        using var doc = JsonDocument.Parse(qrJson);
        Assert.True(doc.RootElement.TryGetProperty("payload", out _));
        Assert.True(doc.RootElement.TryGetProperty("sig", out _));
    }

    [Fact]
    public void QrJson_Payload_ContainsSessionIdAndCode()
    {
        var qrJson = BuildQrJson(sessionId: 7, sessionCode: "XY123456");
        using var doc = JsonDocument.Parse(qrJson);
        var payloadStr = doc.RootElement.GetProperty("payload").GetString()!;
        using var payloadDoc = JsonDocument.Parse(payloadStr);
        Assert.Equal(7, payloadDoc.RootElement.GetProperty("sessionId").GetInt32());
        Assert.Equal("XY123456", payloadDoc.RootElement.GetProperty("sessionCode").GetString());
    }

    [Fact]
    public void QrJson_Sig_VerifiesAgainstPayload()
    {
        var qrJson = BuildQrJson(sessionId: 7, sessionCode: "XY123456");
        using var doc = JsonDocument.Parse(qrJson);
        var payload = doc.RootElement.GetProperty("payload").GetString()!;
        var sig = doc.RootElement.GetProperty("sig").GetString()!;
        Assert.True(Verify(payload, sig, TestKey));
    }

    [Fact]
    public void FixedTimeEquals_SameArrays_ReturnsTrue()
    {
        var a = new byte[] { 1, 2, 3, 4 };
        var b = new byte[] { 1, 2, 3, 4 };
        Assert.True(CryptographicOperations.FixedTimeEquals(a, b));
    }

    [Fact]
    public void FixedTimeEquals_DifferentArrays_ReturnsFalse()
    {
        var a = new byte[] { 1, 2, 3, 4 };
        var b = new byte[] { 1, 2, 3, 5 };
        Assert.False(CryptographicOperations.FixedTimeEquals(a, b));
    }
}
