# T+0 Faz Yürütme Takibi (Live)

> **Başlangıç:** 2026-05-11
> **Bitiş:** 2026-05-11 (aynı oturum)
> **Plan referansı:** `C:\Users\erdem\.claude\plans\gleaming-hatching-sketch.md`
> **Durum:** ✅ COMPLETED (kod tarafı) — Manuel ops kullanıcı tarafında bekliyor
> **Önceki faz:** T-1 ✅ COMPLETED

---

## Görev Durumları

| ID | Görev | Durum | Dosya(lar) | Not |
|---|---|---|---|---|
| B-T+0.10 | DeviceChangeRequest Status DB constraint fix | ✅ | `ApplicationDbContext.cs`, `Migrations/20260511112709_FixDeviceChangeRequestStatusConstraint.cs` (yeni) | EF check constraint diff detect etmediği için manuel SQL Up/Down yazıldı |
| B-T+0.9 | PII log redaction (Serilog enricher) | ✅ | `Logging/PiiRedactionEnricher.cs` (yeni), `Program.cs` | Regex-based email + IP masking; tüm log property'lerine otomatik uygulanır |
| F-T+0.2 | DEVICE_ERROR_CODES errorHandler mapping | ✅ | `utils/errorHandler.ts` | Backend `errorCode` field'ından TR mesaj sözlüğü; 8 device error code mapped |
| F-T+0.12 | Modal ariaLabel fallback | ✅ | `components/organisms/Modal/index.tsx`, `DeactivateDeviceModal.tsx`, `ResetCredentialModal.tsx` | ariaLabel prop; destructive modal'larda kullanıldı |
| M-T+0.5 | Mobile Sentry + ErrorBoundary + EAS hook | ✅ | `mobile/package.json` (`@sentry/react-native ^7.6.0`), `mobile/App.tsx`, `mobile/.../ErrorBoundary.tsx`, `mobile/.env.example`, `mobile/eas.json` | `npm install` kullanıcı tarafı manuel adım |
| B-T+0.7 | AllowMobileBindWithoutWebAuthn code guard | ✅ | `AuthService.cs:~357` | ASPNETCORE_ENVIRONMENT=Development guard; production'da config flag true bile olsa bypass çalışmaz |
| B-T+0.8 | Host header validation middleware | ✅ | `Middleware/HostHeaderValidationMiddleware.cs` (yeni), `Program.cs` | UseCors sonrası mounted; AllowedHosts whitelist + explicit logging |
| F-T+0.4 | DPoP nonce race fix (FE+mobile) | ✅ | `frontend/.../dpopProof.ts`, `mobile/.../dpopProof.ts` | Latest-write-wins pattern (timestamp comparison); TTL-aware getter |
| F-T+0.3 | SignalR auth state reconnect | ✅ NO-CHANGE | (mevcut implementation doğru) | useDeviceHub fresh sessionStorage read + isAuthenticated dependency; mobile sync getter zaten current value döner |
| F-T+0.6 | Sentry production env var | ✅ | `frontend/.env.production`, `frontend/main.tsx` | VITE_SENTRY_DSN placeholder + main.tsx'te isRealDsn guard |
| F-T+0.13 | DeviceTable mobile card fallback | ✅ | `frontend/.../DeviceManagement/components/DeviceTable.tsx` | `md:hidden` mobile card layout + `hidden md:block` desktop tablo + aria-label action button'lar |
| F-T+0.11 | OTP reset + Passkey error mapper | ✅ | `frontend/.../OTPInput.tsx`, `DeviceChangeRequestPage/index.tsx`, `mobile/.../passkeyErrorMapper.ts` (yeni), `mobile/.../DeviceBindingScreen.tsx`, `mobile/.../i18n/locales/tr.json` | OTPInput resetSignal prop + 7 passkey error code i18n keys |
| B-T+0.1 | Semester quota stricter null-check | ⏸️ SKIPPED | — | P3 opsiyonel; mevcut null-check zaten güvenli, T+2'ye bırakıldı |

**Emoji legend:** ⏳ pending • 🔄 in-progress • ✅ done • ❌ blocked • 🟡 partial • ⏸️ skipped (intentional)

---

## Yapılan Değişiklikler (Özet)

### Yeni Dosyalar (4)
- 🆕 `backend/UniversiteYoklamaAPI/Logging/PiiRedactionEnricher.cs` — Serilog email + IP masking
- 🆕 `backend/UniversiteYoklamaAPI/Middleware/HostHeaderValidationMiddleware.cs` — Host header injection koruması
- 🆕 `backend/UniversiteYoklamaAPI/Migrations/20260511112709_FixDeviceChangeRequestStatusConstraint.cs` — DB constraint fix (manuel SQL Up/Down)
- 🆕 `mobile/mtu-yoklama/src/services/security/passkeyErrorMapper.ts` — 7 native passkey error code → i18n mapping

