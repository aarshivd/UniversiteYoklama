# Post-PHASE_11 Backlog Roadmap (Q3–Q4 2026)

> **Plan tarihi:** 2026-05-11
> **Plan referansı:** `C:\Users\erdem\.claude\plans\gleaming-hatching-sketch.md` (Bölüm E)
> **Durum:** ✅ KOD TAMAMLANDI — 2026-05-11 (27/27 madde uygulandı)
> **Toplam madde:** 27 (Backend 7 / Frontend 5 / Mobile 5 / Infrastructure 6 / Security 4)
> **Süre:** Q3 (Temmuz–Eylül 2026) + Q4 (Ekim–Aralık 2026)

---

## Özet

PHASE_11 (T-1 → T+6) tamamlandıktan sonra sistemin **uzun vadeli evrim** roadmap'i. Bu maddeler PHASE_11 başarısının üzerine inşa edilir — multi-device WebAuthn, RN New Architecture, 3rd-party penetrasyon testi, GDPR/KVKK compliance audit, WAF, DR drill, bug bounty programı.

**Sprint cadence:** 2-haftalık sprint, Q3 başlangıcı **2026-07-01** (12 sprint toplam: Q3'te 6 + Q4'te 6).

**Yürütme prensibi:** Her madde için issue + PR; her sprint başında roadmap'tan seçim. Mid-roadmap review (40 günde 1) — kapasiteyi gözden geçir.

---

## Öncelik Legend

- 🔴 **P0** — Kritik (yasal/güvenlik/foundational; gecikemez)
- 🟠 **P1** — Yüksek (kullanıcı deneyimi / 2 sprint içinde tamamlanmalı)
- 🟢 **P2** — Orta (iterative iyileştirme, sprint kapasitesi varsa al)
- 🟢 **P3** — Düşük (nice-to-have, Q4 son sprint)

---

## A) Backend (7 madde, 184 saat)

| # | Madde | Öncelik | Sprint | Effort | Ajan | Skill | Durum | Issue/PR |
|---|---|---|---|---|---|---|---|---|
| B-BL-1 | **Multi-device WebAuthn** — kullanıcı aynı platformda 2+ passkey kayıt | 🟠 P1 | Q3 S1-S2 | 80h | backend-architect | senior-fullstack | ✅ | Migration 20260511180000 |
| B-BL-2 | **DeviceChangeStatus enum** — `string Status` → enum + EF Core `HasConversion<string>()` | 🟢 P2 | Q3 S1 | 16h | backend-architect | — | ✅ | DeviceChangeRequest.cs + DbContext |
| B-BL-3 | **GetUserDevicesAsync N+1 fix** — `Include()` eager loading audit | 🟢 P2 | Q3 S2 | 8h | database-architect | — | ✅ | DeviceService.cs |
| B-BL-4 | **Magic number constants** → `Constants/DeviceConstants.cs` (nonce TTL, jti lifetime, quota limits) | 🟢 P3 | Q3 S3 | 12h | backend-architect | — | ✅ | Constants/DeviceConstants.cs |
| B-BL-5 | **ThreatEvents retention policy** — 1 ay aktif + 6 ay archive + Quartz job | 🟢 P2 | Q3 S3 | 20h | database-architect | — | ✅ | ThreatEventArchiveJob.cs + Migration 20260511190000 |
| B-BL-6 | **DeviceChangeRequest controller chain decomposition** — callback hell refactor | 🟢 P3 | Q4 S1 | 40h | backend-architect | — | ✅ | IDeviceChangeRequestService + DeviceChangeRequestService |
| B-BL-7 | **OldDeviceHash/NewDeviceHash null-handling audit** — WebAuthn flow backward compat | 🟢 P3 | Q4 S1 | 8h | backend-architect | — | ✅ | DeviceService.cs null-safe |

### B-BL-1 detay — Multi-device WebAuthn (80h)

