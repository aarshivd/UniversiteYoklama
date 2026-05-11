# MTÜ Yoklama Mobile — Publish Kılavuzu

React Native + Expo (SDK 55). Native module'ler (DPoP, FreeRASP, AppCheck, react-native-passkey) nedeniyle **Expo Go uyumsuzdur**; dev build veya EAS build gerekir.

## Ön gereksinimler

### Minimum
- Node.js >= 18
- npm >= 9
- EAS CLI: `npm install -g eas-cli`
- Expo hesabı (free tier yeterli; EAS Build için)

### Android için
- Android Studio (emulator veya fiziksel cihaz)
- (Prod) Google Play Console developer hesabı + signing key

### iOS için (macOS gerekli)
- Xcode 15+
- Apple Developer Program üyeliği ($99/yıl)
- Provisioning profile + distribution certificate

## 1. Ortam değişkenleri

`eas.json` içinde 3 profil tanımlı: **development**, **preview**, **production**.

- **development** için backend URL'i EAS build komutunda env var olarak verilir (veya `.env.local` kullanılır):
  ```bash
  EXPO_PUBLIC_API_URL=http://<LAN-IP>:5048/api eas build --profile development --platform android
  ```
- **preview** ve **production** için `eas.json` içindeki `EXPO_PUBLIC_API_URL` zaten `https://api.yoklama.mtu.edu.tr` olarak set. Eğer prod domain farklıysa `eas.json`'ı düzenle.

Ek env var'lar:
- `EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN_ANDROID` / `EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN_IOS`: Firebase Console'dan debug token.
- `EXPO_PUBLIC_IOS_TEAM_ID`: Apple Developer hesabının Team ID'si.
- `EXPO_PUBLIC_ANDROID_CERT_HASH`: APK imza sertifikasının SHA-256 (FreeRASP için).

## 2. EAS proje kurulumu (bir kez)

```bash
cd mobile/mtu-yoklama
eas login
eas init     # Expo projesi oluşturulur, project id app.json'a eklenir
```

## 3. Development build (test için)

```bash
# Android:
eas build --profile development --platform android
# → bulutta build, APK linki email ile gelir, telefona indir + kur

# Yerel alternatif:
npx expo prebuild --clean
npx expo run:android
```

## 4. Preview build (internal testing)

```bash
eas build --profile preview --platform android
# Internal distribution — APK link ile paylaşılır
```

## 5. Production build + Store submit

### Android → Google Play

```bash
eas build --profile production --platform android    # AAB üretir
eas submit --platform android --latest                # Play Console'a yükler (internal track)
```

`eas.json` içinde `submit.production.android.serviceAccountKeyPath` → Google Play Service Account JSON dosyasının path'i. Bu dosyayı üret ve projeye koy (git ignore — `google-play-service-account.json`).

### iOS → App Store

```bash
eas build --profile production --platform ios        # IPA üretir
eas submit --platform ios --latest                    # App Store Connect'e yükler
```

İlk kez: `eas credentials` ile provisioning profile ve distribution certificate oluştur.

## 6. Release checklist

- [ ] `app.json` `version` ve `ios.buildNumber` / `android.versionCode` artırıldı (production profile `autoIncrement: true` otomatik yapar)
- [ ] `EXPO_PUBLIC_API_URL` production backend'e işaret ediyor
- [ ] AppCheck debug token'ları production build'de **yok** (debug tokens sadece dev için)
- [ ] `EXPO_PUBLIC_ANDROID_CERT_HASH` prod APK'nın gerçek SHA-256 hash'i ile doldurulmuş (FreeRASP integrity check)
- [ ] FreeRASP production modda çalışıyor (release build'de `__DEV__ === false`)
- [ ] Firebase Console'da production SHA-256 hash'i AppCheck kayıtlarına eklenmiş
- [ ] Dil desteği 4 dilde (TR/EN/FR/AR) render ediliyor, RTL Arabic layout doğru
- [ ] Play Console / App Store Connect zorunlu meta-data'lar (screenshot, gizlilik politikası, yaş kısıtlaması) dolduruldu

## 7. Yerel test (dev build ile)

Detaylar için `.env.local.example` dosyasına bak. Özet:

```bash
# 1. Backend'i bilgisayarda çalıştır:
#    cd backend/UniversiteYoklamaAPI && dotnet run
# 2. LAN IP'i öğren: ipconfig (Windows)
# 3. .env.local oluştur + EXPO_PUBLIC_API_URL değerini yaz
# 4. Dev build kur:
cd mobile/mtu-yoklama
npm install
npx expo prebuild --clean
npx expo run:android  # emulator veya USB telefon
```

**Not:** Telefon/emulator backend ile aynı Wi-Fi'de olmalı.
