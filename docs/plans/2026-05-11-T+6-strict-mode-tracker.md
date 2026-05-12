# T+6 StrictMode Enforcement — Operasyonel Tracker

> **Plan tarihi:** 2026-05-11
> **Plan referansı:** `C:\Users\erdem\.claude\plans\gleaming-hatching-sketch.md`
> **Durum:** ✅ KOD TAMAMLANDI — StrictMode aktif, backend 0 hata, frontend 0 hata. Manuel ops (cert pin, APPLE_TEAM_ID, AI connection string, npm install, EAS build) kullanıcı tarafında bekliyor.
> **Önceki fazlar:** T-1 ✅, T+0 ✅, T+2 ✅, T+4 ✅, T+6 kod ✅

---

## Özet

T+4 ile PHASE_11 kod tarafı tamamlandı. Bu tracker **T+6 toggle'ından 1 hafta önce başlayan operasyonel sürecin** yürütme takibidir. Tek satır config değişikliği (`Security.StrictMode = true`) sistemi telemetri mode'dan enforcement mode'a geçirir.

---

## A) Pre-T+6 Hazırlık (T+5 hafta)

### A.1 Manuel Ops — T+4'ten Miras (Kullanıcı Tarafı)

| # | Görev | Durum | Notlar |
|---|---|---|---|
| 1 | Production cert SPKI hash hesapla (current + backup) | ⏳ | `openssl s_client | openssl x509 | openssl pkey -pubin -outform DER | openssl dgst -sha256 -binary | openssl base64` |
| 2 | Android NSC pin değiştir | ⏳ | `mobile/.../res/xml/network_security_config.xml` REPLACE_WITH_* placeholder'ları |
| 3 | iOS Info.plist NSPinnedDomains | ⏳ | mobile/.../ios/.../Info.plist |
| 4 | Google HW Root CA pem | ⏳ | `curl -o backend/.../Resources/google_hw_attestation_root.pem https://android.googleapis.com/attestation/root.pem` + `.placeholder` kaldır |
| 5 | Apple App Attest Root CA pem | ⏳ | `curl -o backend/.../Resources/apple_appattest_root.pem https://www.apple.com/certificateauthority/Apple_App_Attestation_Root_CA.pem` |
| 6 | `APPLE_TEAM_ID` env var production | ⏳ | Apple Developer Membership → 10-char Team ID |
| 7 | `APPLICATION_INSIGHTS_CONNECTION_STRING` env var | ⏳ | Azure Portal → AI instance → Connection String |
| 8 | Frontend `npm install` (vitest+RT+jest-axe) | ⏳ | T+4'te package.json güncellendi |
| 9 | Mobile `npm install` (Sentry+Jest+TL) | ⏳ | T+0/T+4'te package.json güncellendi |
| 10 | EAS production build + store submission | ⏳ | `eas build --profile production --platform all` + `eas submit` |

### A.2 Kullanıcı Bildirim Kampanyası (T+2 → T+5 paralel)

| # | Görev | Durum | Hedef |
|---|---|---|---|
| 1 | Etkilenecek user listesi SQL extract | ⏳ | software-only key + null securityLevel user'lar |
| 2 | E-posta template hazırla + 1. wave gönder | ⏳ | T+6 - 7 gün önce |
| 3 | 2. wave reminder | ⏳ | T+6 - 3 gün önce |
| 4 | Push notification (`device_policy_update`) | ⏳ | T+6 - 1 gün önce |
| 5 | Web banner (`InfoBanner variant="warning"`) | ⏳ | Frontend production deploy |
| 6 | IT support brief + FAQ doc | ⏳ | Yardım masasına alternatif yöntem rehberi |

### A.3 Monitoring Dashboard Setup

| # | Görev | Durum |
|---|---|---|
| 1 | Application Insights dashboard (5 tile) | ⏳ |
| 2 | P0/P1/P2 alert threshold config | ⏳ |
| 3 | Rollback decision tree doc | ⏳ |
| 4 | On-call rotation T+6 günü ve sonrası | ⏳ |

### A.4 Pre-Flight Validation (T+5 → T+6 arası)

| # | Görev | Durum |
|---|---|---|
| 1 | security-auditor light pen test (JWT replay, DPoP downgrade, synced passkey) | ⏳ |
| 2 | Smoke test (login + attendance + admin) | ⏳ |
| 3 | DB backup + restore drill (test env) | ⏳ |
| 4 | Staging rollback rehearsal | ⏳ |

