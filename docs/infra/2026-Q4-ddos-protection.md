# DDoS Protection — Q4 2026

> **Madde:** I-BL-5  
> **Sprint:** Q4 Sprint 1  
> **Bağımlılık:** I-BL-4 WAF kurulumu tamamlanmış olmalı

---

## Mevcut Durum

Şu anda yalnızca uygulama katmanında (`[RateLimit]` attribute, IP bazlı) koruma var. Ağ seviyesinde DDoS koruması yok.

---

## Çözüm: Cloudflare Magic Transit (L3/L4) + HTTP DDoS (L7)

### L3/L4 — Network DDoS

Cloudflare Magic Transit veya Spectrum:
- BGP anycast ile tüm UDP/TCP trafiği Cloudflare üzerinden geçer
- SYN flood, UDP amplification, ICMP flood → otomatik mitigation
- Eşik: 10 Gbps / 1M pps

### L7 — HTTP DDoS

Cloudflare HTTP DDoS Managed Ruleset (WAF ile birlikte — I-BL-4):
- Slowloris, HTTP flood, CC attack → Challenge/Block
- Adaptive bitrate limiting: anormal istek kalıpları

---

## Uygulama Katmanı Ek Korumalar (.NET)

`Program.cs`'e eklenecek:

```csharp
builder.Services.AddRateLimiter(options =>
{
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 100,
                Window = TimeSpan.FromMinutes(1),
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 0
            }));

    options.OnRejected = async (context, _) =>
    {
        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await context.HttpContext.Response.WriteAsync("Too many requests.");
    };
});
```

Endpointlere spesifik politika:
```csharp
[RateLimiter(policyName: "auth")]  // 5/min per IP
[RateLimiter(policyName: "attendance")]  // 30/min per IP
```

---

## Monitoring & Alerting

| Metrik | Threshold | Aksiyon |
|--------|-----------|---------|
| 429 rate (1h) | > %5 | Alert → WAF sensitivity artır |
| Cloudflare blocked req/min | > 1000 | Under Attack Mode aktifleştir |
| Origin 5xx rate | > %1 | Circuit breaker |

---

## Aktivasyon Adımları

1. [ ] I-BL-4 WAF deploy tamamlandı
2. [ ] Cloudflare HTTP DDoS sensitivity: Medium → 3 gün izle
3. [ ] .NET RateLimiter middleware ekle (Q4 sprint 1)
4. [ ] Load test (k6) ile threshold doğrula
5. [ ] Under Attack Mode trigger protokolü dokümante et
