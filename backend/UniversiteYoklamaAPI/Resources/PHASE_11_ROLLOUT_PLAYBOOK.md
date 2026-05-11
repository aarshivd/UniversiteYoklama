# Phase 11 — STRICT MODE Rollout Playbook

> 6-hafta planlı geçiş. Mevcut durum: tüm kod fazları (0-10) tamamlandı, `Security:StrictMode = false` (telemetri modu aktif). Bu doküman rollout aşamalarını tarif eder.

## T+0 — Yeni APK/IPA Yayını (TELEMETRI Mode)

**Backend:** `appsettings.Production.json` → `"Security": { "StrictMode": false }` (varsayılan).
- DeviceRiskScoreService → BLOCK kararları WARN'a düşürülür (risk_action JSON'da görünür ama login engellenmez).
- AppCheckValidationMiddleware → `device_integrity_low` ve `app_integrity_low` 401 dönmez (sadece log).

**Frontend (mobile):** Yeni APK Play Store / IPA App Store yayınlanır.
- Tüm güvenlik kontrolleri ENABLED ama kullanıcıya sadece toast bildirimi gösterilir.

**Doğrulama:**
```sql
-- Cihaz dağılımı
SELECT SecurityLevel, IsHardwareBacked, COUNT(*) AS Adet
FROM StudentDevices GROUP BY SecurityLevel, IsHardwareBacked;

-- Mock GPS attempts
SELECT COUNT(*) FROM AuditLogs WHERE Action = 'MOCK_LOCATION_DETECTED';

-- RASP threat dağılımı
SELECT ThreatType, Severity, COUNT(*) FROM ThreatEvents GROUP BY ThreatType, Severity;
```

## T+0 → T+2 hafta — Veri Toplama

Günlük metrikler izlenmeli:
- Software-only key kullanan öğrenci sayısı (eski Android cihazlar)
- `MEETS_VIRTUAL_INTEGRITY` döndüren cihaz sayısı (emülatör)
- `UNRECOGNIZED_VERSION` (sideload) sayısı
- Mock GPS tetikleme sayısı
- AutoBlockSuspiciousDevicesJob trigger sayısı

İlk dalga "kritik kullanıcı listesi" çıkarılır:
```sql
-- STRICT mode'da etkilenecek aktif öğrenciler
SELECT DISTINCT u.Id, u.Email, u.FirstName, u.LastName,
       sd.SecurityLevel, sd.IsHardwareBacked
FROM Users u
JOIN StudentDevices sd ON sd.UserId = u.Id AND sd.IsActive = 1
WHERE u.UserType = 'Student'
  AND (sd.SecurityLevel = 'software' OR sd.SecurityLevel IS NULL);
```

## T+2 → T+4 hafta — Kullanıcı Bildirimi

Etkilenecek öğrencilere e-posta + push bildirim:

> Sayın {ad}, **{tarih}** tarihinden itibaren güvenlik politikamız güncellenecektir. Cihazınız ({reason: "donanım anahtarı yok / Play Store dışı kurulum / mock GPS / vb."}) yoklama uygulamasında çalışmayacak. Lütfen alternatifleri inceleyin:
>
> - **Web yoklama** (https://yoklama.mtu.edu.tr) — biyometrik kimlik doğrulamayla sorunsuz çalışır
> - **Cihaz değişikliği talebi** — uygulamada "Cihaz Değişiklik Talebi" akışı
> - **IT desteği** — iletişim: it@mtu.edu.tr

## T+4 → T+6 hafta — Hazırlık & Cert Pin Hash Ayarı

**Production cert SHA-256 hash'leri yerleştirilir:**

```bash
# Backend cert SPKI hash hesapla
openssl s_client -connect api.yoklama.mtu.edu.tr:443 -servername api.yoklama.mtu.edu.tr < /dev/null \
  2>/dev/null | openssl x509 -noout -pubkey \
  | openssl pkey -pubin -outform DER \
  | openssl dgst -sha256 -binary | openssl base64
```

Çıktı (örn: `Wn1z...`) → `network_security_config.xml` ve `Info.plist` placeholder değerleri yerine konur. Backup pin (sonraki cert) da eklenir.

**Google HW Root CA + Apple App Attest Root CA cert dosyaları:**
```bash
cd backend/UniversiteYoklamaAPI/Resources
rm google_hw_attestation_root.pem.placeholder apple_appattest_root.pem.placeholder

# Google HW Root CA
curl -o google_hw_attestation_root.pem https://android.googleapis.com/attestation/root.pem

# Apple App Attest Root CA
curl -o apple_appattest_root.pem https://www.apple.com/certificateauthority/Apple_App_Attestation_Root_CA.pem
```

**csproj'a embedded resource ekle (zaten yapıldıysa skip):**
```xml
<ItemGroup>
  <None Update="Resources\*.pem" CopyToOutputDirectory="Always" />
</ItemGroup>
```

**AppAttest config doldur:**
```json
"AppAttest": {
  "TeamId": "ABCDE12345",       // Apple Developer Team ID
  "BundleId": "edu.mtu.yoklama",
  "Environment": "production"   // App Store production build için
}
```

## T+6 hafta — STRICT ENFORCEMENT

**Backend `appsettings.Production.json` → `Security:StrictMode = true` deploy.**

Etki:
- AppCheckValidationMiddleware: `device_integrity_low` / `app_integrity_low` → 401
- DeviceRiskScoreService: skor ≥ 25 → STEP_UP, ≥ 45 → BLOCK
- TempToken: dpopKeyThumbprint zorunlu (zaten Phase 2'de aktif)
- bind-device: DPoP scheme zorunlu (Phase 2)

## T+6 hafta sonrası — İzleme

İlk hafta günlük rapor:
- Kaç login engellendi (RiskAction = block)
- Kaç login STEP_UP istendi
- Kaç şikayet geldi (it@mtu.edu.tr)
- AutoBlockSuspiciousDevicesJob otomatik kaç cihaz kapattı

**Eşik aşılırsa rollback:**
```bash
# Anında StrictMode kapat — kod değişikliği yok, sadece config flag
# 1. Production config'te Security:StrictMode = false
# 2. Backend restart (uygulama config flush)
# 3. Etkilenen kullanıcılara "Sorun çözüldü, tekrar deneyin" bildirimi
```

## Rollback Senaryoları

| Sorun | Müdahale |
|---|---|
| Cert pinning kırıldı (cert rotated, pin güncellenmedi) | Yeni APK push (acil) — backup pin'in olduğunu önceden doğrulamış olmalısın |
| Play Integrity false-positive (legitimate users block) | `Security:StrictMode = false` + Phase 6 middleware'e dev whitelist ekle |
| Hardware attestation chain validation fail (Google CA güncellendi) | Google'ın yeni root cert'ini Resources'a kopyala + restart |
| Mock GPS false-positive (VPN kullanıcıları engellendi) | AttendanceService'te VPN exception (location.accuracy > 50m + jailbreak yok → tolere et) |
| Apple App Attest fail (yeni iOS sürüm uyumluluğu) | AAGUID listesini güncelle (Phase 5: AppleAaguidProduction byte dizisi) |

## Production Hardening Checklist (T+6 öncesi)

- [ ] Google HW Root CA cert (.pem) `Resources/` altında ve embedded resource olarak yüklü
- [ ] Apple App Attest Root CA cert (.pem) aynı şekilde
- [ ] `AppAttest:TeamId` + `BundleId` + `Environment=production` set edildi
- [ ] `FirebaseAppCheck:Enabled = true` + `ProjectId` set edildi
- [ ] Android `network_security_config.xml` cert SHA-256 hash'leri (current + backup) güncel
- [ ] iOS `Info.plist` `NSPinnedDomains` SPKI-SHA256 hash'leri (current + backup) güncel
- [ ] `EXPO_PUBLIC_ANDROID_CERT_HASH` production EAS env var set
- [ ] `JWT_SECRET` env var set (≥64 char)
- [ ] `DEVICE_HASH_SALT` env var set (≥32 char)
- [ ] `Security:StrictMode = true` (T+6'da değiştir)

## Bölgesel Eşitsizlik Notu

Üniversite yoklama sisteminde fakirlik temelli erişim eşitsizliği oluşturmamak için:
- Eski cihaz kullananlar için **web yoklama** her zaman erişilebilir (mobile-superior policy web'i etkilemez)
- "Donanım yetersiz" kullanıcılarına IT departmanı ile koordineli destek (kampüs içinde ödünç cihaz?)