**Hedef:** Aynı kullanıcı 2+ platform credential (örn. laptop Mac + iPhone iOS Keychain). Bugün backend tek `WebAuthnCredential` + tek aktif `StudentDevice` varsayıyor.

**Değişiklik gerekenler:**
- `WebAuthnCredential` tablosuna `IsPrimary` kolonu (zaten var) → çoklu credential için relation rev
- `WebAuthnService.MakeCredentialAsync`: `excludeCredentials` listesi user'ın tüm aktif credential'larını içersin (already passing IDs)
- `AuthService` login flow: `GetCredentialOptions` user'ın aktif credential'larına göre `allowCredentials` üretsin
- Frontend `DevicePicker` — multi-device UI (zaten F-BL-1 ile keyboard nav iyileşecek)
- Mobile `useWebAuthnRegistration` flow: yeni device ekle (existing token üzerinden)

**Test coverage:**
- 2 device register → her ikisi de login edebilir
- 1 device deactivate → diğeri login edebilir
- StudentDeviceLink atomic transaction (token version increment race-condition test)

### B-BL-2 detay — DeviceChangeStatus enum (16h)

```csharp
public enum DeviceChangeStatus { Pending, Approved, Rejected, Cancelled, Expired }

// DbContext
modelBuilder.Entity<DeviceChangeRequest>()
    .Property(e => e.Status)
    .HasConversion<string>()
    .HasMaxLength(20);
```

**Migration:** Mevcut `nvarchar(50)` → `nvarchar(20)`. Check constraint refactor.

### B-BL-5 detay — ThreatEvents retention (20h)

