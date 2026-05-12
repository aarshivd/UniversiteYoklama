# Cihaz Kontrol Yapısı — Tam Kapasite Yükseltme Implementasyon Planı

> **Tarih:** 2026-05-08
> **Mevcut Skor:** 7.4/10 → **Hedef:** 9.7/10
> **Tahmini Süre:** Faz 1 (1-2 hafta) → Faz 2 (3-4 hafta) → Faz 3 (3+ ay)

---

## Goal

Projenin DPoP + WebAuthn + Hardware Attestation + Risk Scoring tabanlı cihaz kontrol altyapısını **best-in-class zero-trust** seviyesine taşımak. 3 kritik açığı (mobile certificate pinning, web token refresh, web push registration) production öncesi kapatmak; 8 yüksek öncelikli zafiyeti operasyonel mükemmellik düzeyine çıkarmak; 6 orta öncelik temizliğini bundle/perf optimizasyonu ile tamamlamak.

## Architecture

**Mevcut katmanlar:** Backend (.NET 10 + Fido2 v4 + DPoP middleware) → Web (React + jose + IndexedDB ES256 + ThumbmarkJS) → Mobile (Expo + native Hardware DPoP module + freeRASP + react-native-passkey).
**Hedef davranış:** Her cihaz hardware-backed key + valid attestation + canlı RASP verdict + step-up biometric ile birlikte kullanılacak; cross-device push notification "Sen misin?" doğrulaması aktif olacak; certificate pinning ile MITM riski sıfır olacak.

## Tech Stack

- **Backend:** .NET 10, EF Core 10, SQL Server, SignalR, Redis (DPoP replay store), Quartz (scheduled jobs), FirebaseAdmin (App Check + FCM)
- **Web:** React 18 + Vite + TypeScript, jose 6, ThumbmarkJS, axios, TanStack Query, @microsoft/signalr
- **Mobile:** React Native (Expo SDK 55), Zustand + MMKV, react-native-keychain, react-native-passkey, freerasp-react-native, custom expo-hardware-dpop module

---

## Eklenmesi/Kaldırılması Gereken Paketler

### Eklenecek
| Paket | Sürüm | Katman | Açık No |
|---|---|---|---|
| `react-native-ssl-pinning` | ^1.6.x | Mobile | K1 |
| `@simplewebauthn/browser` | ^11.x | Web | O6 |
| `firebase` + `firebase/messaging` | ^11.x | Web | K4 |
| `idb` | ^8.x (opsiyonel) | Web | O1 |

### Kaldırılacak
| Paket | Sebep | Yerine |
|---|---|---|
| `crypto-js` | `expo-crypto` ile %95 overlap | `expo-crypto` |
| Manuel WebAuthn binary helpers (~150 satır) | `@simplewebauthn/browser` daha güvenli | (üstte) |

### Backend (yeni servis ve job)
- `IRefreshTokenService` + `RefreshToken` entity
- `IThreatEventService` + `/api/security/threat-report` action
- `CertificateRotationJob` (Quartz)
- `DeviceHub` (SignalR)

---

## FAZ 1 — KRİTİK GÜVENLİK (1-2 hafta)

> **Sıralama:** Backend refresh token (1.2) ↔ Mobile cert pinning (1.1) **paralel çalıştırılabilir**. iOS attestation (1.3) ve web push (1.4) sıralı yapılır.

### Task 1.1 — Mobile Certificate Pinning (K1)

**Hedef:** Production API trafiğini sertifika SPKI hash'i ile kilitle. MITM saldırısı sıfır olacak.

**Files:**
- Create: `mobile/mtu-yoklama/src/services/api/sslPinning.ts`
- Create: `mobile/mtu-yoklama/android/app/src/main/assets/certs/api-prod.cer`
- Create: `mobile/mtu-yoklama/android/app/src/main/assets/certs/api-prod-backup.cer`
- Create: `mobile/mtu-yoklama/ios/MtuYoklama/Resources/api-prod.cer` (ve backup)
- Modify: `mobile/mtu-yoklama/src/services/api/apiClient.ts`
- Modify: `mobile/mtu-yoklama/app.json` (assetBundlePatterns)
- Modify: `mobile/mtu-yoklama/package.json` (yeni dep)

**Step 1: Paketi kur**
```bash
cd mobile/mtu-yoklama
npm install react-native-ssl-pinning
npx pod-install
```
Beklenen: `react-native-ssl-pinning` package.json'da, iOS pod yüklendi.

**Step 2: Sertifikaları indir ve assetlere ekle**
```bash
echo | openssl s_client -servername yoklama.ozal.edu.tr -connect yoklama.ozal.edu.tr:443 2>/dev/null | openssl x509 -outform DER > android/app/src/main/assets/certs/api-prod.cer
```
Backup için staging sertifikası veya 2. CA da aynı yöntemle indirilir. iOS bundle'ına Resources klasörüne kopyalanır.

**Step 3: SSL pinning servis layer**
`src/services/api/sslPinning.ts` oluştur:
```ts
import { fetch as pinnedFetch } from 'react-native-ssl-pinning';
import { Platform } from 'react-native';

const PROD_CERTS = ['api-prod', 'api-prod-backup'];
const isProd = !__DEV__;

interface PinnedRequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: string;
  timeoutInterval?: number;
}

export async function pinnedRequest(url: string, options: PinnedRequestOptions): Promise<Response> {
  if (!isProd) {
    return globalThis.fetch(url, options as RequestInit);
  }

  const result = await pinnedFetch(url, {
    method: options.method,
    headers: options.headers ?? {},
    body: options.body,
    timeoutInterval: options.timeoutInterval ?? 30,
    sslPinning: { certs: PROD_CERTS },
  });

  return new Response(result.bodyString, {
    status: result.status,
    headers: result.headers as Record<string, string>,
  });
}
```

**Step 4: apiClient.ts'i pinned wrapper'a bağla**
Mevcut axios adapter'ını custom adapter ile değiştir:
```ts
import axios from 'axios';
import { pinnedRequest } from './sslPinning';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  adapter: async (config) => {
    try {
      const url = `${config.baseURL ?? ''}${config.url ?? ''}`;
      const result = await pinnedRequest(url, {
        method: config.method?.toUpperCase() as any,
        headers: { ...(config.headers as any) },
        body: typeof config.data === 'string' ? config.data : JSON.stringify(config.data),
      });
      const data = await result.json().catch(() => null);
      return { data, status: result.status, statusText: '', headers: {}, config, request: null };
    } catch (err: any) {
      throw new axios.AxiosError(err.message ?? 'SSL pin failure', 'ERR_SSL_PINNING', config, null);
    }
  },
});
```

**Step 5: app.json assetBundle güncelle**
```json
"assetBundlePatterns": ["assets/**/*", "android/app/src/main/assets/certs/**/*"]
```

**Step 6: Test**
- Local Burp Suite proxy ile MITM denemesi → request `ERR_SSL_PINNING` ile reddedilmeli (production build).
- DEV mode'da pin bypass çalışmalı (lokal backend testleri için).
- Geçerli sertifika ile production endpoint normal çalışmalı.

**Step 7: Commit**
```bash
git add mobile/mtu-yoklama/{package.json,package-lock.json,app.json,src/services/api/sslPinning.ts,src/services/api/apiClient.ts}
git add mobile/mtu-yoklama/android/app/src/main/assets/certs/
git add mobile/mtu-yoklama/ios/MtuYoklama/Resources/api-prod.cer mobile/mtu-yoklama/ios/MtuYoklama/Resources/api-prod-backup.cer
git commit -m "feat(mobile): add SSL public key pinning with backup cert rotation support"
```

**Agent:** `mobile-developer`, `security-auditor` (threat model review)

---

### Task 1.2 — Web Token Refresh (K2)

**Hedef:** Access token expire olduğunda kullanıcıyı sessizce devam ettir. Refresh token rotation + family detection ile replay saldırısı engelle.

**Files:**
- Create: `backend/UniversiteYoklamaAPI/Models/RefreshToken.cs`
- Create: `backend/UniversiteYoklamaAPI/Services/IRefreshTokenService.cs`
- Create: `backend/UniversiteYoklamaAPI/Services/RefreshTokenService.cs`
- Create: `backend/UniversiteYoklamaAPI/Migrations/<timestamp>_AddRefreshTokens.cs`
- Modify: `backend/UniversiteYoklamaAPI/Data/ApplicationDbContext.cs` (DbSet + index)
- Modify: `backend/UniversiteYoklamaAPI/Controllers/AuthController.cs` (refresh endpoint)
- Modify: `backend/UniversiteYoklamaAPI/DTOs/AuthDTOs.cs`
- Modify: `backend/UniversiteYoklamaAPI/Services/AuthService.cs` (login → refresh emit)
- Modify: `frontend/universite-yoklama-app/src/services/api/apiClient.ts` (401 retry)
- Modify: `frontend/universite-yoklama-app/src/contexts/AuthContext.tsx` (refresh restore)
- Modify: `frontend/universite-yoklama-app/src/services/api/authApi.ts` (refresh call)