### Düzenlenen Dosyalar (15)
**Backend:**
- ✏️ `Data/ApplicationDbContext.cs` — Status constraint 5 değer (Expired, Cancelled eklendi)
- ✏️ `Program.cs` — Serilog enricher register, HostHeaderValidationMiddleware mount
- ✏️ `Services/AuthService.cs` — AllowMobileBindWithoutWebAuthn ASPNETCORE_ENVIRONMENT guard

**Frontend:**
- ✏️ `utils/errorHandler.ts` — DEVICE_ERROR_MESSAGES mapping
- ✏️ `components/organisms/Modal/index.tsx` — ariaLabel prop + render
- ✏️ `pages/admin/DeviceManagement/components/DeactivateDeviceModal.tsx` — ariaLabel set
- ✏️ `pages/admin/DeviceManagement/components/ResetCredentialModal.tsx` — ariaLabel set
- ✏️ `pages/admin/DeviceManagement/components/DeviceTable.tsx` — mobile card + aria-label
- ✏️ `utils/dpopProof.ts` — timestamp-aware nonce setter
- ✏️ `components/auth/OTPInput.tsx` — resetSignal prop
- ✏️ `pages/auth/DeviceChangeRequestPage/index.tsx` — error sonrası OTP reset trigger
- ✏️ `.env.production` — VITE_SENTRY_DSN placeholder
- ✏️ `main.tsx` — isRealDsn guard (placeholder filter)

**Mobile:**
- ✏️ `package.json` — `@sentry/react-native ^7.6.0` dependency
- ✏️ `App.tsx` — Sentry.init() + isRealSentryDsn guard + PII scrub
- ✏️ `src/components/ui/ErrorBoundary.tsx` — gerçek error boundary (componentDidCatch + Sentry.captureException)
- ✏️ `src/services/security/dpopProof.ts` — timestamp-aware nonce setter + TTL getter
- ✏️ `src/screens/auth/DeviceBindingScreen.tsx` — mapPasskeyError integration
- ✏️ `src/i18n/locales/tr.json` — errors.passkey.* (7 yeni key)
- ✏️ `.env.example` — EXPO_PUBLIC_SENTRY_DSN + EXPO_PUBLIC_ENVIRONMENT
- ✏️ `eas.json` — production env Sentry secret reference

---

## Karşılaşılan Sorunlar

1. **EF check constraint diff detection eksikliği:** `dotnet ef migrations add` ile generate edilen migration boş Up/Down ile geldi. Manuel SQL eklendi (idempotent IF EXISTS guard ile drop + add).
2. **Backend dotnet build "file in use":** Backend dev process (PID 22276) hâlâ çalışıyor; executable kilitli ama compile başarılı. **0 CS hatası**, sadece MSB3021/27 copy fail.
3. **Mobile TSC `@sentry/react-native` not found:** `package.json`'a paket eklendi ama `npm install` henüz çalıştırılmadı. Kullanıcı manuel `npm install` veya `expo install` çalıştırmalı; sonra TS2307/TS7006 hataları kapanır.
4. **F-T+0.3 yanlış teşhis:** Plan'da "SignalR stale closure" olarak yazılmıştı; gerçek pattern fresh `sessionStorage.getItem` her invocation'da çağırıyor (closure yok). Mobile sync getter da current `bearerTokenGetter` invoke ediyor. **Sıfır kod değişikliği** — mevcut implementation doğru.
5. **B-T+0.1 (Semester null-check):** Mevcut `DeviceService.cs:1282-1283 if (sem == null) return 0` zaten güvenli. Quota panel `currentSemesterName: null` kabul ediyor. Production'da semester YOK ise reject opsiyonel hardening — P3, T+2'ye bırakıldı.

---

## Manuel Aksiyon Bekleniyor (Kullanıcı Tarafı)

### Kritik (Deploy öncesi)
- [ ] **Mobile `npm install`:** `cd mobile/mtu-yoklama && npm install` ile `@sentry/react-native` çek
- [ ] **Sentry projeleri oluştur:** Sentry.io → Frontend ve Mobile için ayrı projeler → 2 DSN al
- [ ] **EAS secret:** `eas secret:create --name SENTRY_DSN_PRODUCTION --value <mobile_dsn>` (mobile)
- [ ] **Frontend `.env.production` deployment:** CI/CD pipeline'da `__SET_IN_CI_OR_DEPLOY__` → gerçek `VITE_SENTRY_DSN` ile replace
- [ ] **DB migration production safety:** Pre-migration `SELECT Status, COUNT(*) FROM DeviceChangeRequests GROUP BY Status;` ile dağılım kontrolü
- [ ] **Backend deployment:** Dev backend process'i (PID 22276) durdurup `dotnet ef database update --connection "<prod_conn>"` ile migration uygula
- [ ] **EAS Build production:** `eas build --profile production --platform all` (Sentry DSN secret eklenince)

