# STRIDE Threat Model Refresh — Q3 2026

> **Tarih:** 2026-05-11  
> **Kapsam:** UniversiteYoklama — T+6 StrictMode sonrası güncellenmiş saldırı yüzeyi  
> **Önceki model:** Initial STRIDE (T-1, Şubat 2026)

---

## S — Spoofing (Kimlik Sahteciliği)

| ID | Tehdit | Bileşen | Mevcut Kontrol | Artık Risk |
|----|--------|---------|----------------|------------|
| S-1 | JWT replay — süresi dolmamış token başka IP/cihazdan kullanılır | AuthController | DPoP cnf.jkt + jti single-use (T+0/T+2) | Düşük |
| S-2 | DPoP downgrade — Bearer-only istek | DPoPValidationMiddleware | cnf.jkt mandatory, Bearer fallback kaldırıldı (T+0) | Düşük |
| S-3 | Synced passkey — iCloud/Google sync ile passkey çalınması | WebAuthnService | BE/BS flag check → Reject (T-1) | Düşük |
| S-4 | Device fingerprint spoofing — farklı cihazdan aynı hash | AttendanceService | HMAC-SHA256 QR + cihaz-hash karşılaştırma | Orta |
| S-5 | Passkey credential cloning | WebAuthnService | Sign counter artış kontrolü | Düşük |

**Aksiyon S-4:** S+RASP mock-location detection ile destekleniyor; pen test kapsamına alındı.

---

## T — Tampering (Veri Bozma)

| ID | Tehdit | Bileşen | Mevcut Kontrol | Artık Risk |
|----|--------|---------|----------------|------------|
| T-1 | QR payload değiştirilmesi — HMAC bypası | AttendanceService | HMAC-SHA256 constant-time verify | Düşük |
| T-2 | JWT body manipülasyonu | AuthController | HS256 imza doğrulaması | Düşük |
| T-3 | DPoP proof body tamper | DPoPValidationMiddleware | Proof imza + ath claim | Düşük |
| T-4 | DB'de yoklama kaydı manipülasyonu | SQL Server | Rowversion optimistic concurrency | Orta |
| T-5 | Mobile APK tamper — RASP bypass | RASP (freeRASP) | Integrity verdict + App Attest (iOS) | Orta |

**Aksiyon T-4:** AuditLog üzerinde UPDATE sonrası trigger opsiyonu Q4'te değerlendirilecek.  
**Aksiyon T-5:** S-BL-1 pen test scope: APK re-signing + RASP bypass denemeleri.

---

## R — Repudiation (İnkâr Edilebilirlik)

| ID | Tehdit | Bileşen | Mevcut Kontrol | Artık Risk |
|----|--------|---------|----------------|------------|
| R-1 | Öğrenci "yoklamayı ben girmedim" iddiası | AuditLog | IP + UA + DeviceHash + DPoP thumbprint loglama | Düşük |
| R-2 | Admin işlem inkarı | AuditLog | userId + action + entityId | Düşük |
| R-3 | Log silinmesi | AuditLogArchiveJob | 3 ay aktif → archive, 7 ay sonra purge | Orta |

**Aksiyon R-3:** WORM benzeri log koruma (Azure Blob immutable storage veya SQL audit) Q4 roadmap.

---

## I — Information Disclosure (Bilgi İfşası)

| ID | Tehdit | Bileşen | Mevcut Kontrol | Artık Risk |
|----|--------|---------|----------------|------------|
| I-1 | JWT'de PII — decode ile kullanıcı bilgisi | JWT payload | Minimal claim (userId, role, deviceHash) | Düşük |
| I-2 | Log'larda PII — IP/UA aggregation | AuditLog | PiiRedactionEnricher (T+0) | Düşük |
| I-3 | Device fingerprint hash'in tersine döndürülmesi | StudentDevice | SHA-256 one-way; suffix gösterimi | Düşük |
| I-4 | Error message'da stack trace | GlobalExceptionMiddleware | 500 → generic mesaj, detail sadece logda | Düşük |
| I-5 | GDPR: silinen kullanıcı log'larında IP/UA | AuditLog + AuditLogArchive | IsAnonymized + ExecuteUpdateAsync (I-BL-6) | Düşük |

---

## D — Denial of Service (Hizmet Reddi)

| ID | Tehdit | Bileşen | Mevcut Kontrol | Artık Risk |
|----|--------|---------|----------------|------------|
| D-1 | QR endpoint flood | AttendanceController | Rate limiting (IP bazlı) | Orta |
| D-2 | WebAuthn assertion flood | WebAuthnController | Per-user attempt limit | Orta |
| D-3 | DDoS — volumetric | Network perimeter | Henüz WAF/DDoS protection yok | Yüksek |
| D-4 | DB connection pool exhaustion | EF Core | Connection pool (max 100) | Orta |
| D-5 | ThreatEvents tablo şişmesi | ThreatEvent | ThreatEventArchiveJob (I-BL-5) | Düşük |

**Aksiyon D-3:** I-BL-4 WAF (Cloudflare/Azure Front Door) + I-BL-5 DDoS protection — Q4 sprint 1.

---

## E — Elevation of Privilege (Yetki Yükseltme)

| ID | Tehdit | Bileşen | Mevcut Kontrol | Artık Risk |
|----|--------|---------|----------------|------------|
| E-1 | Student → Admin role escalation | JWT + Policy | Role claim imzalı; server-side role check | Düşük |
| E-2 | DepartmentAdmin başka departman verisi | UsersController, DeviceManagement | DepartmentId scope check | Düşük |
| E-3 | Token version bypass — eski token kabul | TokenVersionValidationMiddleware | TokenVersion DB karşılaştırması (T+2) | Düşük |
| E-4 | IDOR — device ID tahmin | DevicesController | userId scope filter + ownership check | Düşük |
| E-5 | Admin API'ye unauthenticated erişim | All Controllers | [Authorize(Roles="Admin")] policy | Düşük |

---

## Öncelikli Aksiyonlar (S-BL-1 Pen Test Scope)

1. S-4: Device fingerprint spoof — RASP mock-location bypass
2. T-5: APK re-sign + RASP bypass
3. D-3: Volumetric DDoS — WAF etkinliği (I-BL-4 sonrası)
4. E-3: Token version middleware timing attack
5. S-1: DPoP jti replay window edge case (10 dakika sınır)

---

## Sonraki Refresh Tarihi

Q3 2027 veya yeni major feature eklendiğinde (Multi-device WebAuthn B-BL-1 production + RN Fabric M-BL-3).
