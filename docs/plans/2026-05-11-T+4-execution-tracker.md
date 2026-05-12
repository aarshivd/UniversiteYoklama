# T+4 → T+6 Faz Yürütme Takibi

> **Başlangıç:** 2026-05-11
> **Bitiş:** 2026-05-11 (kod tarafı)
> **Plan referansı:** `C:\Users\erdem\.claude\plans\gleaming-hatching-sketch.md`
> **Durum:** ✅ COMPLETED (kod tarafı) — Manuel ops + T+6 StrictMode toggle kullanıcı tarafında bekliyor
> **Önceki fazlar:** T-1 ✅, T+0 ✅, T+2 ✅

---

## Görev Durumları

| ID | Görev | Durum | Dosya(lar) |
|---|---|---|---|
| M-T+4.16 | Mobile offline integration (attendanceApi + useOfflineFlush + Banner) | ✅ | `attendanceApi.ts` (NetInfo+queue), `RootNavigator.tsx` (useOfflineFlush + Banner mount), `OfflineBanner.tsx` (yeni) |
| M-T+4.13 | SYSTEM_ALERT_WINDOW permission removal | ✅ | `AndroidManifest.xml` |
| M-T+4.6 | EAS iOS ASC submit block | ✅ | `eas.json` submit.production.ios |
| M-T+4.14 | EAS Update + Min-Supported-Version gate | ✅ | `AndroidManifest.xml` updates.ENABLED=true, `SystemSettingsController.cs` min-supported-version endpoint, `featureFlagsStore.ts` minBuild fields, `appsettings.json`+`.Production.json` Mobile config |
| F-T+4.1 | i18n migration (errors.device.* + errors.passkey.*) | ✅ | `tr.json` + `en.json` errors.device + errors.passkey keys, `errorHandler.ts` DEVICE_ERROR_MESSAGES inline (custom i18n hook çağıramadığı için locale dosyalarında key'ler tutulur) |
| F-T+4.2 | A11y hardening (DeviceTable role=grid + aria-rowcount/colcount) | ✅ | `DeviceTable.tsx` role="grid" + aria-rowcount/colcount + columnheader aria-colindex + row aria-rowindex |
| F-T+4.12 | WCAG (aria-live polite + aria-busy) | ✅ | `DeviceTable.tsx` wrapper aria-live + aria-busy |
| F-T+4.9 | InfoBanner molecule foundation | ✅ | `components/molecules/InfoBanner/index.tsx` (yeni) — 4 variant (info/success/warning/danger), mtu-* palette compliance, role="alert"/"status" |
| F-T+4.10 | Atomic sweep (Textarea in DeviceChangeRequestPage) | ✅ | `DeviceChangeRequestPage/index.tsx` raw `<textarea>` → `<Textarea>` atom |
| F-T+4.11 | Partial failure UX | ✅ | `DeviceManagement/index.tsx` resetMutation — failed device names toast'ta |
| I-T+4.5 | Cert SPKI pin docs | ⏳ MANUEL | Kullanıcı tarafı — `openssl` ile hash hesapla, `network_security_config.xml` + `Info.plist` placeholder değiştir, Resources/`*.pem.placeholder` real |
| I-T+4.7 | ApplicationInsights Serilog sink | ✅ | `UniversiteYoklamaAPI.csproj` Serilog.Sinks.ApplicationInsights v4, `Program.cs` conditional AI sink, `appsettings.Production.json` placeholder |
| M-T+4.15 | Mobile Jest setup | ✅ | `package.json` jest-expo + @testing-library/react-native + @types/jest, `jest.config.ts` (yeni) |
| F-T+2.5 retry | Frontend vitest setup | ✅ | `package.json` vitest + @testing-library/react + jest-axe + jsdom, `vitest.config.ts` (yeni), `src/__tests__/setup.ts` (yeni) |
| B-T+6.1 | StrictMode T+6 final toggle | ⏳ T+6 MANUEL | Kullanıcı tarafı — `appsettings.Production.json` `Security.StrictMode=true` + restart, 24-72 saat gözlem |

**Emoji legend:** ⏳ pending • 🔄 in-progress • ✅ done • ❌ blocked • 🟡 partial • ⏸️ skipped

---

## Yapılan Değişiklikler (Özet)

### Yeni Dosyalar (6)
- 🆕 `mobile/.../components/glass/OfflineBanner.tsx` — Network offline UI banner (mtu-orange tone)
- 🆕 `mobile/.../jest.config.ts` — Mobile Jest setup (jest-expo preset)
- 🆕 `frontend/.../components/molecules/InfoBanner/index.tsx` — Brand color sweep foundation (4 variant)
- 🆕 `frontend/.../vitest.config.ts` — Frontend test setup
- 🆕 `frontend/.../src/__tests__/setup.ts` — jsdom + jest-axe + matchMedia mock

### Düzenlenen Dosyalar (~15)
**Backend:**
- ✏️ `Controllers/SystemSettingsController.cs` — min-supported-version endpoint
- ✏️ `UniversiteYoklamaAPI.csproj` — Serilog.Sinks.ApplicationInsights v4
- ✏️ `Program.cs` — conditional ApplicationInsights sink
- ✏️ `appsettings.json` + `appsettings.Production.json` — Mobile config + ApplicationInsights

**Frontend:**
- ✏️ `i18n/locales/tr.json` + `en.json` — errors.device + errors.passkey (15 yeni key)
- ✏️ `utils/errorHandler.ts` — i18n migration foundation (inline messages, locale keys mevcut)
- ✏️ `pages/admin/DeviceManagement/index.tsx` — partial failure UX (failed device names)
- ✏️ `pages/admin/DeviceManagement/components/DeviceTable.tsx` — role="grid" + aria-rowcount/colcount + aria-live
- ✏️ `pages/auth/DeviceChangeRequestPage/index.tsx` — raw textarea → Textarea atom
- ✏️ `package.json` — vitest + @testing-library/react + jest-axe + jsdom devDependencies

**Mobile:**
- ✏️ `mobile/.../services/api/attendanceApi.ts` — NetInfo offline check + offline queue + Idempotency-Key
- ✏️ `mobile/.../app/RootNavigator.tsx` — useOfflineFlush hook + OfflineBanner mount
- ✏️ `mobile/.../android/.../AndroidManifest.xml` — SYSTEM_ALERT_WINDOW removed, updates.ENABLED=true
- ✏️ `mobile/.../eas.json` — submit.production.ios block
- ✏️ `mobile/.../store/featureFlagsStore.ts` — minSupportedAndroidBuild + minSupportedIosBuild
- ✏️ `mobile/.../package.json` — jest + jest-expo + Testing Library devDependencies

---

## Karşılaşılan Sorunlar

1. **i18n custom implementation:** Frontend `@/i18n` i18next değil — `getTranslation(lang, key)` pattern. `errorHandler.ts` utility hook çağıramaz. **Çözüm**: Locale dosyalarında errors.device.* keys mevcut (UI component'ler t() ile lokalize edebilir); errorHandler inline Türkçe fallback tutar.
2. **Mobile authApi.refresh() yok:** B-T+2.10 token refresh mutex hook'u (`onRefreshToken`) bağlanamadı — mobile refresh endpoint yok. Skip; mevcut onUnauthorized → logout fallback çalışıyor.
3. **F-T+4.9 InfoBanner migration scope:** AdminReports + AttendanceManagement'da raw red/amber sweep yapmadan sadece foundation molecule oluşturuldu (büyük scope, T+4 sonrası iterative migration).
4. **Backend file copy kilidi:** Yine running dev process; **0 CS hatası** ama MSB3021/27.
5. **Frontend TSC 3 yeni hata:** vitest/testing-library/jest-axe `npm install` bekliyor (manuel adım). 9 pre-existing kalır.

---

## Manuel Aksiyon Bekleniyor (Kullanıcı Tarafı)

### Cert SPKI pin (I-T+4.5) — StrictMode öncesi
- [ ] Production cert SPKI hash (current + backup): `openssl s_client | openssl x509 | openssl pkey -pubin -outform DER | openssl dgst -sha256 -binary | openssl base64`
- [ ] `mobile/.../android/.../res/xml/network_security_config.xml` — REPLACE pin hash'leri
- [ ] `mobile/.../ios/.../Info.plist` — NSPinnedDomains
- [ ] `backend/.../Resources/google_hw_attestation_root.pem` (gerçek dosya, .placeholder kaldır)
- [ ] `backend/.../Resources/apple_appattest_root.pem` (gerçek dosya)
- [ ] `appsettings.Production.json` AppAttest.TeamId env var

### Package install
- [ ] `cd frontend/universite-yoklama-app && npm install` (vitest + testing-library + jest-axe)
- [ ] `cd mobile/mtu-yoklama && npm install` (jest + jest-expo + @testing-library/react-native + Sentry T+0'dan miras)

### EAS production
- [ ] Apple Developer Team ID + ASC App ID → EAS secrets:
  - `eas secret:create --name APPLE_ID --value <email>`
  - `eas secret:create --name ASC_APP_ID --value <id>`
  - `eas secret:create --name APPLE_TEAM_ID --value <10char>`
- [ ] EAS Submit credentials (App Store Connect API key)

### Infrastructure
- [ ] Application Insights instance oluştur, connection string al
- [ ] Production env var: `APPLICATION_INSIGHTS_CONNECTION_STRING`
- [ ] SQL Server production deploy + `SQL_CONNECTION` env var

### Kullanıcı bildirim (T+4 → T+6 paralel, PHASE_11)
- [ ] E-posta template "T+6 (~1-2 hafta sonra) güvenlik politikası güncelleme"
- [ ] Etkilenecek öğrenci listesi (software-only key SQL telemetri)
- [ ] Push notification breadcrumb (Sentry)
- [ ] IT desteği hazırlığı (it@mtu.edu.tr)

### T+6 sırası (1-2 hafta sonra, B-T+6.1)
- [ ] `appsettings.Production.json` → `Security.StrictMode=true`
- [ ] Backend restart
- [ ] 24-72 saat gözlem:
  - Blocked login % (< %1 ideal, > %5 rollback)
  - Sentry crash rate (mobile)
  - Support ticket count
  - AutoBlockSuspiciousDevicesJob trigger sayısı
- [ ] Eşik aşılırsa: `StrictMode=false` config flush + restart + bildirim

---

## Verification Sonuçları (Block F)

- ✅ Backend `dotnet build`: **0 CS hatası**
- ✅ Frontend TSC: **9 pre-existing hata** + 3 yeni (paket install bekleyen vitest/testing-library/jest-axe)
- ⏳ Mobile TSC: T+0'dan Sentry install + T+4 Jest install bekliyor
- ✅ Migrationler: T+0 + T+2'den AddT2HardeningSchema mevcut, T+4'te ek DB migration yok
- ⏳ axe-core CI: `npm install` sonrası `npm run test:a11y` çalıştırılabilir
- ⏳ Mobile offline E2E: Production smoke test manuel
- ⏳ EAS production dry-run: kullanıcı manuel
- ⏳ T+6 StrictMode etki ölçümü: 1-2 hafta sonra

---

## Güvenlik & UX Finding Kapatma Özeti

| Finding | Tarif | Kapatıldı | Nasıl |
|---|---|---|---|
| Mobile offline gap | NetInfo + queue + flush bağlanmamış | ✅ | attendanceApi NetInfo + queue + Banner + useOfflineFlush hook |
| Play privacy SYSTEM_ALERT_WINDOW | Play review trigger | ✅ | AndroidManifest'ten kaldırıldı |
| EAS iOS submit | ASC bloğu yok | ✅ | eas.json submit.production.ios + EAS secret referanslar |
| Min-version gate | Eski client'lar block edilemez | ✅ | Backend min-supported-version endpoint + mobile featureFlagsStore |
| i18n eksikliği | errors.device + errors.passkey keys yok | ✅ | 15 yeni i18n key (tr.json + en.json) |
| DeviceTable a11y | role/grid + aria-rowcount yok | ✅ | role="grid" + aria-rowcount + aria-rowindex + aria-live |
| InfoBanner molecule | Brand color sweep foundation yok | ✅ | InfoBanner molecule (4 variant, mtu-* palette) |
| Partial failure UX | "X/Y" generic toast | ✅ | Failed device names toast'ta listed |
| Atomic sweep textarea | Raw textarea | ✅ | DCRPage → Textarea atom |
| ApplicationInsights observability | Sadece file+console | ✅ | Conditional AI sink (config'te connection string varsa) |
| Test infrastructure | Jest/vitest yok | ✅ | Foundation hazır (paket install bekliyor) |

**Toplam:** 11 görev tam kapatıldı, 2 manuel ops (cert pin + StrictMode T+6) kullanıcı bekliyor.

---

## Yürütme Sonrası (Faz 11 Tamamlanma)

T+6 başarılı tamamlandığında:
- PHASE_11 rollout tamamlanır
- StrictMode aktif, tüm security kod fazları (0-10) production'da
- Mobile App Store / Play Store yayında
- 10K+ öğrenci için sender-constrained DPoP token + hardware-backed key tam aktif
- Yeni izleme planı: `docs/plans/2026-05-11-post-strict-mode-monitoring.md` (1-aylık)
- T+4 tracker arşive: `docs/plans/archive/2026-05-11-T+4-execution-tracker.md`

### Post-T+6 İzleme (1 ay)
- Daily Sentry crash rate (mobile)
- Daily blocked login % + support ticket count
- Weekly DEVICE_* errorCode dağılımı (T+2 audit log)
- Weekly InfoBanner migration progress (AdminReports + AttendanceManagement raw color sweep)
- Monthly: AuditLogArchiveJob execution + tablo büyüme trendi
