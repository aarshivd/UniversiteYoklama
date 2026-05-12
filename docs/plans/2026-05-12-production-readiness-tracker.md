# Production Readiness Tracker — 2026-05-12

> **Master plan:** `C:\Users\erdem\.claude\plans\gleaming-hatching-sketch.md` (Production launch hazırlık planı)
> **Status:** 🟡 IN PROGRESS — 2 P0 kod-tarafı blocker çözüldü, 8 P0 manuel ops kullanıcı tarafı bekliyor

---

## Kod-Tarafı Blocker'lar (Bu Session'da Uygulandı)

### ✅ BL-4: Frontend TypeScript Build Hatası — ÇÖZÜLDÜ

`npm run build` artık temiz (`✓ built in 18.56s`). Aşağıdaki 9 hata düzeltildi (planda 2 satır olarak tahmin edilmişti, gerçekte daha geniş kapsam):

| Dosya | Düzeltme |
|---|---|
| `frontend/.../src/utils/aesGcm.ts:29` | `salt` parametresi `BufferSource` cast |
| `frontend/.../src/utils/aesGcm.ts:43` | `bytes[i]!` non-null assertion |
| `frontend/.../src/contexts/AuthContext.tsx:651,668,684` | `tokenVersionMismatch` context value'ya eklendi |
| `frontend/.../src/hooks/useDeviceHub.ts:62,75` | Unused `payload` → `_payload` |
| `frontend/.../src/pages/admin/DeviceManagement/components/DeviceTable.tsx:4` | Unused `Spinner` import kaldırıldı |
| `frontend/.../src/pages/student/Security/index.tsx:10,15` | Unused `Trash2` + `RefreshCw` import kaldırıldı |
| `frontend/.../src/pages/teacher/StartSession/components/BlockSelectionModal.tsx:45` | `sorted[i]!` non-null assertion (2 yer) |
| `frontend/.../src/services/firebase.ts:41` | `existing[0]!` non-null assertion |
| `frontend/.../tsconfig.app.json` | `__tests__/` ve `*.test.ts(x)` exclude |
| `frontend/.../vite.config.ts:69` | Dead `@fingerprintjs/fingerprintjs` ref → `@thumbmarkjs/thumbmarkjs` |

**Doğrulama:** `cd frontend/universite-yoklama-app && npm run build` → ✓ built in 18.56s, dist/ generated.

### ✅ BL-1: Android Release Signing Config — ÇÖZÜLDÜ (graceful)

`mobile/mtu-yoklama/android/app/build.gradle:101-130` güncellendi:

- `signingConfigs.release` block eklendi (env var + property override)
- Build types release: keystore varsa `signingConfigs.release`, yoksa fallback `signingConfigs.debug` (local dev kırılmasın diye)
- Production CI için zorunlu env vars: `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`

**Kalan manuel adımlar (kullanıcı tarafı):**
1. Production keystore üret: `keytool -genkey -v -keystore release.keystore -alias mtu-yoklama -keyalg RSA -keysize 4096 -validity 10000`
2. Keystore'u **encrypted backup** (3 lokasyon: laptop, USB, vault) — kayıp = Play Store hesap kilitleme
3. EAS secret'lara passwords ekle: `eas secret:create --name ANDROID_KEYSTORE_PASSWORD --value <pwd>` (+ KEY_ALIAS, KEY_PASSWORD)
4. Cert SHA-256 fingerprint al: `keytool -list -v -keystore release.keystore -alias mtu-yoklama | grep SHA256`
5. Bu fingerprint:
   - `EXPO_PUBLIC_ANDROID_CERT_HASH` env var (FreeRASP için)
   - `wwwroot/.well-known/assetlinks.json` (passkey RP — EK-5)

---

## Manuel Ops Blocker'lar (Kullanıcı Tarafı, Pending)

| # | Blocker | Sorumlu | ETA |
|---|---|---|---|
| BL-2 | iOS cert pin (Info.plist 4 placeholder) | Erdem | 30dk |
| BL-3 | Android cert pin (NSC 2 placeholder) | Erdem | 30dk |
| BL-5 | Backend env vars (11 critical) | DevOps | 2 saat |
| BL-6 | Apple App Attest root CA (`.pem.placeholder` → gerçek) | DevOps | 15dk |
| BL-7 | Google HW attestation root CA (`.pem.placeholder` → gerçek) | DevOps | 15dk |
| BL-8 | iOS Firebase prod config (`GoogleService-Info.plist` 5 alan) | Erdem | 1 saat |
| BL-9 | Android Firebase prod config (`google-services.json` prod project) | Erdem | 1 saat |
| BL-10 | EAS iOS submit credentials (Apple ID, ASC App ID, Team ID) | Erdem | 30dk |

**Tüm BL-2 ile BL-10 master plan B.1'de detaylı adımlar mevcut.**

---

## P1 Eksiklikler

| # | Eksiklik | Status |
|---|---|---|
| EK-1 | Application unit test infrastructure (backend xUnit + frontend vitest + mobile Jest) | ⏳ Hafta 2-3 |
| EK-2 | Frontend Firebase web env vars (`VITE_FIREBASE_*` 6 alan) | ⏳ BL-9 ile birlikte |
| EK-3 | Mobile CI EAS build step | ⏳ Hafta 2 |
| EK-4 | CI'da `continue-on-error: true` kaldır | ⏳ EK-1 sonrası |
| EK-5 | `.well-known/assetlinks.json` + `apple-app-site-association` | ⏳ BL-1 sonrası |

---

## Verification — Pre-Launch Gate

Master plan E.1-E.5 checklist'i tüm production-ready kriterleri içerir. Burada **şu an itibariyle hangi kriterler ✅, hangileri ⏳**:

