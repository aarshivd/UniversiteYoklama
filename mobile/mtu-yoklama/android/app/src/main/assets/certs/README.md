# SSL Pinning Sertifikaları

Bu klasör production API endpoint'leri için pinlenmiş sertifikaları içerir. Sertifikalar **DER formatında** olmalıdır.

## Üretim Cert'leri

| Dosya | Endpoint | Açıklama |
|---|---|---|
| `api-prod.cer` | `https://yoklama.ozal.edu.tr` | Aktif production sertifikası |
| `api-prod-backup.cer` | aynı endpoint | Yedek (rotation güvenliği için CA veya 2. yenileme cert) |

## İlk Setup / Sertifika Yenileme

```bash
echo | openssl s_client -servername yoklama.ozal.edu.tr -connect yoklama.ozal.edu.tr:443 2>/dev/null \
  | openssl x509 -outform DER \
  > android/app/src/main/assets/certs/api-prod.cer
```

Backup için staging endpoint veya issuing CA sertifikası kullanılabilir. **Mutlaka 2 ayrı sertifika** koyun ki rotation sırasında app çökmez.

## Doğrulama

Cert'in DER (binary) formatında olduğunu kontrol et:

```bash
file android/app/src/main/assets/certs/api-prod.cer
# Beklenen: data
openssl x509 -inform DER -in api-prod.cer -text -noout | head -20
# Beklenen: subject + validity tarihleri
```

## iOS Eşdeğeri

Aynı dosyalar `ios/MtuYoklama/Resources/` altına da kopyalanmalı. iOS bundle copy resources phase'inde otomatik dahil edilir.

## Rotation Süreci

1. Yeni sertifika `api-prod-backup.cer` olarak ekle (eski `api-prod.cer` kalır).
2. Bir sürüm yayınla → kullanıcılar 2 cert ile pinleniyor.
3. CA gerçek sertifika rotation yaptığında: `api-prod-backup.cer` → `api-prod.cer` (rename), yeni backup ekle.
4. Bir sürüm daha yayınla.

## DEV Mode

`__DEV__ === true` olan build'lerde pinning **bypass edilir** (lokal backend testleri için).
Production build'lerde devre dışı bırakılamaz.

## Bundle Dahil Etme

- **Android:** `android/app/src/main/assets/certs/*.cer` dosyaları **otomatik olarak** Gradle build sürecinde APK içine kopyalanır. `app.json` veya `assetBundlePatterns` güncellemesine gerek yok.
- **iOS:** `ios/MtuYoklama/Resources/*.cer` dosyaları **Xcode Copy Bundle Resources** phase'i ile otomatik dahil edilir. Yeni cert eklendiğinde `npx pod-install` veya Xcode'da manuel "Add Files to Project" yapılması gerekebilir.

## Runtime Yük

Cert dosyaları `react-native-ssl-pinning` tarafından **uzantısız ad** ile çağrılır:
```ts
sslPinning: { certs: ['api-prod', 'api-prod-backup'] }
```
Sertifikalar sadece **production build'lerinde** (`__DEV__ === false`) yüklenir, DEV mode'da `globalThis.fetch` kullanılır.

---

## Hızlı Production Deploy (CI/CD veya Operatör)

İlk kurulum veya sertifika yenileme sırasında tek seferde çalıştırılabilir komut bloğu (proje köküne `cd` ettikten sonra):

```bash
# 1) Android — leaf cert
echo | openssl s_client -servername api.yoklama.mtu.edu.tr -connect api.yoklama.mtu.edu.tr:443 -showcerts 2>/dev/null \
  | openssl x509 -outform DER \
  > mobile/mtu-yoklama/android/app/src/main/assets/certs/api-prod.cer

# 2) iOS — aynı leaf cert'i Resources'a kopyala
cp mobile/mtu-yoklama/android/app/src/main/assets/certs/api-prod.cer \
   mobile/mtu-yoklama/ios/mtuyoklama/Resources/api-prod.cer

# 3) Backup pin — rotation güvenliği için issuing CA veya 2. yenileme cert
echo | openssl s_client -servername api.yoklama.mtu.edu.tr -connect api.yoklama.mtu.edu.tr:443 -showcerts 2>/dev/null \
  | awk '/-----BEGIN/,/-----END/' \
  | sed -n '/-----BEGIN/,/-----END/p' \
  | openssl x509 -outform DER \
  > mobile/mtu-yoklama/android/app/src/main/assets/certs/api-prod-backup.cer

cp mobile/mtu-yoklama/android/app/src/main/assets/certs/api-prod-backup.cer \
   mobile/mtu-yoklama/ios/mtuyoklama/Resources/api-prod-backup.cer

# 4) Doğrula
file mobile/mtu-yoklama/android/app/src/main/assets/certs/*.cer
openssl x509 -inform DER -in mobile/mtu-yoklama/android/app/src/main/assets/certs/api-prod.cer -noout -subject -dates
```

### iOS — Xcode Copy Bundle Resources
İlk kez cert eklendiğinde Xcode'da `mtuyoklama.xcodeproj` aç → Target `mtuyoklama` → Build Phases → "Copy Bundle Resources" → `+` ile `Resources/api-prod.cer` ve `api-prod-backup.cer` ekle. Sonra:
```bash
cd mobile/mtu-yoklama/ios && pod install
```

### Rotation Güvenliği Kontrolü
Her cert güncellemesinden sonra **mutlaka** önceki sürümle birlikte iki sürüm yayınla:
- v1: Eski cert + Yeni cert (her ikisi pin'de)
- v2: CA tarafında rotation oluşunca yeni cert ana, eskisi backup → yayınla
- Bu şekilde uygulamada hiçbir kullanıcı pinning hatası almaz.

### Production Build Sonrası Doğrulama (Smoke Test)
1. `eas build --platform android --profile production` (veya iOS)
2. Cihaza yükle
3. Burp Suite veya mitmproxy ile MITM testi yap → request `ERR_SSL_PINNING` ile reddedilmeli
4. Geçerli sertifika ile production endpoint'e normal request → 200 OK