**Step 1: RefreshToken entity**
```csharp
public class RefreshToken
{
    [Key]
    public int Id { get; set; }
    [Required, StringLength(64)]
    public required string TokenHash { get; set; }
    [Required]
    public Guid FamilyId { get; set; }
    public int UserId { get; set; }
    public required string DPoPThumbprint { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UsedAt { get; set; }
    public DateTime? RevokedAt { get; set; }
    public int? ReplacedByTokenId { get; set; }
    public bool ReuseDetected { get; set; }
    public string? CreatedFromIp { get; set; }
    public virtual User? User { get; set; }
}
```

**Step 2: DbContext + index**
```csharp
public DbSet<RefreshToken> RefreshTokens { get; set; }

modelBuilder.Entity<RefreshToken>(b => {
    b.HasIndex(r => r.TokenHash).IsUnique();
    b.HasIndex(r => new { r.UserId, r.FamilyId });
    b.HasIndex(r => r.ExpiresAt);
    b.HasOne(r => r.User).WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
});
```

**Step 3: Migration**
```bash
cd backend/UniversiteYoklamaAPI
dotnet ef migrations add AddRefreshTokens
dotnet ef database update
```

**Step 4: IRefreshTokenService**
```csharp
public interface IRefreshTokenService
{
    Task<(string token, Guid family)> IssueAsync(int userId, string dpopThumbprint, string? ip);
    Task<RefreshTokenValidationResult> ValidateAndRotateAsync(string token, string dpopThumbprint, string? ip);
    Task RevokeFamilyAsync(Guid familyId, string reason);
    Task CleanupExpiredAsync();
}
```
Implementation:
- `IssueAsync`: 64-byte cryptographically random token, SHA256 hash store, 7 gün expiry, yeni FamilyId.
- `ValidateAndRotateAsync`: token bul → expired/revoked check → DPoP thumbprint match → eski token used+replaced işaretle → yeni token issue (aynı family) → varsa reuse detected ise tüm family revoke.
- Family revocation: aynı family'deki tüm refresh tokenları revoke + User TokenVersion increment.

**Step 5: AuthController refresh endpoint**
```csharp
[HttpPost("refresh")]
[AllowAnonymous]
public async Task<ActionResult<ApiResponseDto<TokenResponseDto>>> Refresh()
{
    if (!Request.Cookies.TryGetValue("rt", out var rt) || string.IsNullOrEmpty(rt))
        return Unauthorized(ApiResponseDto<TokenResponseDto>.ErrorResult("Refresh token yok."));

    var dpopJkt = HttpContext.Items["DPoPThumbprint"]?.ToString();
    if (string.IsNullOrEmpty(dpopJkt))
        return Unauthorized(ApiResponseDto<TokenResponseDto>.ErrorResult("DPoP proof zorunlu."));

    var result = await _refreshTokenService.ValidateAndRotateAsync(rt, dpopJkt, GetClientIp());
    if (!result.IsValid) return Unauthorized(ApiResponseDto<TokenResponseDto>.ErrorResult(result.Error ?? "Refresh reddedildi."));

    var newAccessToken = _authService.GenerateJwtToken(result.User!, result.User!.DeviceHash, dpopJkt);
    SetRefreshCookie(result.NewToken!);

    return Ok(ApiResponseDto<TokenResponseDto>.SuccessResult(new TokenResponseDto
    {
        AccessToken = newAccessToken,
        ExpiresIn = 900,
    }));
}

private void SetRefreshCookie(string token)
{
    Response.Cookies.Append("rt", token, new CookieOptions
    {
        HttpOnly = true,
        Secure = !_env.IsDevelopment(),
        SameSite = SameSiteMode.Strict,
        Path = "/api/auth/refresh",
        Expires = DateTimeOffset.UtcNow.AddDays(7),
    });
}
```

**Step 6: Login akışı refresh emit**
`AuthService.LoginAsync` içinde başarılı login sonrası:
```csharp
var (refreshToken, _) = await _refreshTokenService.IssueAsync(user.Id, dpopJkt, ip);
SetRefreshCookie(refreshToken);
```

**Step 7: Frontend interceptor 401 retry**
`frontend/.../src/services/api/apiClient.ts` response interceptor:
```ts
let isRefreshing = false;
let pendingQueue: Array<(t: string | null) => void> = [];

apiClient.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retried) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          pendingQueue.push((token) => {
            if (token) {
              original.headers.Authorization = `DPoP ${token}`;
              resolve(apiClient(original));
            } else {
              resolve(Promise.reject(error));
            }
          });
        });
      }

      original._retried = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, null, { withCredentials: true });
        const newToken = data.data.accessToken;
        sessionStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, newToken);
        pendingQueue.forEach((cb) => cb(newToken));
        pendingQueue = [];
        original.headers.Authorization = `DPoP ${newToken}`;
        return apiClient(original);
      } catch (refreshErr) {
        pendingQueue.forEach((cb) => cb(null));
        pendingQueue = [];
        sessionStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        window.dispatchEvent(new CustomEvent('auth:logout'));
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);
```

**Step 8: AuthContext refresh restore on boot**
Boot sırasında token yoksa refresh dene:
```ts
useEffect(() => {
  if (!sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)) {
    authApi.tryRefresh().catch(() => { /* non-fatal */ });
  }
}, []);
```

**Step 9: CORS — refresh cookie credentials**
`Program.cs` CORS policy:
```csharp
policy.WithOrigins(allowedOrigins)
    .AllowAnyHeader()
    .AllowAnyMethod()
    .AllowCredentials();
```
Web `apiClient.ts`: `withCredentials: true` zaten var ya da `axios.defaults.withCredentials = true`.

**Step 10: Cleanup background job**
`Quartz` scheduled job: `RefreshTokenCleanupJob` her 6 saatte expired tokenları sil.

**Step 11: Test**
- Login → access token 900s → 16 dk idle bekle → herhangi bir API call → 401 → otomatik refresh → işlem devam eder.
- Refresh token reuse simülasyonu: aynı token 2x gönder → 2.'sinde family revoke → User.TokenVersion incrementlenmeli, kullanıcı logout olmalı.
- Network tab'de Cookie `rt` HttpOnly + Secure + SameSite=Strict.

**Step 12: Commit (2 ayrı commit)**
```bash
cd backend/UniversiteYoklamaAPI
git add Models/RefreshToken.cs Services/IRefreshTokenService.cs Services/RefreshTokenService.cs Migrations/*RefreshTokens* Data/ApplicationDbContext.cs Controllers/AuthController.cs Services/AuthService.cs DTOs/AuthDTOs.cs
git commit -m "feat(backend): refresh token rotation with family-based replay detection"

cd ../../frontend/universite-yoklama-app
git add src/services/api/apiClient.ts src/services/api/authApi.ts src/contexts/AuthContext.tsx
git commit -m "feat(web): silent token refresh via httpOnly cookie + DPoP-bound rotation"
```

**Agent:** `backend-architect`, `frontend-developer`

---

### Task 1.3 — iOS Hardware Attestation (K3)

**Hedef:** iOS App Attest CBOR çıktısını backend'in `validateIosAsync` ile uyumlu üretmek.

**Files:**
- Modify: `mobile/mtu-yoklama/modules/expo-hardware-dpop/ios/ExpoHardwareDPoPModule.swift`
- Modify: `mobile/mtu-yoklama/modules/expo-hardware-dpop/ios/Project.swift` (DCAppAttestService import)
- Modify: `mobile/mtu-yoklama/modules/expo-hardware-dpop/src/index.ts` (TS interface)
- Modify: `mobile/mtu-yoklama/src/services/api/devicesApi.ts` (iOS challenge → attest çağrı)