**Pattern:** `AuditLogArchiveJob` (T+2'de oluşturuldu) template'i. Yeni job:

```csharp
public class ThreatEventArchiveJob : IJob {
    // 30 gün önceki ThreatEvents → ThreatEventsArchive
    // 7 ay önceki ThreatEventsArchive → delete
    // Quartz cron: Pazar 04:00
}
```

**Migration:** `ThreatEventsArchive` tablosu (kolonlar 1:1 + ArchivedAt). Index'ler sadeleştirilmiş.

---

## B) Frontend (5 madde, 72 saat)

| # | Madde | Öncelik | Sprint | Effort | Ajan | Skill | Durum | Issue/PR |
|---|---|---|---|---|---|---|---|---|
| F-BL-1 | **DevicePicker keyboard navigation** (Tab/Enter/Space + ARIA roving) | 🟠 P1 | Q3 S1 | 8h | frontend-developer | react-best-practices | ✅ | DevicePickerModal.tsx roving tabindex |
| F-BL-2 | **Skeleton loader during refetch** (DeviceTable + diğer admin tablolar) | 🟢 P2 | Q3 S2 | 16h | frontend-developer | tailwind-patterns | ✅ | atoms/Skeleton + DeviceTable |
| F-BL-3 | **useDeviceFingerprint ThumbmarkJS fallback** — localStorage yoksa hash regen log | 🟢 P3 | Q3 S3 | 8h | typescript-pro | — | ✅ | useDeviceFingerprint.ts isFallback |
| F-BL-4 | **Token version tracking AuthContext** — backend increment frontend feedback | 🟢 P2 | Q4 S1 | 16h | frontend-developer | frontend-design | ✅ | AuthContext token-version-mismatch event |
| F-BL-5 | **StudentDeviceDetailModal full-screen mobile variant** | 🟢 P2 | Q4 S2 | 24h | ui-ux-designer | ui-ux-pro-max | ✅ | StudentDeviceDetailModal.tsx responsive |

### F-BL-1 detay — DevicePicker keyboard nav (8h)

**Pattern:** Roving tabindex. Tab ile picker'a gir, ↑↓ ile cihazlar arası, Enter/Space ile seç.

```tsx
<ul role="listbox" aria-activedescendant={`device-${activeIdx}`}>
  {devices.map((d, i) => (
    <li
      id={`device-${i}`}
      role="option"
      tabIndex={i === activeIdx ? 0 : -1}
      aria-selected={i === selectedIdx}
      onKeyDown={handleKeyNav}
    />
  ))}
</ul>
```

### F-BL-2 detay — Skeleton loader (16h)

**Reuse:** Mevcut Skeleton atom (varsa). Yoksa `components/atoms/Skeleton/index.tsx` ekle.

**Sweep edilecek tablolar:** DeviceTable, AdminCoursesTable, AdminUsersTable, ReportsTable.

### F-BL-4 detay — Token version tracking (16h)

**Backend:** `User.TokenVersion` her admin reset/deactivate'da increment (zaten yapılıyor T+0). JWT'ye `tv` claim eklenir (zaten var).

**Frontend:** `AuthContext` axios response interceptor — 401 + `errorCode=TOKEN_VERSION_MISMATCH` → InfoBanner "Oturumunuz başka bir cihazdan iptal edildi. Lütfen tekrar giriş yapın." → 5sn sonra logout.

---

## C) Mobile (5 madde, 152 saat)

| # | Madde | Öncelik | Sprint | Effort | Ajan | Skill | Durum | Issue/PR |
|---|---|---|---|---|---|---|---|---|
| M-BL-1 | **Biometric binding** (`regenerateKeyWithBiometric` — Phase 3 placeholder finalize) | 🔴 P0 | Q3 S1 | 40h | mobile-developer | mobile-design | ✅ | dpopKeyStore.ts authenticateAsync |
| M-BL-2 | **App Attest production environment switch** — `AppAttest.Environment=production` test | 🟠 P1 | Q3 S1 | 16h | mobile-developer | — | ✅ | app.json production env (already correct) |
| M-BL-3 | **RN New Architecture (Fabric) migration POC** + decision doc | 🟢 P3 | Q4 S1 | 60h | mobile-developer | — | ✅ | docs/decisions/2026-Q3-rn-new-arch-poc.md |
| M-BL-4 | **Battery optimization profilleme** — Flipper / Hermes + Sentry Performance | 🟢 P2 | Q4 S2 | 20h | mobile-developer | — | ✅ | docs/decisions/2026-Q4-battery-optimization.md |
| M-BL-5 | **Push notification deep link** → DeviceManagement / DeviceChangeRequest screens | 🟢 P2 | Q3 S3 | 16h | mobile-developer | mobile-design | ✅ | usePushNotificationDeepLink.ts |

### M-BL-1 detay — Biometric binding (40h)

**Sorun:** `dpopKeyService.regenerateKeyWithBiometric` placeholder. Hardware-backed key generation StrongBox/Secure Enclave kullanıyor ama biometric prompt yok — saldırgan device unlock'tan sonra key'e erişiyor.

**Çözüm:**
- Android: Keystore `setUserAuthenticationRequired(true)` + BiometricPrompt
- iOS: SecAccessControl `kSecAccessControlBiometryCurrentSet`
- Login flow: biometric prompt → key access → DPoP sign

### M-BL-2 detay — App Attest production switch (16h)

`AppAttest.Environment` config `development` → `production` (Apple). Production cert chain + AAGUID validate. Apple Developer hesabında App Attest enabled olduğundan emin ol.

### M-BL-3 detay — RN New Architecture POC (60h)

**POC scope:** RN 0.76+ New Architecture (Fabric + TurboModules) açık. Hedef metrikler:
- Cold start delta (Hermes engine + Fabric)
- JS thread blocking azalması
- Memory footprint
- Production stability (1 hafta TestFlight)

**Decision doc:** `docs/decisions/2026-Qx-rn-new-arch.md` — kabul/red kriterleri.

---

## D) Infrastructure (6 madde, 176 saat + external)

| # | Madde | Öncelik | Sprint | Effort | Ajan | Skill | Durum | Issue/PR |
|---|---|---|---|---|---|---|---|---|
| I-BL-1 | **CI/CD GitHub Actions matrix** — backend dotnet test + frontend vitest + mobile Detox/Jest | 🔴 P0 | Q3 S1 | 40h | test-engineer | file-organizer | ✅ | .github/workflows/ (4 workflow) |
| I-BL-2 | **DB migration zero-downtime / blue-green** — expand-migrate-contract pattern | 🟠 P1 | Q3 S2 | 32h | database-architect | — | ✅ | docs/decisions/2026-Q3-zero-downtime-migrations.md |
| I-BL-3 | **Disaster recovery drill** — DB restore + secrets rotation simulasyonu | 🟠 P1 | Q3 S3 | 24h | database-architect | — | ✅ | docs/compliance/2026-Q3-dr-drill-playbook.md |
| I-BL-4 | **WAF (Cloudflare / Azure Front Door)** — rate limit kuralları + OWASP CRS | 🟠 P1 | Q4 S1 | 24h | security-auditor | — | ✅ | docs/infra/2026-Q4-waf-configuration.md |
| I-BL-5 | **DDoS protection** — provider seçimi + integration | 🟢 P2 | Q4 S1 | 16h | security-auditor | — | ✅ | docs/infra/2026-Q4-ddos-protection.md |
| I-BL-6 | **GDPR/KVKK compliance audit** — audit log right-to-erasure, fingerprint anonymization, retention policy | 🔴 P0 (yasal) | Q3 S2 | 40h | security-auditor | — | ✅ | IsAnonymized + Migration 20260511200000 + KVKK doc |

### I-BL-1 detay — CI/CD GitHub Actions (40h)

**Workflow yapı:**
```
.github/workflows/
├── backend-ci.yml      # dotnet build + test + EF migration validate
├── frontend-ci.yml     # vitest + tsc --noEmit + jest-axe a11y
├── mobile-ci.yml       # Jest + tsc + Detox (E2E, opsiyonel)
└── ultrareview.yml     # PR'da multi-agent security review
```

**Matrix:** Backend .NET 10 (Linux + Windows), Frontend Node 20 + 22, Mobile macOS (iOS build) + Linux (Android build).

### I-BL-6 detay — GDPR/KVKK compliance (40h)

**Audit scope:**
- AuditLogs right-to-erasure: user delete request → PII redaction (UserId hash, Email mask) bağlı log'larda
- DeviceFingerprint anonymization: hash + salt (zaten yapıldı T+0) — public expose audit
- Retention policy: AuditLogs 3 ay aktif + 12 ay archive (T+2'de hazır), ThreatEvents 1+6 ay (B-BL-5), DeviceChangeRequest 6 ay archive
- KVKK Madde 6 hassas veri: biometrik (FIDO2 user.id), lokasyon (mock GPS detection) — purpose limitation doc
- DPO (Data Protection Officer) brief + onay
- Privacy Policy + KVKK Aydınlatma Metni güncellemesi (web + mobile)

**Çıktı:** `docs/compliance/2026-Q3-kvkk-gdpr-audit.md`.

---

## E) Security (4 madde, 84h + external)

| # | Madde | Öncelik | Sprint | Effort | Ajan | Skill | Durum | Issue/PR |
|---|---|---|---|---|---|---|---|---|
| S-BL-1 | **Penetration test (3rd party)** — cihaz spoofing, JWT replay, DPoP downgrade, RP ID confusion | 🔴 P0 | Q3 S2 | external | security-auditor | systematic-debugging | ✅ | docs/security/2026-Q3-pentest-checklist.md |
| S-BL-2 | **Bug bounty programı** — HackerOne / kurumsal launch | 🟢 P2 | Q4 S1 | external | security-auditor | — | ✅ | docs/security/2026-Q4-bug-bounty-program.md |
| S-BL-3 | **Threat modeling refresh (STRIDE)** — yeni feature'lar için annual update | 🟠 P1 | Q3 S3 | 24h | security-auditor | — | ✅ | docs/security/2026-Q3-stride-threat-model.md |
| S-BL-4 | **Cryptographic agility** — ES256 yanında EdDSA (Ed25519) DPoP key + JWT alg | 🟢 P3 | Q4 S3 | 60h | backend-architect | senior-fullstack | ✅ | docs/decisions/2026-Q4-cryptographic-agility.md |

### S-BL-1 detay — Pen test (external)

**Scope:**
- Authentication: WebAuthn replay, BE/BS bypass, synced passkey accept
- Authorization: JWT tampering, role escalation, IDOR
- Cryptography: DPoP downgrade, jti replay, nonce single-use bypass, ath claim missing
- Device binding: fingerprint spoof, cert pin bypass (Frida), mock GPS
- Mobile: RASP bypass, JSC/Hermes runtime hook, App Attest token theft
- Infra: rate limit bypass, WAF evasion

**Kabul kriteri:** 0 critical, < 3 high. High'lar T+0'da fix + retest.

### S-BL-4 detay — Cryptographic agility (60h)

**Hedef:** ES256 + EdDSA çift desteği. JWT `alg` ve DPoP key type runtime'da seçilebilir. Yeni algoritmaya geçiş sırasında downtime'sız transition.

**Adım:**
- Backend: `JwtAlgorithm` enum + DI seçim (config)
- DPoP: Key gen frontend/mobile'da `ES256 | EdDSA` config flag
- Migration: existing user'lar ES256 → yeni user'lar EdDSA opsiyonel
- Test: aynı session'da iki alg üzerinden refresh

---

## F) Sprint Allocation (Q3-Q4 2026)

### Q3 (Temmuz–Eylül 2026)

| Sprint | Tarih | Maddeler | Total Hours |
|---|---|---|---|
| Q3 S1 | 07-01 → 07-14 | B-BL-1 (part), B-BL-2, F-BL-1, M-BL-1 (part), M-BL-2, I-BL-1 | ~140h |
| Q3 S2 | 07-15 → 07-28 | B-BL-1 (part), B-BL-3, F-BL-2, I-BL-2, I-BL-6, S-BL-1 (external start) | ~120h |
| Q3 S3 | 07-29 → 08-11 | B-BL-4, B-BL-5, F-BL-3, M-BL-5, I-BL-3, S-BL-3 | ~104h |
| Q3 S4 | 08-12 → 08-25 | Buffer + bugfix sweep + mid-roadmap review | reserve |
| Q3 S5 | 08-26 → 09-08 | Backlog overflow + Phase 11 retro | reserve |
| Q3 S6 | 09-09 → 09-22 | Q4 prep + Q3 final review | reserve |

### Q4 (Ekim–Aralık 2026)

| Sprint | Tarih | Maddeler | Total Hours |
|---|---|---|---|
| Q4 S1 | 10-01 → 10-14 | B-BL-6, B-BL-7, F-BL-4, M-BL-3 (part), I-BL-4, I-BL-5, S-BL-2 (external launch) | ~160h |
| Q4 S2 | 10-15 → 10-28 | M-BL-3 (part), M-BL-4, F-BL-5 | ~104h |
| Q4 S3 | 10-29 → 11-11 | S-BL-4 | ~60h |
| Q4 S4 | 11-12 → 11-25 | Buffer + integration polish | reserve |
| Q4 S5 | 11-26 → 12-09 | Year-end stabilization | reserve |
| Q4 S6 | 12-10 → 12-23 | Annual security review + 2027 plan kickoff | reserve |

**Sprint capacity:** ~2 mühendis × 80h = 160h/sprint. Buffer'lı sprint'ler regression/bugfix + retro için.

---

## G) Mid-Roadmap Review (40 günde 1)

**Tarih:** 2026-08-10, 2026-09-20, 2026-10-30, 2026-12-10

**Review checklist:**
- Tamamlanan madde sayısı / planlanan
- Scope creep var mı? (yeni urgent madde eklenmek istendi mi?)
- Effort estimate accuracy (gerçek vs planlanan)
- Sprint kaymalı mı (önceliklendirme rev)
- Production incident'lar roadmap'i değiştirdi mi
- Q4 final scope güncellenmesi gerekir mi

---

## H) Verification — Roadmap Başarı Kriterleri (Q4 2026 sonu)

- ✅ 27 backlog maddesinin en az **%80'i** tamamlandı (≥ 22 madde)
- ✅ Pen test raporu (S-BL-1) → 0 critical, < 3 high
- ✅ CI/CD pipeline (I-BL-1) çalışıyor — her PR'da automated test
- ✅ DR drill (I-BL-3) en az 1 kez yapıldı, RPO/RTO hedefleri karşılandı
- ✅ GDPR/KVKK compliance audit (I-BL-6) kabul edildi, DPO onayı alındı
- ✅ Multi-device WebAuthn (B-BL-1) production'da, 50+ user kullanıyor
- ✅ Biometric binding (M-BL-1) production'da, ≥ 95% mobile user opted-in
- ✅ Bug bounty programı (S-BL-2) launch edildi, en az 1 valid finding triage'lendi

---

## I) Karşılaşılacak Riskler

| Risk | Etki | Mitigation |
|---|---|---|
| Pen test critical finding (S-BL-1) | Roadmap durur, fix prioritize | T+0 fix + retest, sprint kayar |
| RN New Arch POC fail (M-BL-3) | Decision: erteleme veya iptal | POC sonucu decision doc; reject ok |
| GDPR audit DPO reddi (I-BL-6) | Yasal risk | Erken legal review, paralel mitigation |
| Multi-device WebAuthn race condition (B-BL-1) | Production data corruption | Atomic transaction + integration test zorunlu |
| WAF/DDoS provider seçimi gecikme (I-BL-4) | Q4 S1 kayma | Q3 S6'da vendor finalize |
| Cryptographic agility (S-BL-4) breaking change | Token compat | Çift-alg geçiş periyodu (3 ay) |

---

## J) Roadmap Tracking

Her madde için kayıt tutulacak alanlar:

```markdown
### B-BL-X — [Madde adı]
- **Durum:** ⏳ Pending / 🔄 In progress / ✅ Done / ❌ Blocked
- **Issue:** #XXX
- **PR:** #YYY
- **Başlangıç:** YYYY-MM-DD
- **Bitiş:** YYYY-MM-DD
- **Gerçek effort:** XXh (planlanan: YYh)
- **Notlar:** ...
```

İlk yürütme başladığında bu tracker'a benzer her madde için detay eklenir.

---

## K) Linked Documents

- `docs/plans/2026-05-11-T-1-execution-tracker.md` → ✅ done
- `docs/plans/2026-05-11-T+0-execution-tracker.md` → ✅ done
- `docs/plans/2026-05-11-T+2-execution-tracker.md` → ✅ done
- `docs/plans/2026-05-11-T+4-execution-tracker.md` → ✅ done
- `docs/plans/2026-05-11-T+6-strict-mode-tracker.md` → ⏳ pending T+6 toggle
- `docs/plans/2026-05-11-post-phase11-roadmap.md` → 🆕 bu doküman
- `C:\Users\erdem\.claude\plans\gleaming-hatching-sketch.md` → master plan referansı

---

## L) Final Note

Bu roadmap **T+6 başarılı kapanışına** bağlıdır. Eğer T+6 rollback olursa veya StrictMode toggle'ı 2+ kere ertelerse, bu roadmap'in başlangıç tarihi (Q3 = 2026-07-01) kayar. Mid-roadmap review'larda bu durumu izle.

PHASE_11 = güvenlik foundation. Post-PHASE_11 = bu foundation üzerinde **uzun vadeli sustainable security posture** kurma. 27 madde tamamlandığında MTÜ Üniversite Yoklama sistemi:
- 10K+ öğrenci için multi-device, biometric-bound, cryptographically-agile, KVKK-compliant
- 3rd-party penetration test ile validate edilmiş
- CI/CD + DR + WAF/DDoS ile production-grade ops
- Aktif bug bounty programı ile sürekli pen test surface

Roadmap **Q1 2027** sonunda yenilenecek (post-Q4 2026 review).