### Build & Deploy
- [x] Backend `dotnet build -c Release` → 0 error, 0 warning ✅
- [x] Frontend `npm run build` → 0 error, `dist/` üretildi ✅ **(BU SESSION)**
- [ ] Mobile `eas build --profile production` → AAB+IPA üretildi, **production keystore ile imzalı**
  - Build.gradle hazır ✅ (BU SESSION)
  - Keystore üretimi gerekli ⏳ (kullanıcı)
- [ ] `eas submit --profile production` → TestFlight + Play Console (BL-10 sonrası)

### Security
- [ ] Mobile cert pinning aktif (BL-2 + BL-3)
- [ ] Backend attestation root CA'lar (BL-6 + BL-7)
- [ ] JWT_SECRET / DEVICE_HASH_SALT / QR_HMAC_SECRET (BL-5)
- [ ] CORS sadece HTTPS (✅ appsettings.Production.json hazır, env vars set edilince aktif)
- [x] `Security.StrictMode = false` (T+6'ya kadar telemetri modu) ✅

### Functional
- [ ] `https://yoklama.ozal.edu.tr/api/health` → 200 OK (deploy sonrası)
- [ ] WebAuthn passkey register/auth (BL-2 + BL-3 + EK-5 sonrası)
- [ ] Mobile push (BL-8 + BL-9 sonrası)
- [ ] QR yoklama (BL-5 QR_HMAC_SECRET sonrası)
- [ ] DPoP middleware (✅ kod hazır, BL-5 sonrası live test)

### Observability
- [ ] App Insights telemetry (BL-5 APPLICATION_INSIGHTS_CONNECTION_STRING)
- [x] Serilog Warning + PII redaction ✅ (kod hazır)
- [ ] Sentry frontend + mobile (gerçek DSN — BL-5 + EAS secret)
- [ ] Firebase App Check enforcement (BL-8 + BL-9 sonrası Firebase Console'dan aktive)

### CI/CD
- [x] 4 workflow mevcut (backend, frontend, mobile, security) ✅
- [ ] Test'ler merge'i bloke ediyor (EK-1 + EK-4)
- [ ] EAS build CI'dan (EK-3)

---

## Bu Session Özeti

| Kod Tarafı | Sonuç |
|---|---|
| `aesGcm.ts` TypeScript fix | ✅ 2 hata |
| `AuthContext.tsx` tokenVersionMismatch | ✅ 1 hata + dependency |
| `useDeviceHub.ts` unused params | ✅ 2 hata |
| `DeviceTable.tsx` unused import | ✅ 1 hata |
| `Security/index.tsx` unused imports | ✅ 2 hata |
| `BlockSelectionModal.tsx` indexed access | ✅ 2 hata |
| `firebase.ts` undefined-vs-null | ✅ 1 hata |
| `tsconfig.app.json` test exclude | ✅ 3 hata (test setup deps) |
| `vite.config.ts` dead dep ref | ✅ 1 build hatası |
| `android/app/build.gradle` release signing | ✅ Graceful fallback |
| **Toplam:** | **15 hata çözüldü + 1 yapılandırma düzeltildi** |

| Manuel Ops | Sonuç |
|---|---|
| Master plan + tracker MD | ✅ Yazıldı (`C:\Users\erdem\.claude\plans\gleaming-hatching-sketch.md`) |
| 10 P0 blocker analiz | ✅ Kullanıcıya devredildi |
| 5 P1 eksiklik roadmap | ⏳ Hafta 2-3 |

---

## Sonraki Adımlar (Önerilen Sıra)

1. **Gün 1 (bugün-yarın, kullanıcı):**
   - BL-2 + BL-3 cert SPKI pin hash (1 saat) — `openssl s_client` komutu master plan B-T0.2'de
   - BL-6 + BL-7 attestation root CA indir (30dk)

2. **Gün 2 (kullanıcı):**
   - BL-8 + BL-9 Firebase prod project + config dosyaları (1-2 saat)
   - BL-5 backend env vars production sunucusunda set (2 saat)

3. **Gün 3 (kullanıcı):**
   - BL-1 keystore üret + EAS secret'lara passwords (45dk) — build.gradle hazır
   - BL-10 EAS iOS submit credentials (30dk)
   - EAS production build test → AAB+IPA prod-signed

4. **Gün 4 (kullanıcı):**
   - Pre-production smoke test (test öğrenci hesabı + full flow)
   - EK-5 `.well-known/` dosyaları + validator green

5. **Gün 5:**
   - Production launch (`StrictMode=false` telemetri modu)
   - Dashboard izleme başla

6. **Hafta 2-3:** P1 eksiklikler (EK-1 test infra, EK-3 CI, EK-4)

7. **Hafta 4+:** T+6 StrictMode toggle (`docs/plans/2026-05-11-T+6-strict-mode-tracker.md`)

---

## Linked Documents

- Master plan: `C:\Users\erdem\.claude\plans\gleaming-hatching-sketch.md`
- `backend/UniversiteYoklamaAPI/Resources/PHASE_11_ROLLOUT_PLAYBOOK.md`
- `backend/UniversiteYoklamaAPI/PUBLISH_NOTES.md`
- `frontend/universite-yoklama-app/PUBLISH_NOTES.md` (audit'te ilk gözden kaçtı)
- `mobile/mtu-yoklama/PUBLISH_NOTES.md` (audit'te ilk gözden kaçtı)
- `docs/PASSKEY_PRODUCTION_SETUP.md`
- `docs/plans/2026-05-11-T+6-strict-mode-tracker.md` — pending
- `docs/plans/2026-05-11-post-phase11-roadmap.md` — Q3-Q4 backlog
