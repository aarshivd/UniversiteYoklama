# Mobile Passkey (WebAuthn) Production Setup

> **Durum:** Geliştirme ortamında `appsettings.Development.json`'da `Security:AllowMobileBindWithoutWebAuthn=true` olduğu için mobile passkey kayıt akışı atlanır (RP ID localhost sorununu bypass eder). Production'da WebAuthn passkey çalışsın için bu checklist tamamlanmalıdır.

## Neden gerekli?

Android Credential Manager API (react-native-passkey 3.3.2) ve iOS Authentication Services framework, WebAuthn registration sırasında **Relying Party ID (RP ID)** doğrulaması yapar:

- **Android**: `https://<rp-id>/.well-known/assetlinks.json` dosyasından mobile uygulamanın `package_name` ve `sha256_cert_fingerprints`'ini doğrular. Yoksa veya eşleşmezse → `[50152] RP ID cannot be validated`.
- **iOS**: `https://<rp-id>/.well-known/apple-app-site-association` (uzantısız!) dosyasından bundle ID'yi doğrular. Yoksa → benzer hata.

`localhost`, IP adresi veya self-signed sertifika kabul **edilmez**.

---

## Production Checklist

### 1) Backend `appsettings.Production.json`

```json
{
  "Fido2": {
    "ServerDomain": "yoklama.ozal.edu.tr",
    "ServerName": "MTÜ Yoklama Sistemi",
    "Origins": [
      "https://yoklama.ozal.edu.tr",
      "https://api.yoklama.ozal.edu.tr"
    ],
    "RejectSyncedPasskeys": true
  },
  "Security": {
    "AllowMobileBindWithoutWebAuthn": false,
    "StrictMode": true
  }
}
```

**Notlar:**
- `ServerDomain` = production domain (registrable domain — `localhost`, IP olmaz)
- `Origins` listesi: backend'in serve edildiği tüm origin'ler
- `RejectSyncedPasskeys: true` → iCloud/Google Password Manager senkron passkey'leri reddedilir (enterprise pattern)

### 2) Android Digital Asset Links

**Dosya:** `backend/UniversiteYoklamaAPI/wwwroot/.well-known/assetlinks.json`

```json
[
  {
    "relation": [
      "delegate_permission/common.handle_all_urls",
      "delegate_permission/common.get_login_creds"
    ],
    "target": {
      "namespace": "android_app",
      "package_name": "edu.mtu.yoklama",
      "sha256_cert_fingerprints": [
        "AA:BB:CC:DD:..."
      ]
    }
  }
]
```

**SHA-256 fingerprint nasıl alınır?**

- **Debug keystore (geliştirme):**
  ```bash
  keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android | grep SHA-256
  ```

- **Release keystore (Google Play Store):**
  - EAS Build kullanılıyorsa: `eas credentials -p android` → keystore detayları → SHA-256
  - Manuel keystore: `keytool -list -v -keystore <path>.jks -alias <alias>` ardından parolayı gir

- **Google Play App Signing (önerilen):**
  - Play Console → Release → Setup → App Integrity → App signing key certificate → SHA-256 fingerprint
  - Bu fingerprint Google Play'in imzaladığı key'in fingerprint'i (sizin upload key'inizden farklıdır)

**Birden fazla fingerprint listelenmeli:**
- Debug keystore (geliştirici cihazlarında test için)
- Upload keystore (lokal release build için)
- Google Play App Signing key (Play Store dağıtımı için)

### 3) iOS Apple App Site Association (AASA)

**Dosya:** `backend/UniversiteYoklamaAPI/wwwroot/.well-known/apple-app-site-association`

> **Önemli:** Dosyanın **uzantısı yok** (`.json` değil!). `Content-Type: application/json` header ile dönmeli.

```json
{
  "applinks": {
    "details": []
  },
  "webcredentials": {
    "apps": ["TEAMID.edu.mtu.yoklama"]
  }
}
```

**Team ID nasıl alınır?**
- Apple Developer hesabınıza giriş → Membership → Team ID (10 karakter, örn: `ABCD123456`)
- Bundle ID'niz `edu.mtu.yoklama` ise tam değer: `ABCD123456.edu.mtu.yoklama`

### 4) Backend static file serve konfigürasyonu

`Program.cs`'de `app.UseStaticFiles()` zaten varsa ek bir şey gerekmez. Ancak `.well-known/apple-app-site-association` uzantısız olduğu için MIME type override gerekebilir:

