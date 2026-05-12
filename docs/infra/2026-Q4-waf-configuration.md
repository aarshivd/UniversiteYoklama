# WAF Configuration — Q4 2026

> **Madde:** I-BL-4  
> **Sprint:** Q4 Sprint 1  
> **Seçenekler:** Cloudflare (öneri) veya Azure Front Door + WAF

---

## Öneri: Cloudflare WAF

Cloudflare Pro/Business — self-managed, hızlı kurulum, OWASP CRS built-in.

---

## Kural Seti

### 1. OWASP Core Rule Set (CRS)

Cloudflare Managed Rules — OWASP CRS v3.3 etkinleştir:

- SQLi, XSS, RFI, LFI, RCE kategorileri
- Başlangıç modu: **Log** (3 gün) → **Block**

### 2. API-Spesifik Kurallar

```
# DPoP endpoint rate limit — 10 req/min per IP
(http.request.uri.path matches "^/api/(auth|webauthn|attendance)") 
AND (rate(1m) > 10) → Challenge

# Admin panel — sadece known IP range (opsiyonel)
(http.request.uri.path starts_with "/admin") 
AND NOT (ip.src in {192.168.x.x/24 ...}) → JS Challenge

# Bot protection — QR scan endpoint
(http.request.uri.path eq "/api/attendance/verify-qr") 
AND (cf.bot_management.score lt 30) → Block
```

### 3. DDoS L7

Cloudflare HTTP DDoS Managed Ruleset — sensitivity: **Medium**.

Threshold:
- 1000 req/10s per IP → automatic mitigation
- Attack mode: Managed Challenge

---

## Azure Front Door Alternatifi

Eğer altyapı zaten Azure ise:

```bicep
resource wafPolicy 'Microsoft.Network/FrontDoorWebApplicationFirewallPolicies@2022-05-01' = {
  name: 'yoklamaWAF'
  properties: {
    policySettings: { mode: 'Prevention' }
    managedRules: {
      managedRuleSets: [{ ruleSetType: 'OWASP', ruleSetVersion: '3.2' }]
    }
    customRules: {
      rules: [
        {
          name: 'RateLimitAuth'
          priority: 1
          ruleType: 'RateLimitRule'
          rateLimitDurationInMinutes: 1
          rateLimitThreshold: 10
          matchConditions: [{ matchVariable: 'RequestUri', operator: 'Contains', matchValue: ['/api/auth'] }]
          action: 'Block'
        }
      ]
    }
  }
}
```

---

## Geçiş Planı

1. [ ] DNS → Cloudflare proxied (`yoklama.ozal.edu.tr`)
2. [ ] SSL/TLS mode: Full Strict
3. [ ] WAF kural seti Log modunda 3 gün izle
4. [ ] False positive analiz et — exception list oluştur
5. [ ] Block moduna geç
6. [ ] Cert pin hash güncelle (Cloudflare edge sertifikası)

---

## Monitoring

- Cloudflare Analytics → WAF Events dashboard
- Alert: block rate > %1 → Slack notification
