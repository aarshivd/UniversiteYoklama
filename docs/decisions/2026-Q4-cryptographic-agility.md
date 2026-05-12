# Cryptographic Agility — EdDSA (Ed25519) Opsiyonu

> **Madde:** S-BL-4  
> **Sprint:** Q4 Sprint 3  
> **Durum:** Design phase — Ed25519 desteği iOS Secure Enclave kısıtı nedeniyle sınırlı

---

## Mevcut Durum

Tüm DPoP key'leri ES256 (P-256, ECDSA). JWT imzalama HS256.

---

## Ed25519 Avantajları

- Daha küçük imza: 64 byte vs 64-72 byte (P-256 DER encoding)
- Daha hızlı verify: ~10x P-256'ya göre
- Daha basit implementasyon: cofactor yok, nonce-misuse resistant
- Side-channel direnci: sabit-zamanlı operasyon

---

## Platform Kısıtları

| Platform | Ed25519 HW Desteği | Not |
|----------|--------------------|-----|
| Android Keystore | ✅ API 31+ | StrongBox + TEE |
| iOS Secure Enclave | ❌ | Sadece P-256 (secp256r1) |
| Windows TPM 2.0 | ✅ | TPM 2.0 spec |
| Web Crypto API | ✅ | SubtleCrypto.generateKey Ed25519 (Chrome 113+) |

**iOS blocker:** Secure Enclave P-256'ya kilitli. Ed25519 key'ler software'de oluşturulur → hardware backing kaybı → StrictMode'da BLOCK.

---

## Tasarım: Dual Algorithm Support

### Backend — JWT

`appsettings.json` yeni key:
```json
"Jwt": {
  "Algorithm": "HS256",
  "SupportedAlgorithms": ["HS256", "Ed25519"]
}
```

`AddAuthentication` → `TokenValidationParameters.ValidAlgorithms = ["HS256", "Ed25519"]`

### DPoP — ES256 + Ed25519

`DPoPValidationMiddleware.cs`:
```csharp
private static readonly HashSet<string> SupportedAlgorithms = new() { "ES256", "EdDSA" };
```

Client `cnf.jkt` — Ed25519 key thumbprint (RFC 7638 compatible).

### Mobile

Android: `KeyGenParameterSpec.Builder` → `KEY_ALGORITHM_EC` (P-256) veya `KEY_ALGORITHM_OKP` (Ed25519, API 31+).  
iOS: P-256 Secure Enclave (değişmiyor).

---

## Geçiş Stratejisi

1. Backend: Ed25519 JWT doğrulama ekle (yeni token'lar HS256, eski'ler de geçerli)
2. DPoP: EdDSA algorithm kabul et
3. Android 12+ cihazlar: Ed25519 DPoP key üret
4. iOS: P-256 kalmaya devam eder (hardware backing korunur)
5. 6 ay sonra: HS256 JWT imzalama → HMAC-SHA512 veya ES256 geçiş değerlendir

---

## Karar

**Q4 Sprint 3'te:** Android Ed25519 DPoP key + dual-algorithm backend. iOS P-256 değişmez.  
**JWT imzalama:** HS256 → ES256 geçişi Q1 2027 değerlendirmesine bırakıldı (key rotation karmaşıklığı).