```csharp
var provider = new FileExtensionContentTypeProvider();
// AASA dosyası uzantısız ama application/json olarak servise edilmeli
app.UseStaticFiles(new StaticFileOptions
{
    ServeUnknownFileTypes = true,
    DefaultContentType = "application/json",
    OnPrepareResponse = ctx =>
    {
        var path = ctx.Context.Request.Path.Value ?? "";
        if (path.EndsWith("/.well-known/apple-app-site-association", StringComparison.OrdinalIgnoreCase) ||
            path.EndsWith("/.well-known/assetlinks.json", StringComparison.OrdinalIgnoreCase))
        {
            ctx.Context.Response.Headers["Content-Type"] = "application/json";
            ctx.Context.Response.Headers["Cache-Control"] = "public, max-age=3600";
        }
    }
});
```

### 5) Mobile `app.json` güncellemeleri

```json
{
  "expo": {
    "ios": {
      "bundleIdentifier": "edu.mtu.yoklama",
      "associatedDomains": [
        "webcredentials:yoklama.ozal.edu.tr",
        "applinks:yoklama.ozal.edu.tr"
      ]
    },
    "android": {
      "package": "edu.mtu.yoklama",
      "intentFilters": [
        {
          "action": "VIEW",
          "autoVerify": true,
          "data": [
            { "scheme": "https", "host": "yoklama.ozal.edu.tr" }
          ],
          "category": ["BROWSABLE", "DEFAULT"]
        }
      ]
    }
  }
}
```

### 6) HTTPS sertifika

- **Zorunlu:** Geçerli CA tarafından imzalanmış (Let's Encrypt, ZeroSSL, ticari CA)
- **Self-signed kabul edilmez** — Android/iOS WebAuthn API katı sertifika doğrulaması yapar
- HTTP/2 + HSTS aktif olmalı

### 7) Doğrulama testleri

**Android:**

```bash
# AssetLinks doğrulama (Google'ın resmi tool)
curl "https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://yoklama.ozal.edu.tr&relation=delegate_permission/common.handle_all_urls"

# Cihazda app link doğrulama
adb shell pm verify-app-links --re-verify edu.mtu.yoklama
adb shell pm get-app-links edu.mtu.yoklama
# Beklenen çıktı: "verified" — yoklama.ozal.edu.tr için
```

**iOS:**

```bash
# AASA doğrulama (Apple validator)
curl "https://app-site-association.cdn-apple.com/a/v1/yoklama.ozal.edu.tr"

# Veya Apple'ın CDN cache'ini bypass et:
curl -I https://yoklama.ozal.edu.tr/.well-known/apple-app-site-association
# Beklenen: 200 OK + Content-Type: application/json
```

**Kullanıcı tarafı (sanity check):**
- Yeni bir cihazda uygulamayı kur, login yap → DeviceBindingScreen → "Cihazı Kaydet" → biyometrik prompt çıkmalı (RP ID hatası olmamalı)
- Backend log: `WebAuthn registration completed userId={X} platform=Mobile`

---

## Sorun Giderme

| Hata | Olası Sebep |
|---|---|
| `[50152] RP ID cannot be validated` | assetlinks.json yok / yanlış SHA-256 / RP ID localhost veya IP |
| `[50154] No credential available` | Cihazda passkey desteği yok (eski Android) veya kullanıcı iptal etti |
| `[50153] Credential creation cancelled` | Kullanıcı biyometrik onayı iptal etti |
| iOS: "An unknown error occurred" | AASA dosyası eksik / yanlış Team ID / Associated Domains entitlement yok |

**assetlinks.json Apple/Google CDN cache'leri:**
- Apple AASA cache 24 saate kadar tutar — değişiklik sonrası `https://app-site-association.cdn-apple.com/a/v1/<domain>` ile force refresh tetikle
- Google Digital Asset Links cache yok ama bazı cihazlar local cache tutar — uygulama reinstall gerekir

---

## Yardımcı Linkler

- [WebAuthn Relying Party (W3C spec)](https://www.w3.org/TR/webauthn/#relying-party)
- [Android Digital Asset Links](https://developers.google.com/digital-asset-links/v1/getting-started)
- [Apple App Site Association](https://developer.apple.com/documentation/xcode/supporting-associated-domains)
- [react-native-passkey docs](https://github.com/f-23/react-native-passkey)