### Test
- [ ] Manuel smoke: DEVICE_MISMATCH error → toast "Bu cihaz, kayıtlı cihazınızla eşleşmiyor"
- [ ] Manuel smoke: OTP rate-limit/yanlış kod → input otomatik temizleniyor + focus ilk inputta
- [ ] Manuel smoke: Admin DeviceTable iPad Safari'de card layout görünür
- [ ] Manuel smoke: Mobile crash test (`throw new Error('Sentry test')`) → Sentry dashboard'da 5 dk içinde görünür
- [ ] Manuel smoke: Host header `curl -H "Host: 10.0.2.2"` → 400 reject
- [ ] Production smoke: log dosyasında `grep -rE "@[a-z]+\.(com|edu|tr)"` → 0 ham email (sadece masked)

### T+0 → T+2 Telemetri Verisi
- [ ] Daily query: SecurityLevel + IsHardwareBacked dağılımı (StrictMode'da etkilenecek user listesi)
- [ ] Daily query: DEVICE_* error code dağılımı (errorHandler.ts mapping doğru çalışıyor mu?)
- [ ] Daily query: DPoP nonce miss rate (race fix sonrası düşmeli)
- [ ] Daily query: Mock GPS attempts
- [ ] Daily query: Sentry crash rate (mobile)
- [ ] Daily query: Host header rejection rate (new middleware)

---

## Verification Sonuçları (Block F)

- ✅ Backend compile: 0 CS hatası (2 MSB3021/27 file copy errors — backend running process kilidi, kod değil)
- ✅ Frontend TSC: 0 yeni hata (sadece pre-existing 9 hata kalır — aesGcm.ts vd.)
- 🟡 Mobile TSC: 3 hata (`@sentry/react-native module not found`) — `npm install` sonrası kapanır
- ✅ EF migration generate: `20260511112709_FixDeviceChangeRequestStatusConstraint` — manuel SQL Up/Down yazıldı
- ✅ Kaynak kod sızıntı taraması (`nagm mgfq xolq sldu` + `aarshivd@gmail.com`): 0 sonuç (kaynak dosyalarda)
- ⏳ security-auditor re-audit: manuel (önerilir — F-05, F-14, F-09, F-04 finding'leri kapatıldı)
- ⏳ code-reviewer final: manuel
- ⏳ Production smoke: deploy sonrası manuel checklist

---

## Güvenlik Finding Kapatma Özeti (T+0 sonu)

| Finding ID | CVSS | Tarif | Kapatıldı mı? | Nasıl |
|---|---|---|---|---|
| F-05 / P1-8 | 8.5 | AllowMobileBindWithoutWebAuthn config-only flag | ✅ | ASPNETCORE_ENVIRONMENT=Development guard (AuthService.cs:~357) |
| F-14 | 6.5 | PII (email) plain log'a sızıyor | ✅ | Serilog PiiRedactionEnricher (regex-based email + IP mask) |
| F-09 / P2 | 6.0 | Host header validation explicit middleware yok | ✅ | HostHeaderValidationMiddleware (AllowedHosts whitelist + log) |
| F-04 / P1-4 | 5.5 | DPoP nonce concurrent race | ✅ | Latest-write-wins timestamp pattern (frontend + mobile) |
| **EXISTING BUG** | — | DB Status constraint mismatch (Cancelled/Expired) | ✅ | Migration: 3 değer → 5 değer (Pending/Approved/Rejected/Expired/Cancelled) |
| UX | — | OTP rate-limit sonrası input temizlenmez | ✅ | OTPInput resetSignal prop + parent error trigger |
| UX | — | Mobile passkey error matrix (sadece 50152) | ✅ | passkeyErrorMapper — 7 error code → 7 i18n key |
| UX | — | DeviceTable mobile horizontal scroll | ✅ | md:hidden card layout + aria-label action buttons |
| A11y | — | Modal showCloseButton=false + no title → orphan aria-labelledby | ✅ | ariaLabel prop fallback |
| Observability | — | Mobile crash görünmez | ✅ | Sentry + ErrorBoundary + EAS secret |
| Observability | — | Frontend Sentry production env var eksik | ✅ | .env.production VITE_SENTRY_DSN + isRealDsn filter |

**Toplam:** 11 finding/improvement **tam kapatıldı**, 1 görev (B-T+0.1) intentional skip (P3 opsiyonel hardening — T+2'ye bırakıldı).

---

## Notlar (T+2 Hazırlığı)

T+0 başarılı tamamlandığında:
- 2-hafta veri toplama başlar (PHASE_11 telemetri mode)
- T+2 fazı: B-T+2.1 (DPoP proof hardening tam), B-T+2.2 (nonce cleanup job), DB-T+2.4 (filtered unique index), RowVersion ekleme
- Yeni tracker: `docs/plans/2026-05-11-T+2-execution-tracker.md` (yürütmeye başlandığında oluşturulur)
- Bu tracker arşive: `docs/plans/archive/2026-05-11-T+0-execution-tracker.md`
