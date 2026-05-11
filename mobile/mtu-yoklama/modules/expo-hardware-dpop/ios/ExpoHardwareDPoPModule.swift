import ExpoModulesCore
import Foundation
import Security
import CryptoKit
import LocalAuthentication
import DeviceCheck

private let keyTag = "edu.mtu.yoklama.dpop.hw"
private let keyTagData = keyTag.data(using: .utf8)!

public class ExpoHardwareDPoPModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ExpoHardwareDPoP")

    AsyncFunction("generateKey") { (promise: Promise) in
      if self.keyExists() {
        promise.resolve(nil)
        return
      }
      do {
        try self.createSecureEnclaveKey()
        promise.resolve(nil)
      } catch {
        promise.reject("KEY_GEN_FAILED", error.localizedDescription)
      }
    }

    AsyncFunction("getPublicJwk") { (promise: Promise) in
      guard let key = self.loadKey() else {
        promise.reject("KEY_NOT_FOUND", "Key not found — call generateKey() first")
        return
      }
      do {
        let jwkString = try self.publicKeyToJwkString(key)
        promise.resolve(jwkString)
      } catch {
        promise.reject("GET_JWK_FAILED", error.localizedDescription)
      }
    }

    AsyncFunction("sign") { (messageBase64url: String, promise: Promise) in
      guard let key = self.loadKey() else {
        promise.reject("KEY_NOT_FOUND", "Key not found — call generateKey() first")
        return
      }
      do {
        // Decode base64url message
        var b64 = messageBase64url
          .replacingOccurrences(of: "-", with: "+")
          .replacingOccurrences(of: "_", with: "/")
        while b64.count % 4 != 0 { b64 += "=" }
        guard let msgData = Data(base64Encoded: b64) else {
          throw NSError(domain: "ExpoHardwareDPoP", code: -1, userInfo: [NSLocalizedDescriptionKey: "Invalid base64url message"])
        }

        // Sign using Secure Enclave P-256 key (SHA-256 hash applied by SecKeyCreateSignature)
        var error: Unmanaged<CFError>?
        guard let sigDER = SecKeyCreateSignature(
          key,
          .ecdsaSignatureMessageX962SHA256,
          msgData as CFData,
          &error
        ) as Data? else {
          throw (error!.takeRetainedValue() as Error)
        }

        // Convert DER → raw R||S (64 bytes)
        let rawSig = try self.derToRaw(sigDER)
        let result = rawSig.base64EncodedString()
          .replacingOccurrences(of: "+", with: "-")
          .replacingOccurrences(of: "/", with: "_")
          .replacingOccurrences(of: "=", with: "")
        promise.resolve(result)
      } catch {
        promise.reject("SIGN_FAILED", error.localizedDescription)
      }
    }

    AsyncFunction("isHardwareBacked") { (promise: Promise) in
      promise.resolve(self.keyExists())
    }

    AsyncFunction("deleteKey") { (promise: Promise) in
      let query: [CFString: Any] = [
        kSecClass: kSecClassKey,
        kSecAttrApplicationTag: keyTagData,
        kSecAttrKeyType: kSecAttrKeyTypeECSECPrimeRandom,
      ]
      let status = SecItemDelete(query as CFDictionary)
      if status == errSecSuccess || status == errSecItemNotFound {
        promise.resolve(nil)
      } else {
        promise.reject("DELETE_FAILED", "SecItemDelete status: \(status)")
      }
    }

    // ─── Phase 1+ stub'ları — sırayla doldurulacak ─────────────────────────

    /// Phase 1: Cihazın hardware key güvenlik seviyesini döndürür.
    /// iOS'ta key Secure Enclave'de oluşturulduysa kSecAttrTokenIDSecureEnclave attribute'ü taşır;
    /// loadKey() başarılı olursa key SE'dedir. Aksi hâlde key yok veya yazılım fallback.
    AsyncFunction("getSecurityLevel") { (promise: Promise) in
      let exists = self.keyExists()
      let level = exists ? "secure_enclave" : "software"
      promise.resolve([
        "level": level,
        "isStrongBox": false,  // iOS karşılığı yok
        "isUserAuthenticationRequired": exists,
      ])
    }

    /**
     * Phase 5: iOS App Attest — DCAppAttestService ile cihaz/uygulama gerçekliği kanıtı.
     *
     * Akış:
     * 1. DCAppAttestService.shared.generateKey { keyId } — A12+ chip'lerde Secure Enclave key üretir
     * 2. clientDataHash = SHA256(challenge) hesapla
     * 3. attestKey(keyId, clientDataHash:) — CBOR attestation döner
     *    Apple App Attest root cert ile imzalı + AAGUID + nonce + counter
     * 4. Backend AppleAppAttestRoot CA ile doğrular, AAGUID/environment + nonce match
     *
     * NOT: iOS 14.0+ ve A12+ Bionic chip gerekir. Simulator'da DCAppAttestService.isSupported = false.
     */
    AsyncFunction("attestKey") { (challengeB64: String, promise: Promise) in
      if #available(iOS 14.0, *) {
        guard DCAppAttestService.shared.isSupported else {
          promise.reject("APPATTEST_NOT_SUPPORTED",
            "Cihaz App Attest desteklemiyor (iOS 14+ ve A12 Bionic+ gerekli; simulator değil)")
          return
        }

        // challenge: base64url → Data
        var b64 = challengeB64
          .replacingOccurrences(of: "-", with: "+")
          .replacingOccurrences(of: "_", with: "/")
        while b64.count % 4 != 0 { b64 += "=" }
        guard let challengeData = Data(base64Encoded: b64) else {
          promise.reject("INVALID_CHALLENGE", "Challenge base64url parse edilemedi")
          return
        }

        DCAppAttestService.shared.generateKey { keyId, error in
          if let error = error {
            promise.reject("APPATTEST_KEY_GEN_FAILED", error.localizedDescription)
            return
          }
          guard let keyId = keyId else {
            promise.reject("APPATTEST_KEY_GEN_FAILED", "keyId nil")
            return
          }

          let clientDataHash = Data(SHA256.hash(data: challengeData))

          DCAppAttestService.shared.attestKey(keyId, clientDataHash: clientDataHash) { attestation, attErr in
            if let attErr = attErr {
              promise.reject("APPATTEST_ATTEST_FAILED", attErr.localizedDescription)
              return
            }
            guard let attestation = attestation else {
              promise.reject("APPATTEST_ATTEST_FAILED", "attestation nil")
              return
            }

            // CBOR data → base64 (URL-safe değil, çünkü CBOR binary; backend Convert.FromBase64String ile parse edecek)
            let payloadB64 = attestation.base64EncodedString()
            promise.resolve([
              "format": "ios-appattest",
              "payload": payloadB64,
              "keyId": keyId,
            ])
          }
        }
      } else {
        promise.reject("APPATTEST_UNAVAILABLE", "iOS 14.0+ gerekli")
      }
    }

    /// Phase 3: DPoP key'i biyometrik gating ile yeniden üret.
    ///
    /// Etki: SecAccessControl flag'leri ile key'in kullanımı biyometriye bağlanır:
    /// - .privateKeyUsage: SecKeyCreateSignature öncesi user auth gerekli
    /// - .biometryCurrentSet: yeni biyometri kayıt olunca key invalid olur (theft koruması)
    /// - .biometryAny: hangi biyometri olursa kabul (invalidateOnEnrollment=false)
    AsyncFunction("regenerateWithBiometric") { (invalidateOnEnrollment: Bool, promise: Promise) in
      do {
        // Eski key'i sil
        let delQuery: [CFString: Any] = [
          kSecClass: kSecClassKey,
          kSecAttrApplicationTag: keyTagData,
          kSecAttrKeyType: kSecAttrKeyTypeECSECPrimeRandom,
        ]
        SecItemDelete(delQuery as CFDictionary)

        // Yeni access control flags
        let flags: SecAccessControlCreateFlags = invalidateOnEnrollment
          ? [.privateKeyUsage, .biometryCurrentSet]
          : [.privateKeyUsage, .biometryAny]

        var accessError: Unmanaged<CFError>?
        guard let access = SecAccessControlCreateWithFlags(
          kCFAllocatorDefault,
          kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
          flags,
          &accessError
        ) else {
          throw (accessError!.takeRetainedValue() as Error)
        }

        let attrs: [CFString: Any] = [
          kSecAttrKeyType:         kSecAttrKeyTypeECSECPrimeRandom,
          kSecAttrKeySizeInBits:   256,
          kSecAttrTokenID:         kSecAttrTokenIDSecureEnclave,
          kSecPrivateKeyAttrs: [
            kSecAttrIsPermanent:       true,
            kSecAttrApplicationTag:    keyTagData,
            kSecAttrAccessControl:     access,
          ] as [CFString: Any],
        ]

        var keyError: Unmanaged<CFError>?
        guard SecKeyCreateRandomKey(attrs as CFDictionary, &keyError) != nil else {
          throw (keyError!.takeRetainedValue() as Error)
        }
        promise.resolve(nil)
      } catch {
        promise.reject("REGEN_BIOMETRIC_FAILED", error.localizedDescription)
      }
    }

    /// Phase 3: Cihazda Touch ID/Face ID kayıt var mı.
    /// LAContext.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics) →
    ///   true: biyometri kayıtlı ve kullanıma hazır
    ///   false: yok / kayıt yapılmamış / donanım yok
    AsyncFunction("isBiometryAvailable") { (promise: Promise) in
      let context = LAContext()
      var error: NSError?
      let canEval = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
      promise.resolve(canEval)
    }
  }

  // MARK: - Private helpers

  private func keyExists() -> Bool {
    return loadKey() != nil
  }

  private func createSecureEnclaveKey() throws {
    var accessError: Unmanaged<CFError>?
    guard let access = SecAccessControlCreateWithFlags(
      kCFAllocatorDefault,
      kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
      .privateKeyUsage,
      &accessError
    ) else {
      throw (accessError!.takeRetainedValue() as Error)
    }

    let attrs: [CFString: Any] = [
      kSecAttrKeyType:         kSecAttrKeyTypeECSECPrimeRandom,
      kSecAttrKeySizeInBits:   256,
      kSecAttrTokenID:         kSecAttrTokenIDSecureEnclave,
      kSecPrivateKeyAttrs: [
        kSecAttrIsPermanent:       true,
        kSecAttrApplicationTag:    keyTagData,
        kSecAttrAccessControl:     access,
      ] as [CFString: Any],
    ]

    var keyError: Unmanaged<CFError>?
    guard SecKeyCreateRandomKey(attrs as CFDictionary, &keyError) != nil else {
      throw (keyError!.takeRetainedValue() as Error)
    }
  }

  private func loadKey() -> SecKey? {
    let query: [CFString: Any] = [
      kSecClass:                kSecClassKey,
      kSecAttrApplicationTag:   keyTagData,
      kSecAttrKeyType:          kSecAttrKeyTypeECSECPrimeRandom,
      kSecAttrKeyClass:         kSecAttrKeyClassPrivate,
      kSecReturnRef:            true,
    ]
    var result: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &result)
    guard status == errSecSuccess else { return nil }
    return (result as! SecKey)
  }

  private func publicKeyToJwkString(_ privateKey: SecKey) throws -> String {
    guard let publicKey = SecKeyCopyPublicKey(privateKey) else {
      throw NSError(domain: "ExpoHardwareDPoP", code: -1, userInfo: [NSLocalizedDescriptionKey: "Cannot extract public key"])
    }
    var error: Unmanaged<CFError>?
    guard let pubKeyData = SecKeyCopyExternalRepresentation(publicKey, &error) as Data? else {
      throw (error!.takeRetainedValue() as Error)
    }
    // Uncompressed point: 0x04 || X (32 bytes) || Y (32 bytes)
    guard pubKeyData.count == 65, pubKeyData[0] == 0x04 else {
      throw NSError(domain: "ExpoHardwareDPoP", code: -2, userInfo: [NSLocalizedDescriptionKey: "Unexpected public key format"])
    }
    let x = pubKeyData[1..<33].base64EncodedString()
      .replacingOccurrences(of: "+", with: "-")
      .replacingOccurrences(of: "/", with: "_")
      .replacingOccurrences(of: "=", with: "")
    let y = pubKeyData[33..<65].base64EncodedString()
      .replacingOccurrences(of: "+", with: "-")
      .replacingOccurrences(of: "/", with: "_")
      .replacingOccurrences(of: "=", with: "")
    return "{\"kty\":\"EC\",\"crv\":\"P-256\",\"x\":\"\(x)\",\"y\":\"\(y)\"}"
  }

  // DER SEQUENCE { INTEGER r, INTEGER s } → 64-byte raw R||S
  private func derToRaw(_ der: Data) throws -> Data {
    var pos = 2 // skip SEQUENCE tag + length
    guard der[pos] == 0x02 else { throw NSError(domain: "ExpoHardwareDPoP", code: -3, userInfo: nil) }
    pos += 1
    let rLen = Int(der[pos]); pos += 1
    let r = der[pos..<(pos + rLen)]; pos += rLen
    guard der[pos] == 0x02 else { throw NSError(domain: "ExpoHardwareDPoP", code: -4, userInfo: nil) }
    pos += 1
    let sLen = Int(der[pos]); pos += 1
    let s = der[pos..<(pos + sLen)]

    func pad32(_ d: Data) -> Data {
      var bytes = Array(d)
      if bytes.count > 32 { bytes = Array(bytes.suffix(32)) }
      while bytes.count < 32 { bytes.insert(0, at: 0) }
      return Data(bytes)
    }
    return pad32(Data(r)) + pad32(Data(s))
  }
}