**Step 1: Swift implementation**
```swift
import DeviceCheck
import ExpoModulesCore

public class ExpoHardwareDPoPModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ExpoHardwareDPoP")

    AsyncFunction("attestKey") { (challenge: String, promise: Promise) in
      let attestService = DCAppAttestService.shared
      guard attestService.isSupported else {
        promise.reject("UNSUPPORTED", "App Attest desteklenmiyor (iOS 14+ gerekli).")
        return
      }

      attestService.generateKey { keyId, error in
        if let error = error {
          promise.reject("KEY_GEN_FAILED", error.localizedDescription)
          return
        }
        guard let keyId = keyId else {
          promise.reject("KEY_GEN_FAILED", "Key ID alınamadı.")
          return
        }

        guard let challengeData = Data(base64Encoded: challenge) else {
          promise.reject("BAD_CHALLENGE", "Challenge base64 değil.")
          return
        }
        let hash = Data(SHA256.hash(data: challengeData))

        attestService.attestKey(keyId, clientDataHash: hash) { attestationCBOR, attestErr in
          if let attestErr = attestErr {
            promise.reject("ATTEST_FAILED", attestErr.localizedDescription)
            return
          }
          guard let cbor = attestationCBOR else {
            promise.reject("ATTEST_FAILED", "CBOR boş.")
            return
          }
          promise.resolve([
            "format": "ios-appattest",
            "keyId": keyId,
            "payload": cbor.base64EncodedString(),
            "challenge": challenge,
          ])
        }
      }
    }
  }
}
```

**Step 2: TypeScript interface**
```ts
export interface AttestationResult {
  format: 'android-x509' | 'ios-appattest';
  payload: string;
  keyId?: string;
  challenge: string;
}

export interface ExpoHardwareDPoPModule {
  attestKey(challenge: string): Promise<AttestationResult>;
}
```

**Step 3: devicesApi.bindDevice akışı**
```ts
const challenge = await api.getAttestationChallenge(tempToken);
const attestation = await ExpoHardwareDPoP.attestKey(challenge);
await api.bindDevice(tempToken, {
  attestationFormat: attestation.format,
  attestationPayload: attestation.payload,
  attestationKeyId: attestation.keyId,
  attestationChallenge: attestation.challenge,
});
```

**Step 4: Backend validateIosAsync doğrulama**
Manuel test: iOS 14+ test cihazında binding flow → backend log → "iOS App Attest validated, securityLevel=secure_enclave".

**Step 5: Build ve test**
```bash
cd mobile/mtu-yoklama
eas build --platform ios --profile preview
```
Beklenen: build başarılı, iOS test cihazında binding flow → backend `StudentDevice.SecurityLevel="secure_enclave"`, `IsHardwareBacked=true`.

**Step 6: Commit**
```bash
git add modules/expo-hardware-dpop/ios/ modules/expo-hardware-dpop/src/index.ts src/services/api/devicesApi.ts
git commit -m "feat(mobile): complete iOS App Attest CBOR export for hardware attestation"
```

**Agent:** `mobile-developer`

---

### Task 1.4 — Web Push Registration (K4)

**Hedef:** Cross-device "Sen misin?" akışı için web client'lar FCM Web SDK ile push token register etsin.

**Files:**
- Create: `frontend/universite-yoklama-app/public/firebase-messaging-sw.js`
- Create: `frontend/universite-yoklama-app/src/services/firebase.ts`
- Create: `frontend/universite-yoklama-app/src/hooks/usePushNotifications.ts`
- Modify: `frontend/universite-yoklama-app/src/contexts/AuthContext.tsx` (login sonrası prompt)
- Modify: `frontend/universite-yoklama-app/.env.example` (VAPID key)
- Modify: `frontend/universite-yoklama-app/package.json` (firebase dep)

**Step 1: Paketi kur**
```bash
cd frontend/universite-yoklama-app
npm install firebase
```

**Step 2: Firebase initialize**
`src/services/firebase.ts`:
```ts
import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

export async function getMessagingInstance() {
  if (!(await isSupported())) return null;
  return getMessaging(app);
}

export async function getPushToken(): Promise<string | null> {
  const messaging = await getMessagingInstance();
  if (!messaging) return null;
  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
  return await getToken(messaging, {
    vapidKey: import.meta.env.VITE_FCM_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
}

export async function onForegroundMessage(handler: (payload: any) => void) {
  const messaging = await getMessagingInstance();
  if (messaging) onMessage(messaging, handler);
}
```

**Step 3: Service worker**
`public/firebase-messaging-sw.js`:
```js
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: '<INJECT_AT_BUILD>',
  authDomain: '<INJECT>',
  projectId: '<INJECT>',
  messagingSenderId: '<INJECT>',
  appId: '<INJECT>',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const { title, body, icon } = payload.notification ?? {};
  self.registration.showNotification(title ?? 'MTÜ Yoklama', {
    body,
    icon: icon ?? '/icon-192.png',
    badge: '/badge-72.png',
    data: payload.data,
  });
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url ?? '/';
  e.waitUntil(clients.openWindow(url));
});
```
**Not:** `<INJECT>` placeholder'ları Vite plugin ile build-time injection veya manuel string replace ile doldurulur.

**Step 4: Hook**
`src/hooks/usePushNotifications.ts`:
```ts
import { useEffect, useState } from 'react';
import { getPushToken, onForegroundMessage } from '@/services/firebase';
import { devicesApi } from '@/services/api';
import { detectClientPlatform } from '@/utils/platformDetection';
import { useAuth } from '@/contexts/AuthContext';

export function usePushNotifications() {
  const { isAuthenticated } = useAuth();
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    if (!isAuthenticated || typeof Notification === 'undefined') return;
    setPermission(Notification.permission);
  }, [isAuthenticated]);

  const requestAndRegister = async () => {
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== 'granted') return null;

    const token = await getPushToken();
    if (!token) return null;

    await devicesApi.student.registerPushToken({
      token,
      provider: 'web-push',
      platform: detectClientPlatform(),
      locale: navigator.language || 'tr',
    });

    onForegroundMessage((payload) => {
      console.log('FCM message', payload);
    });

    return token;
  };

  return { permission, requestAndRegister };
}
```

**Step 5: Settings UI prompt**
`pages/student/Security/index.tsx` veya `Profile` sayfasına "Bildirimleri Aç" toggle:
```tsx
const { permission, requestAndRegister } = usePushNotifications();
<Button disabled={permission === 'granted'} onClick={requestAndRegister}>
  {permission === 'granted' ? 'Bildirimler aktif' : 'Bildirimleri aç'}
</Button>
```

**Step 6: Env var**
`.env.example`:
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FCM_VAPID_KEY=
```

**Step 7: Test**
- Settings → "Bildirimleri aç" → browser permission prompt → grant → backend `PushDevice` table'da row.
- Backend'den manuel test push (admin tool veya postman ile FCM REST API) → notification görünür.
- Yeni cihaz login senaryosu: önceki cihaza "Yeni cihazdan giriş denendi" push gelir.

**Step 8: Commit**
```bash
git add public/firebase-messaging-sw.js src/services/firebase.ts src/hooks/usePushNotifications.ts src/pages/student/Security/ src/contexts/AuthContext.tsx package.json .env.example
git commit -m "feat(web): FCM web push registration for cross-device confirmation"
```

**Agent:** `frontend-developer`, `prompt-engineer` (UX copy)

---

## FAZ 2 — YÜKSEK ÖNCELİK (3-4 hafta)

> **Sıralama:** 2.1, 2.5, 2.6 birbirinden bağımsız → paralel. 2.2 ve 2.3 birbirine yakın → sıralı. 2.4 ve 2.7 → sıralı. 2.8 en sona, çünkü diğer akışlardan event tetikler.

### Task 2.1 — Web Telemetri Doğruluğu (Y1)

**Hedef:** `X-Device-Hardware-Backed` ve `X-Device-Security-Level` header'ları gerçek WebAuthn registration response'undan türetilsin (hardcoded `true` olmasın).

**Files:**
- Modify: `frontend/universite-yoklama-app/src/utils/platformDetection.ts`
- Modify: `frontend/universite-yoklama-app/src/hooks/useWebAuthn.ts`
- Create: `frontend/universite-yoklama-app/src/utils/credentialCapabilities.ts`

**Step 1: credentialCapabilities helper**
```ts
interface DetectedCapabilities {
  isHardwareBacked: boolean;
  securityLevel: 'tee' | 'tpm' | 'secure_enclave' | 'software';
  authenticatorAttachment: 'platform' | 'cross-platform' | 'unknown';
}

const STORAGE_KEY = 'mtu_device_caps';