---

## B) T+6 Day — StrictMode Toggle

| # | Görev | Durum | Süre |
|---|---|---|---|
| 1 | `appsettings.Production.json` → `Security.StrictMode = true` | ✅ KOD | 1 dk |
| 2 | Backend rolling restart | ⏳ PROD | ~30 sn (tek instance) |
| 3 | İlk 5 dk smoke (`/api/health` + test logins) | ⏳ PROD | 5 dk |
| 4 | Live metrics izleme (Application Insights) | ⏳ PROD | 24 saat |
| 5 | security-auditor "İlk 5 dk smoke" spot-check | ⏳ PROD | T+6 + 5dk |

**Önerilen schedule:** Gece **02:00 TR saati** (en az aktif kullanıcı).

---

## C) Post-T+6 Monitoring

### C.1 İlk 72 Saat — Dakika-Bazlı

| Metrik | Healthy | Watch | Critical | Mevcut |
|---|---|---|---|---|
| Blocked login % (1h window) | < 1% | 1-3% | > 3% | — |
| AutoBlockJob trigger | < 5/saat | 5-15/saat | > 15/saat | — |
| Support ticket rate | < 2/saat | 2-8/saat | > 8/saat | — |
| Sentry mobile crash | < 0.5% | 0.5-1% | > 1% | — |
| 5xx error rate | < 0.1% | 0.1-0.3% | > 0.3% | — |
| DPoP fail rate | < 0.5% | 0.5-2% | > 2% | — |
| RASP threat / 24h | < 50 | 50-200 | > 200 | — |

### C.2 İlk Hafta — Günlük Standup (10:00)

- [ ] T+6 + 24h: blocked login trend
- [ ] T+6 + 48h: support ticket kategorileri
- [ ] T+6 + 72h: false positive analysis
- [ ] T+7: haftalık trend rapor (azalan beklenir)

### C.3 İlk Ay — Haftalık

- [ ] Hafta 1 KPI review
- [ ] Hafta 2 KPI review
- [ ] Hafta 3 KPI review
- [ ] Hafta 4 KPI review + decision: backlog roadmap (Q3) başlayabilir mi?

**KPI hedefleri (T+6 + 30 gün):**
- Blocked login < 0.5%
- Cert pin failure: 0
- Mobile crash rate < 0.2%
- 95th login latency < 800ms

---

## D) Rollback Hazırlığı

### Trigger eşikleri (otomatik alert):
- Blocked login > 5% (1 saat içinde) → P0
- 5xx error rate > 0.5% → P0
- AppCheck false positive (legit user'lar block) → P1
- Cert pin failure (tüm mobile 401) → P0
- Mock GPS false positive (VPN) → P1

### Rollback adımları (< 15 dk SLA):
1. `appsettings.Production.json` → `Security.StrictMode = false`
2. Backend rolling restart
3. User broadcast: "Geçici sorun çözüldü, tekrar deneyin"
4. Root cause analiz (security-auditor + debugger agent)
5. Fix + re-deploy + yeniden T+6 (1-2 hafta sonra)

---

## E) Karşılaşılan Sorunlar

(Boş — başlangıç. T+6 sonrası kayıt tutulur.)

---

## F) Verification — T+6 Başarı Kriterleri (T+6 + 7 gün)

- [ ] Blocked login % < 1% (steady state)
- [ ] Sentry mobile crash rate < 0.5%
- [ ] Support ticket normalleşti (T+6 günü pik → T+7 %50- altı)
- [ ] AutoBlockSuspiciousDevicesJob trigger < 5/saat steady
- [ ] 5xx error rate < 0.1%
- [ ] Cert pin failure: 0
- [ ] Hardware-backed key oranı yükseldi (önceki haftaya göre)

---

## PHASE_11 Kapanış

T+6 başarılı tamamlandığında:
- ✅ Faz 0-10 production'da
- ✅ StrictMode enforce
- ✅ Mobile App Store/Play Store yayında
- ✅ Telemetri → enforcement geçişi başarılı
- ➡️ Post-PHASE_11 roadmap (Q3-Q4 2026) başlar — `docs/plans/2026-05-11-post-phase11-roadmap.md`