export function getStoredCapabilities(): DetectedCapabilities | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function persistCapabilitiesFromCredential(cred: PublicKeyCredential): void {
  const response = cred.response as AuthenticatorAttestationResponse;
  const transports = response.getTransports?.() ?? [];
  const attachment = (cred as any).authenticatorAttachment ?? 'unknown';

  const isPlatform = attachment === 'platform';
  const ua = navigator.userAgent;
  let securityLevel: DetectedCapabilities['securityLevel'] = 'software';

  if (isPlatform) {
    if (/Mac OS X|iPhone|iPad/i.test(ua)) securityLevel = 'secure_enclave';
    else if (/Android/i.test(ua)) securityLevel = 'tee';
    else if (/Windows NT/i.test(ua)) securityLevel = 'tpm';
  }

  const caps: DetectedCapabilities = {
    isHardwareBacked: isPlatform,
    securityLevel,
    authenticatorAttachment: attachment,
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(caps));
}
```

**Step 2: useWebAuthn registration sonrası persist**
`registerCredential` success block'unda:
```ts
const cred = await navigator.credentials.create({ publicKey: options }) as PublicKeyCredential;
persistCapabilitiesFromCredential(cred);
```

**Step 3: platformDetection.ts dinamik header**
```ts
export function getDeviceTelemetryHeaders(): Record<string, string> {
  const caps = getStoredCapabilities();
  return {
    'X-Device-Brand': asciiHeaderValue(detectBrowser()),
    'X-Device-Model': asciiHeaderValue(detectModel()),
    'X-Device-OS': asciiHeaderValue(detectOS()),
    'X-Device-Hardware-Backed': caps?.isHardwareBacked ? 'true' : 'false',
    'X-Device-Security-Level': caps?.securityLevel ?? 'software',
  };
}
```

**Step 4: Test**
- Yeni Chrome profile'da Windows Hello WebAuthn register → `localStorage.mtu_device_caps` → `securityLevel="tpm"`.
- Network tab'de sonraki request'lerde `X-Device-Security-Level: tpm`.
- Macbook Touch ID → `secure_enclave`.

**Step 5: Commit**
```bash
git add src/utils/platformDetection.ts src/utils/credentialCapabilities.ts src/hooks/useWebAuthn.ts
git commit -m "feat(web): derive device telemetry headers from real WebAuthn attestation"
```

**Agent:** `typescript-pro`

---

### Task 2.2 — Backup Code Encryption (Y2)

**Hedef:** Backend'de plain text yerine SHA256 hash sakla (verify constant-time). Web'de codes display ekranında AES-GCM ile şifrele, decrypt için PIN ister.

**Files:**
- Modify: `backend/UniversiteYoklamaAPI/Models/BackupCode.cs`
- Modify: `backend/UniversiteYoklamaAPI/Services/BackupCodeService.cs`
- Create: `backend/UniversiteYoklamaAPI/Migrations/<timestamp>_HashBackupCodes.cs`
- Modify: `frontend/universite-yoklama-app/src/pages/student/Security/components/BackupCodesPanel.tsx`
- Create: `frontend/universite-yoklama-app/src/utils/aesGcm.ts`

**Step 1: BackupCode model — Code → CodeHash**
```csharp
public required string CodeHash { get; set; }
public DateTime? UsedAt { get; set; }
public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
```
**Migration:** Eski Code field rename → CodeHash, geçici olarak hem Code hem CodeHash dolu olabilir; tüm kullanıcılar yeni codes generate edene kadar köprü.

**Step 2: BackupCodeService**
```csharp
public async Task<List<string>> GenerateAsync(int userId)
{
    var existing = await _context.BackupCodes
        .Where(b => b.UserId == userId)
        .ToListAsync();
    _context.BackupCodes.RemoveRange(existing);

    var plainCodes = new List<string>();
    for (int i = 0; i < 8; i++)
    {
        var code = GenerateCode();
        plainCodes.Add(code);
        _context.BackupCodes.Add(new BackupCode
        {
            UserId = userId,
            CodeHash = HashCode(code),
            CreatedAt = DateTime.UtcNow,
        });
    }
    await _context.SaveChangesAsync();
    return plainCodes;
}

public async Task<bool> VerifyAsync(int userId, string code)
{
    var hash = HashCode(code);
    var match = await _context.BackupCodes
        .FirstOrDefaultAsync(b => b.UserId == userId && b.CodeHash == hash && b.UsedAt == null);
    if (match == null) return false;
    match.UsedAt = DateTime.UtcNow;
    await _context.SaveChangesAsync();
    return true;
}

private static string HashCode(string code)
{
    using var sha = SHA256.Create();
    return Convert.ToHexString(sha.ComputeHash(Encoding.UTF8.GetBytes(code)));
}
```

**Step 3: Web AES-GCM helper**
`src/utils/aesGcm.ts`:
```ts
export async function deriveKeyFromPin(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(pin),
    { name: 'PBKDF2' }, false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 200_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptWithPin(plain: string, pin: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKeyFromPin(pin, salt);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plain)
  );
  const cipher = new Uint8Array(cipherBuf);
  const combined = new Uint8Array(salt.length + iv.length + cipher.length);
  combined.set(salt, 0);
  combined.set(iv, salt.length);
  combined.set(cipher, salt.length + iv.length);
  return btoa(String.fromCharCode(...combined));
}

export async function decryptWithPin(b64: string, pin: string): Promise<string> {
  const combined = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const salt = combined.slice(0, 16);
  const iv = combined.slice(16, 28);
  const cipher = combined.slice(28);
  const key = await deriveKeyFromPin(pin, salt);
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plainBuf);
}
```

**Step 4: BackupCodesPanel — PIN ile encrypt store**
```tsx
const [codes, setCodes] = useState<string[] | null>(null);
const [pin, setPin] = useState('');
const [encrypted, setEncrypted] = useState<string | null>(null);

const onGenerate = async () => {
  const result = await devicesApi.student.generateBackupCodes();
  if (pin.length < 4) {
    toast.error('PIN en az 4 karakter olmalı');
    return;
  }
  const enc = await encryptWithPin(result.codes.join('\n'), pin);
  setEncrypted(enc);
  setCodes(result.codes);
};

const onReveal = async () => {
  if (!encrypted) return;
  const text = await decryptWithPin(encrypted, pin);
  setCodes(text.split('\n'));
};

const onDownloadKit = () => {
  const blob = new Blob([encrypted ?? ''], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mtu-backup-codes-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
};
```

**Step 5: Low warning UI**
≤2 code kalınca:
```tsx
{remaining <= 2 && (
  <Alert variant="warning">
    Yedek kodun azaldı. Güvenliğin için yeni biometric kayıt yap.
    <Button onClick={openWebAuthnReregister}>Re-register</Button>
  </Alert>
)}
```

**Step 6: Test**
- Generate → PIN gir → encrypted blob localStorage/state'te → Reveal → PIN tekrar gir → codes göster.
- Download Kit → .txt dosya indir → açınca encrypted blob (plain text değil).
- Yanlış PIN → decrypt error → "Yanlış PIN" toast.
- Backend: BackupCode tablosunda Code field'ı kaldırılmış, sadece CodeHash var.

**Step 7: Commit**
```bash
cd backend/UniversiteYoklamaAPI
git add Models/BackupCode.cs Services/BackupCodeService.cs Migrations/*HashBackupCodes*
git commit -m "feat(backend): hash backup codes with SHA256, remove plaintext storage"

cd ../../frontend/universite-yoklama-app
git add src/utils/aesGcm.ts src/pages/student/Security/components/BackupCodesPanel.tsx
git commit -m "feat(web): AES-GCM encrypted backup code display + recovery kit download"
```

**Agent:** `security-auditor`, `frontend-developer`

---

### Task 2.3 — DPoP Key Lifecycle (Y3)

**Hedef:** Web logout sırasında DPoP key opsiyonel olarak silinsin (cihazı unutmak istiyorsa). Backend tarafında token version bump + DPoP thumbprint deactivation.

**Files:**
- Modify: `frontend/universite-yoklama-app/src/contexts/AuthContext.tsx`
- Modify: `frontend/universite-yoklama-app/src/components/auth/LogoutDialog.tsx` (yeni)
- Modify: `backend/UniversiteYoklamaAPI/Controllers/AuthController.cs` (logout endpoint)
- Modify: `backend/UniversiteYoklamaAPI/Services/AuthService.cs`

**Step 1: LogoutDialog — iki seçenek**
```tsx
<Modal>
  <h2>Çıkış</h2>
  <RadioGroup value={mode} onChange={setMode}>
    <Radio value="keep">Bu cihazı hatırla, sadece çıkış yap (önerilen)</Radio>
    <Radio value="forget">Bu cihazı unut ve çıkış yap (yeniden kayıt gerekecek)</Radio>
  </RadioGroup>
  <Button onClick={() => onLogout(mode)}>Çıkış</Button>
</Modal>
```

**Step 2: AuthContext.logout(mode)**
```ts
async function logout(mode: 'keep' | 'forget' = 'keep') {
  await authApi.logout(mode);
  if (mode === 'forget') {
    await clearDPoPKeyPair();
    localStorage.removeItem('mtu_device_fp');
  }
  sessionStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  document.cookie = 'rt=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/api/auth/refresh';
  window.location.href = '/login';
}
```

**Step 3: Backend logout endpoint mode-aware**
```csharp
[HttpPost("logout")]
[Authorize]
public async Task<IActionResult> Logout([FromQuery] string mode = "keep")
{
    var userId = GetCurrentUserId();
    var dpopJkt = HttpContext.Items["DPoPThumbprint"]?.ToString();

    if (mode == "forget" && !string.IsNullOrEmpty(dpopJkt))
    {
        await _deviceService.DeactivateByDPoPThumbprintAsync(userId, dpopJkt, "user_logout_forget");
        await _deviceService.IncrementTokenVersionAsync(userId);
    }

    await _refreshTokenService.RevokeFamilyByUserAsync(userId);
    Response.Cookies.Delete("rt", new CookieOptions { Path = "/api/auth/refresh" });
    return NoContent();
}
```

**Step 4: Test**
- Login → "Forget" logout → IndexedDB inspect → `dpop-key-store` boş.
- Aynı browser'da yeniden login → WebAuthn re-register prompt'u.
- "Keep" logout → IndexedDB key korunur → tekrar login → mevcut DPoP key kullanılır.

**Step 5: Commit**
```bash
git commit -m "feat(auth): two-mode logout (keep/forget device) with DPoP key lifecycle"
```

**Agent:** `frontend-developer`, `backend-architect`

---

### Task 2.4 — Biometric Step-Up Zorunlu Akışlar (Y4)

**Hedef:** Mobile'da kritik aksiyonlar biometric onay gerektirsin.

**Files:**
- Modify: `mobile/mtu-yoklama/src/hooks/useBiometricStepUp.ts`
- Modify: `mobile/mtu-yoklama/src/screens/teacher/LiveSessionScreen.tsx` (finalize)
- Modify: `mobile/mtu-yoklama/src/screens/teacher/StartAttendanceScreen.tsx` (block start)
- Modify: `mobile/mtu-yoklama/src/screens/student/MyDevicesScreen.tsx` (deactivate)
- Modify: `mobile/mtu-yoklama/src/store/authStore.ts` (logout)

**Step 1: useBiometricStepUp güncellemesi — strict mode**
```ts
export function useBiometricStepUp() {
  return {
    requireBiometry: async (action: string, opts: { strict?: boolean } = {}): Promise<boolean> => {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();

      if (!compatible || !enrolled) {
        if (opts.strict) {
          Toast.show({ type: 'error', text1: 'Biometric zorunlu', text2: 'Cihazında biometric tanımlı olmalı.' });
          return false;
        }
        return true;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: getPromptMessage(action),
        cancelLabel: 'İptal',
        fallbackLabel: 'PIN kullan',
        disableDeviceFallback: false,
      });

      if (!result.success) {
        Toast.show({ type: 'error', text1: 'Doğrulanamadı', text2: 'Tekrar deneyin.' });
      }

      return result.success;
    },
  };
}

function getPromptMessage(action: string): string {
  const map: Record<string, string> = {
    logout: 'Çıkış için biometric onayı',
    finalize: 'Yoklamayı sonuçlandırmak için onay',
    block_start: 'Blok yoklama başlatmak için onay',
    device_deactivate: 'Cihaz devre dışı bırakmak için onay',
    device_change: 'Cihaz değişikliği için onay',
    credential_reset: 'Credential sıfırlamak için onay',
  };
  return map[action] ?? 'Devam etmek için biometric onayı';
}
```

**Step 2: Finalize gating**
LiveSessionScreen finalize button onPress:
```ts
const ok = await requireBiometry('finalize', { strict: true });
if (!ok) return;
finalizeMutation.mutate({ verifiedStudentIds });
```

**Step 3: Block start gating**
StartAttendanceScreen `handleConfirmBlockStart`:
```ts
const ok = await requireBiometry('block_start', { strict: true });
if (!ok) return;
const result = await startBlockMutation.mutateAsync(...);
```

**Step 4: Logout gating**
authStore.logout:
```ts
logout: async () => {
  const ok = await getBiometricGate()('logout', { strict: false });
  if (!ok) return;
  // existing logout logic
}
```

**Step 5: Device deactivate / change gating**
MyDevicesScreen ve DeviceChangeRequestScreen submit'inde aynı pattern.

**Step 6: Test**
- Finalize attendance → biometric prompt → onay → finalize çağrısı.
- iptal → işlem cancel.
- Biometric tanımlı olmayan cihazda strict mode → error toast.

**Step 7: Commit**
```bash
git commit -m "feat(mobile): enforce biometric step-up on finalize, block start, logout, device ops"
```

**Agent:** `mobile-developer`, `ui-ux-designer`

---

### Task 2.5 — Mobile Hermes Obfuscation (Y5)

**Hedef:** Production APK/IPA bundle'larında JavaScript bytecode olarak çıksın → decompile edilemesin.

**Files:**
- Modify: `mobile/mtu-yoklama/app.json`
- Modify: `mobile/mtu-yoklama/eas.json`
- Modify: `mobile/mtu-yoklama/android/app/proguard-rules.pro`

**Step 1: app.json**
```json
{
  "expo": {
    "jsEngine": "hermes"
  }
}
```

**Step 2: EAS production profile**
```json
{
  "build": {
    "production": {
      "channel": "production",
      "android": {
        "buildType": "app-bundle",
        "resourceClass": "large"
      },
      "ios": {
        "resourceClass": "large"
      },
      "env": {
        "EXPO_PUBLIC_ENABLE_PROGUARD": "true"
      }
    }
  }
}
```

**Step 3: ProGuard rules**
```
-keep class com.facebook.react.** { *; }
-keep class expo.modules.** { *; }
-keep class com.swmansion.** { *; }
-keep class com.horcrux.svg.** { *; }
-keep class com.RNFingerprintScanner.** { *; }
-keep class com.aboutreact.rnsslpinning.** { *; }
-dontwarn okhttp3.**
```

**Step 4: Build production APK**
```bash
eas build --platform android --profile production
```

**Step 5: Decompile testi**
APK indirildikten sonra:
```bash
unzip -p app-release.apk index.android.bundle | head -c 200 | xxd
```
Beklenen: ilk byte'lar Hermes magic (`c6 1f bc 03`), JS source görünmemeli. Veya `jadx-gui app-release.apk` ile assets/index.android.bundle binary olarak görünsün.

**Step 6: Commit**
```bash
git commit -m "build(mobile): enable Hermes engine + ProGuard for production obfuscation"
```

**Agent:** `mobile-developer`

---

### Task 2.6 — DPoP Nonce TTL + JTI Cache (Y6, O2)

**Hedef:** Web client'ta DPoP nonce'a expiry ekle ve jti'leri 5dk içinde cache'le (kazara çift submission engelle).

**Files:**
- Modify: `frontend/universite-yoklama-app/src/utils/dpopProof.ts`

**Step 1: Nonce + JTI yapıları**
```ts
interface NonceRecord { value: string; receivedAt: number; ttlMs: number; }
let currentNonce: NonceRecord | null = null;
const jtiCache = new Map<string, number>();
const NONCE_DEFAULT_TTL = 4 * 60_000;
const JTI_TTL = 5 * 60_000;

export function setDPoPNonce(value: string, ttlMs: number = NONCE_DEFAULT_TTL): void {
  currentNonce = { value, receivedAt: Date.now(), ttlMs };
}

export function getDPoPNonce(): string | null {
  if (!currentNonce) return null;
  if (Date.now() - currentNonce.receivedAt > currentNonce.ttlMs) {
    currentNonce = null;
    return null;
  }
  return currentNonce.value;
}

function recordJti(jti: string): boolean {
  const now = Date.now();
  for (const [key, ts] of jtiCache.entries()) {
    if (now - ts > JTI_TTL) jtiCache.delete(key);
  }
  if (jtiCache.has(jti)) return false;
  jtiCache.set(jti, now);
  return true;
}
```

**Step 2: generateDPoPProof'da kullan**
```ts
const jti = crypto.randomUUID();
if (!recordJti(jti)) {
  throw new Error('JTI cache collision (rare)');
}
```

**Step 3: Test**
- Network tab'de aynı request 2x submit → ikincisi backend'e gitmeden client-side reject.
- Nonce expire sonrası request → server `use_dpop_nonce` 401 → retry.

**Step 4: Commit**
```bash
git commit -m "feat(web): DPoP nonce TTL + JTI deduplication cache"
```

**Agent:** `frontend-developer`, `security-auditor`

---

### Task 2.7 — Backend Threat Report Pipeline (Y7)

**Hedef:** Mobile freeRASP threat-report'larını backend'in `ThreatEvent` table'ına yazıp `DeviceRiskScoreService`'in görmesini sağla.

**Files:**
- Create: `backend/UniversiteYoklamaAPI/Models/ThreatEvent.cs`
- Create: `backend/UniversiteYoklamaAPI/Services/IThreatEventService.cs`
- Create: `backend/UniversiteYoklamaAPI/Services/ThreatEventService.cs`
- Modify: `backend/UniversiteYoklamaAPI/Controllers/SecurityController.cs`
- Modify: `backend/UniversiteYoklamaAPI/Services/DeviceRiskScoreService.cs`
- Create: migration

**Step 1: Model**
```csharp
public class ThreatEvent
{
    [Key] public int Id { get; set; }
    public int? UserId { get; set; }
    public required string Platform { get; set; }
    public required string Reason { get; set; }
    public required string Severity { get; set; }
    public string? DeviceFingerprint { get; set; }
    public string? RaspVerdict { get; set; }
    public string? ClientIp { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public virtual User? User { get; set; }
}
```

**Step 2: ThreatEventService**
```csharp
public class ThreatEventService : IThreatEventService
{
    private readonly ApplicationDbContext _context;
    public ThreatEventService(ApplicationDbContext context) { _context = context; }

    public async Task RecordAsync(ThreatEventDto dto, int? userId, string? ip)
    {
        _context.ThreatEvents.Add(new ThreatEvent
        {
            UserId = userId,
            Platform = dto.Platform,
            Reason = dto.Reason,
            Severity = dto.Severity,
            DeviceFingerprint = dto.DeviceFingerprint,
            RaspVerdict = dto.RaspVerdict,
            ClientIp = ip,
        });
        await _context.SaveChangesAsync();
    }

    public Task<int> CountRecentBlockThreatsAsync(int userId, TimeSpan window)
        => _context.ThreatEvents.Where(t =>
            t.UserId == userId &&
            t.Severity == "block" &&
            t.CreatedAt >= DateTime.UtcNow - window).CountAsync();

    public Task<int> CountRecentWarnThreatsAsync(int userId, TimeSpan window)
        => _context.ThreatEvents.Where(t =>
            t.UserId == userId &&
            t.Severity == "warn" &&
            t.CreatedAt >= DateTime.UtcNow - window).CountAsync();
}
```

**Step 3: SecurityController endpoint**
```csharp
[HttpPost("threat-report")]
[Authorize]
public async Task<IActionResult> ReportThreat([FromBody] ThreatEventDto dto)
{
    var userId = GetCurrentUserId();
    var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
    await _threatEventService.RecordAsync(dto, userId, ip);
    return Accepted();
}
```
Rate limit: `Program.cs`'de `/api/security/threat-report` 10/min mevcut.

**Step 4: DeviceRiskScoreService entegrasyon**
Risk score hesaplarken:
```csharp
var blockCount = await _threatEventService.CountRecentBlockThreatsAsync(userId, TimeSpan.FromHours(1));
if (blockCount > 0) score += 40;
var warnCount = await _threatEventService.CountRecentWarnThreatsAsync(userId, TimeSpan.FromHours(1));
score += Math.Min(warnCount * 5, 15);
```

**Step 5: Mobile raspService.ts → endpoint çağrısı (zaten var)**
```ts
await apiClient.post('/security/threat-report', {
  platform: Platform.OS,
  reason,
  severity,
  deviceFingerprint,
  raspVerdict: JSON.stringify(verdict),
}).catch(() => {});
```

**Step 6: Test**
- Mobile root'lu emulator → freeRASP block → backend ThreatEvent INSERT.
- DB query: `SELECT TOP 10 * FROM ThreatEvents ORDER BY CreatedAt DESC`.
- Risk score endpoint test: `/api/risk-score/me` → block threat varsa 40+ puan.

**Step 7: Commit**
```bash
git commit -m "feat(backend): RASP threat event pipeline + risk score signal integration"
```

**Agent:** `backend-architect`, `database-architect`

---

### Task 2.8 — SignalR Device Notifications (Y8)

**Hedef:** Cihaz approval, reject, deactivation, new-device-login eventlerini real-time push.

**Files:**
- Create: `backend/UniversiteYoklamaAPI/Hubs/DeviceHub.cs`
- Modify: `backend/UniversiteYoklamaAPI/Program.cs` (MapHub)
- Modify: `backend/UniversiteYoklamaAPI/Services/DeviceService.cs` (broadcast on approve/reject/deactivate)
- Modify: `backend/UniversiteYoklamaAPI/Services/AuthService.cs` (broadcast NewDeviceLogin)
- Create: `frontend/universite-yoklama-app/src/hooks/useDeviceHub.ts`
- Modify: `frontend/universite-yoklama-app/src/hooks/useDeviceStatus.ts`
- Create: `mobile/mtu-yoklama/src/hooks/useDeviceHub.ts`

**Step 1: DeviceHub**
```csharp
[Authorize]
public class DeviceHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var userId = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!string.IsNullOrEmpty(userId))
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user-{userId}");
        }
        await base.OnConnectedAsync();
    }
}
```

**Step 2: Program.cs**
```csharp
app.MapHub<DeviceHub>("/hubs/devices");
```

**Step 3: Service broadcast helpers**
```csharp
public class DeviceService
{
    private readonly IHubContext<DeviceHub> _deviceHub;

    public async Task ApproveChangeRequestAsync(...)
    {
        // existing logic
        await _deviceHub.Clients.Group($"user-{request.UserId}")
            .SendAsync("DeviceApproved", new { requestId, approvedAt = DateTime.UtcNow });
    }

    public async Task DeactivateDeviceAsync(...)
    {
        // existing logic
        await _deviceHub.Clients.Group($"user-{userId}")
            .SendAsync("DeviceDeactivated", new { deviceId, reason });
    }
}

public class AuthService
{
    public async Task<TokenResponseDto> LoginAsync(...)
    {
        // existing login flow
        if (isNewDeviceForUser)
        {
            await _deviceHub.Clients.Group($"user-{user.Id}")
                .SendAsync("NewDeviceLogin", new { deviceModel, ip, location });
        }
    }
}
```

**Step 4: Web hook**
```ts
import { HubConnectionBuilder } from '@microsoft/signalr';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export function useDeviceHub() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const token = sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (!token) return;
    const conn = new HubConnectionBuilder()
      .withUrl(`${API_BASE_URL}/hubs/devices`, { accessTokenFactory: () => token })
      .withAutomaticReconnect()
      .build();

    conn.on('DeviceApproved', () => {
      queryClient.invalidateQueries({ queryKey: ['device-status'] });
      toast.success('Cihaz değişikliği onaylandı.');
    });
    conn.on('DeviceRejected', (data) => {
      queryClient.invalidateQueries({ queryKey: ['device-status'] });
      toast.error(`Cihaz değişikliği reddedildi: ${data.reason ?? ''}`);
    });
    conn.on('DeviceDeactivated', () => {
      window.dispatchEvent(new CustomEvent('auth:logout'));
    });
    conn.on('NewDeviceLogin', (data) => {
      toast.warning(`Yeni cihazdan giriş: ${data.deviceModel}`);
    });

    conn.start();
    return () => { conn.stop(); };
  }, []);
}
```

**Step 5: Mobile hook**
Aynı pattern, `@microsoft/signalr` veya `signalr-client` library ile.

**Step 6: Test**
- Admin onayı → öğrenci ekranında refresh olmadan toast + status update.
- Yeni cihazdan login → eski cihazda toast + push notification (önceki task).
- Admin manuel deactivate → cihazda otomatik logout.

**Step 7: Commit**
```bash
git commit -m "feat(realtime): SignalR DeviceHub for device lifecycle events across web/mobile"
```

**Agent:** `backend-architect`, `frontend-developer`, `mobile-developer`

---

## FAZ 3 — ORTA ÖNCELİK (3+ ay)

> **Sıralama:** Birbirinden bağımsız → herhangi bir sırayla yapılabilir. Tek mantıklı pre-req: 3.4 (`@simplewebauthn/browser`) → O7 (synced passkey enforcement) sonra gelir çünkü daha temiz API.

### Task 3.1 — Web DPoP Key In-Memory Cache (O1)

**Files:**
- Modify: `frontend/universite-yoklama-app/src/utils/dpopKeyStore.ts`

**Step 1: Cache layer**
```ts
let cachedKeyPair: CryptoKeyPair | null = null;
let cacheLoadedAt = 0;
const CACHE_TTL_MS = 30 * 60_000;

export async function getDPoPKeyPair(): Promise<CryptoKeyPair> {
  if (cachedKeyPair && Date.now() - cacheLoadedAt < CACHE_TTL_MS) {
    return cachedKeyPair;
  }
  const stored = await loadFromIndexedDB();
  if (stored) {
    cachedKeyPair = stored;
    cacheLoadedAt = Date.now();
    return stored;
  }
  const fresh = await generateNewKeyPair();
  await persistToIndexedDB(fresh);
  cachedKeyPair = fresh;
  cacheLoadedAt = Date.now();
  return fresh;
}

export async function clearDPoPKeyPair(): Promise<void> {
  cachedKeyPair = null;
  cacheLoadedAt = 0;
  await deleteFromIndexedDB();
}
```

**Step 2: Test**
- Performance.now() ile 100 ardışık `generateDPoPProof` → cache öncesi vs sonrası ölç.
- Beklenen: ~10x hızlanma (IndexedDB I/O 1'e düşer).

**Step 3: Commit**
```bash
git commit -m "perf(web): in-memory DPoP key cache (30min TTL)"
```

**Agent:** `frontend-developer`

---

### Task 3.2 — crypto-js Removal (O3)

**Files:** Mobile geneli — `crypto-js` import eden tüm dosyalar.

**Step 1: Audit**
```bash
cd mobile/mtu-yoklama
grep -r "from 'crypto-js'" src/ modules/
```

**Step 2: Migrate**
Her import'u `expo-crypto` veya `@noble/hashes`'a değiştir:
```ts
import * as Crypto from 'expo-crypto';
const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, input);
```

**Step 3: Uninstall**
```bash
npm uninstall crypto-js @types/crypto-js
```

**Step 4: Test**
- Tüm typecheck + boot test.
- Bundle size karşılaştır: `npx expo export --platform android` öncesi/sonrası.

**Step 5: Commit**
```bash
git commit -m "chore(mobile): remove crypto-js, consolidate to expo-crypto"
```

**Agent:** `mobile-developer`

---

### Task 3.3 — Distributed Cache Fallback (O4)

**Files:**
- Modify: `backend/UniversiteYoklamaAPI/Services/DistributedDPoPReplayStore.cs`

**Step 1: Polly + in-memory fallback**
```csharp
private readonly IAsyncPolicy _redisPolicy;
private readonly IMemoryCache _localCache;

public DistributedDPoPReplayStore(IDistributedCache redis, IMemoryCache localCache, ILogger<...> logger)
{
    _redis = redis;
    _localCache = localCache;
    _redisPolicy = Policy
        .Handle<RedisConnectionException>()
        .Or<TimeoutException>()
        .CircuitBreakerAsync(3, TimeSpan.FromSeconds(30),
            onBreak: (ex, dur) => logger.LogWarning("Redis circuit open: {Duration}", dur),
            onReset: () => logger.LogInformation("Redis circuit closed"));
}

public async Task<bool> TryConsumeAsync(string jti, TimeSpan ttl)
{
    try
    {
        return await _redisPolicy.ExecuteAsync(async () =>
        {
            var existing = await _redis.GetStringAsync(jti);
            if (existing != null) return false;
            await _redis.SetStringAsync(jti, "1", new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = ttl });
            return true;
        });
    }
    catch
    {
        if (_localCache.TryGetValue(jti, out _)) return false;
        _localCache.Set(jti, true, TimeSpan.FromSeconds(5));
        return true;
    }
}
```

**Step 2: Test**
- Redis down → manuel test (`docker stop redis-container`) → request 5sn replay window'la devam.

**Step 3: Commit**
```bash
git commit -m "feat(backend): DPoP replay store local fallback when Redis unavailable"
```

**Agent:** `backend-architect`

---

### Task 3.4 — @simplewebauthn/browser Migration (O6)

**Files:**
- Modify: `frontend/universite-yoklama-app/src/hooks/useWebAuthn.ts`
- Modify: `frontend/universite-yoklama-app/src/utils/webAuthnHelpers.ts` (sil)
- Modify: `frontend/universite-yoklama-app/package.json`

**Step 1: Install**
```bash
npm install @simplewebauthn/browser
```

**Step 2: Refactor useWebAuthn**
```ts
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';

const register = async (deviceName?: string) => {
  const opts = await webAuthnApi.getRegisterOptions(deviceName);
  const attResp = await startRegistration({ optionsJSON: opts });
  const verification = await webAuthnApi.completeRegister({
    response: attResp,
    deviceName,
    deviceTelemetry: getDeviceTelemetryHeaders(),
  });
  if (verification.verified && attResp.clientExtensionResults?.credProps) {
    persistCapabilitiesFromCredential(attResp);
  }
  return verification;
};
```

**Step 3: Manuel base64 helper'larını sil**
`webAuthnHelpers.ts`'deki ~150 satır kaldırılabilir.

**Step 4: Test**
- Register + login akışı end-to-end.
- Type safety: `PublicKeyCredentialCreationOptionsJSON`.

**Step 5: Commit**
```bash
git commit -m "refactor(web): migrate WebAuthn to @simplewebauthn/browser"
```

**Agent:** `frontend-developer`, `typescript-pro`

---

### Task 3.5 — Synced Passkey Client-Side Enforcement (O7)

**Files:**
- Modify: `frontend/universite-yoklama-app/src/hooks/useWebAuthn.ts`

**Step 1: Strict authenticator attachment**
```ts
const opts = {
  ...rawOpts,
  authenticatorSelection: {
    ...rawOpts.authenticatorSelection,
    authenticatorAttachment: 'platform' as const,
    requireResidentKey: false,
  },
  extensions: { ...rawOpts.extensions, credProps: true },
};
```

**Step 2: Backup eligible reject**
```ts
const attResp = await startRegistration({ optionsJSON: opts });
const flags = attResp.response.authenticatorData?.flags;
if ((flags?.be ?? false) === true) {
  throw new Error('Senkronize passkey desteklenmiyor. Sadece bu cihaza özel passkey kullanın.');
}
```

**Step 3: Test**
- iCloud Keychain'le register dene → reject.
- Touch ID'de "Use this device only" seçimi → success.

**Step 4: Commit**
```bash
git commit -m "feat(web): client-side enforcement of platform-only passkeys"
```

**Agent:** `security-auditor`, `frontend-developer`

---

### Task 3.6 — Device Quota Display (O5)

**Files:**
- Modify: `frontend/universite-yoklama-app/src/pages/auth/DeviceChangeRequestPage/index.tsx`
- Modify: `frontend/universite-yoklama-app/src/hooks/useDeviceStatus.ts`

**Step 1: Quota query**
`useDeviceStatus` hook'una quota field'ları ekle (backend `getDeviceStatus` zaten döndürüyor).

**Step 2: UI badge**
```tsx
<Alert variant="info">
  Bu dönem self-service hakkın: {selfServiceUsed}/{selfServiceLimit}
  {selfServiceUsed >= selfServiceLimit && ' — Yalnızca admin onaylı değişiklik yapabilirsin.'}
</Alert>
```

**Step 3: Test**
- 2 self-service kullanmış öğrenci → quota dolu uyarısı.

**Step 4: Commit**
```bash
git commit -m "feat(web): show device change request quota on submission page"
```

**Agent:** `frontend-developer`, `ui-ux-designer`

---

## SEQUENTIAL EXECUTION ORDER

> Her madde tamamlanınca commit + manuel test, sonraki maddeye geç.

### Sprint 1 (Hafta 1)
1. **Task 1.1** — Mobile Certificate Pinning
2. **Task 1.2** — Web Token Refresh (backend tarafı paralel başlatılabilir)

### Sprint 2 (Hafta 2)
3. **Task 1.3** — iOS Hardware Attestation (iOS test cihazı gerekir)
4. **Task 1.4** — Web Push Registration

→ **Faz 1 Tamamlandı, Skor: 8.5/10**

### Sprint 3 (Hafta 3)
5. **Task 2.1** — Web Telemetri Doğruluğu
6. **Task 2.6** — DPoP Nonce TTL + JTI Cache
7. **Task 2.5** — Mobile Hermes Obfuscation

### Sprint 4 (Hafta 4)
8. **Task 2.2** — Backup Code Encryption
9. **Task 2.3** — DPoP Key Lifecycle

### Sprint 5 (Hafta 5)
10. **Task 2.4** — Biometric Step-Up
11. **Task 2.7** — Backend Threat Report Pipeline

### Sprint 6 (Hafta 6)
12. **Task 2.8** — SignalR Device Notifications

→ **Faz 2 Tamamlandı, Skor: 9.2/10**

### Sprint 7+ (Faz 3 — esnek sıra)
13. **Task 3.4** — @simplewebauthn/browser
14. **Task 3.5** — Synced passkey enforcement (3.4 sonrası)
15. **Task 3.1** — Web DPoP cache
16. **Task 3.2** — crypto-js removal
17. **Task 3.3** — Distributed cache fallback
18. **Task 3.6** — Device quota display

→ **Faz 3 Tamamlandı, Skor: 9.7/10**

---

## VERIFICATION MATRIX

| # | Test | Komut/Adım | Beklenen | Sorumlu Task |
|---|---|---|---|---|
| V1 | MITM saldırı | Burp Suite proxy + production build | Request `ERR_SSL_PINNING` ile reddedilir | 1.1 |
| V2 | Token refresh | Login → 16dk idle → API call | Otomatik refresh, kullanıcı fark etmez | 1.2 |
| V3 | Refresh reuse | Aynı refresh token 2x kullan | İkincisinde 401 + family revoked | 1.2 |
| V4 | iOS attestation | iOS 14+ device binding flow | `StudentDevice.SecurityLevel="secure_enclave"` | 1.3 |
| V5 | Web push register | Settings → "Bildirimleri aç" → grant | DB `PushDevice` row + manuel push test | 1.4 |
| V6 | Real telemetry | Windows Hello WebAuthn register | `X-Device-Security-Level: tpm` (mock değil) | 2.1 |
| V7 | Backup encryption | Generate → reload → reveal | PIN olmadan codes okunamaz | 2.2 |
| V8 | DPoP forget | "Forget" logout → IndexedDB inspect | dpop-key-store boş | 2.3 |
| V9 | Finalize biometric | Mobile finalize → biometric prompt | Onay olmadan finalize çağrısı yok | 2.4 |
| V10 | Hermes obfuscation | jadx production APK | JS source görünmez (bytecode) | 2.5 |
| V11 | Nonce TTL | 5+ dakika önce alınmış nonce'la request | Server `use_dpop_nonce` 401 | 2.6 |
| V12 | RASP threat | Rooted emulator → block threat | DB ThreatEvent INSERT + risk score 40+ | 2.7 |
| V13 | SignalR | Admin onay → öğrenci ekranı | Refresh olmadan toast + status update | 2.8 |
| V14 | DPoP cache | 100 sequential request perf | ~10x hızlanma | 3.1 |
| V15 | Bundle size | Prod build sonrası size | -50KB (crypto-js gitti) | 3.2 |
| V16 | Redis fallback | docker stop redis | DPoP isteği 5sn window'la devam | 3.3 |
| V17 | SimpleWebAuthn | Register + login E2E | Type-safe, base64 helper'lar gitti | 3.4 |
| V18 | Synced passkey | iCloud Keychain register | Reject + Türkçe error | 3.5 |
| V19 | Quota display | 2 self-service kullanmış öğrenci | Quota dolu uyarısı | 3.6 |

---

## AGENT KULLANIM HARİTASI

| Faz | Agent | Skill |
|---|---|---|
| 1.1 | `mobile-developer`, `security-auditor` | mobile-design, systematic-debugging |
| 1.2 | `backend-architect`, `frontend-developer` | senior-fullstack, writing-plans |
| 1.3 | `mobile-developer` | mobile-design |
| 1.4 | `frontend-developer`, `prompt-engineer` | senior-frontend, react-best-practices |
| 2.1 | `typescript-pro` | senior-frontend |
| 2.2 | `security-auditor`, `frontend-developer` | senior-fullstack |
| 2.3 | `backend-architect`, `frontend-developer` | senior-fullstack |
| 2.4 | `mobile-developer`, `ui-ux-designer` | mobile-design, ui-ux-pro-max |
| 2.5 | `mobile-developer` | mobile-design |
| 2.6 | `frontend-developer`, `security-auditor` | senior-frontend |
| 2.7 | `backend-architect`, `database-architect` | senior-fullstack |
| 2.8 | `backend-architect`, `frontend-developer`, `mobile-developer` | senior-fullstack, react-best-practices |
| 3.1–3.6 | Hibrit (yukarıdakiler) | code-reviewer, file-organizer |
| Tümü | `code-reviewer`, `test-engineer` | code-reviewer (her PR sonrası) |

---

## ROLLBACK STRATEJİSİ

Her task'ın commit'i ayrı tutulduğu için tek tek revert edilebilir:
- Mobile cert pinning sorun çıkarırsa → `git revert <commit>` → DEV mode bypass devam eder.
- Token refresh production'da bug → cookie'i sil + frontend interceptor disable.
- iOS attestation eksik → mevcut Phase 1 hardware-backed flag yeterli.

Database migration rollback için her migration'ın `Down` metodu hazır olmalı (Faz 1.2 ve 2.7'deki yeni tablolar için).

---

## CRITICAL FILES (Hızlı Referans)

**Backend:**
- `backend/UniversiteYoklamaAPI/Models/RefreshToken.cs` — yeni
- `backend/UniversiteYoklamaAPI/Models/ThreatEvent.cs` — yeni
- `backend/UniversiteYoklamaAPI/Services/IRefreshTokenService.cs` — yeni
- `backend/UniversiteYoklamaAPI/Services/IThreatEventService.cs` — yeni
- `backend/UniversiteYoklamaAPI/Hubs/DeviceHub.cs` — yeni
- `backend/UniversiteYoklamaAPI/Controllers/AuthController.cs` — refresh endpoint
- `backend/UniversiteYoklamaAPI/Controllers/SecurityController.cs` — threat report
- `backend/UniversiteYoklamaAPI/Services/DeviceRiskScoreService.cs` — threat signal
- `backend/UniversiteYoklamaAPI/Services/DistributedDPoPReplayStore.cs` — fallback

**Web:**
- `frontend/universite-yoklama-app/src/services/firebase.ts` — yeni
- `frontend/universite-yoklama-app/src/services/api/apiClient.ts` — refresh interceptor
- `frontend/universite-yoklama-app/src/utils/dpopKeyStore.ts` — cache
- `frontend/universite-yoklama-app/src/utils/dpopProof.ts` — nonce TTL + JTI
- `frontend/universite-yoklama-app/src/utils/credentialCapabilities.ts` — yeni
- `frontend/universite-yoklama-app/src/utils/aesGcm.ts` — yeni
- `frontend/universite-yoklama-app/src/hooks/useWebAuthn.ts` — SimpleWebAuthn
- `frontend/universite-yoklama-app/src/hooks/usePushNotifications.ts` — yeni
- `frontend/universite-yoklama-app/src/hooks/useDeviceHub.ts` — yeni
- `frontend/universite-yoklama-app/src/contexts/AuthContext.tsx` — logout modes

**Mobile:**
- `mobile/mtu-yoklama/src/services/api/sslPinning.ts` — yeni
- `mobile/mtu-yoklama/src/services/api/apiClient.ts` — pinned adapter
- `mobile/mtu-yoklama/modules/expo-hardware-dpop/ios/ExpoHardwareDPoPModule.swift` — App Attest
- `mobile/mtu-yoklama/src/hooks/useBiometricStepUp.ts` — strict mode
- `mobile/mtu-yoklama/src/hooks/useDeviceHub.ts` — yeni
- `mobile/mtu-yoklama/app.json` — Hermes
- `mobile/mtu-yoklama/eas.json` — production profile
- `mobile/mtu-yoklama/android/app/proguard-rules.pro` — obfuscation

---

## RISK & DEPENDENCIES

**Bağımlılıklar:**
- 1.2 (refresh) → 2.3 (logout modes) refresh cookie cleanup gerektirir.
- 2.4 (biometric) → 2.7 (threat report) yok ama 2.4 önce → biometric başarısızlığı RASP'e signal olabilir.
- 2.8 (SignalR) → 1.4 (push) ile cross-device flow tamamlanır; sıralı yapılırsa daha temiz.
- 3.4 (SimpleWebAuthn) → 3.5 (synced reject) önkoşul.

**Riskler:**
- iOS attestation için fiziksel iOS 14+ test cihazı gerekir (TestFlight).
- VAPID key + Firebase project setup ek operasyonel iş.
- ProGuard rules eksikse production build çöker → her custom native modül için keep rule yazılmalı.
- Refresh token cookie + DPoP binding race condition: refresh sırasında DPoP key rotate edilmemeli (Y3'te logout dışında dokunmuyoruz, OK).

---

## ÖZET

| Faz | Süre | Kapsam | Skor |
|---|---|---|---|
| 1 | 1-2 hafta | Cert pinning + refresh + iOS att. + web push | 8.5/10 |
| 2 | 3-4 hafta | Telemetri, encryption, biometric, Hermes, RASP, SignalR | 9.2/10 |
| 3 | 3+ ay | Cache, lib migration, fallback, quota UI | 9.7/10 |

**Onay verirsen, Sprint 1'den (Task 1.1 + 1.2 paralel) başlıyorum.**
