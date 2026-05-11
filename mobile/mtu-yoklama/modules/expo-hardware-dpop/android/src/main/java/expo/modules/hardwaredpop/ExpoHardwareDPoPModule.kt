package expo.modules.hardwaredpop

import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyInfo
import android.security.keystore.KeyProperties
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.Promise
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.Signature
import java.security.interfaces.ECPublicKey
import java.security.spec.ECGenParameterSpec
import android.util.Base64
import org.json.JSONObject

private const val KEY_ALIAS = "edu.mtu.yoklama.dpop.hw"
private const val ANDROID_KEYSTORE = "AndroidKeyStore"

class ExpoHardwareDPoPModule : Module() {

  override fun definition() = ModuleDefinition {
    Name("ExpoHardwareDPoP")

    AsyncFunction("generateKey") { promise: Promise ->
      try {
        if (keyExists()) {
          // Check if existing key is biometric-gated. Such keys throw UserNotAuthenticatedException
          // on sign() without a prior BiometricPrompt — which silently breaks DPoP on login.
          // Keys persist across app reinstalls in AndroidKeyStore, so we must handle this.
          val isBiometricGated = try {
            val ks = KeyStore.getInstance(ANDROID_KEYSTORE).also { it.load(null) }
            val entry = ks.getEntry(KEY_ALIAS, null) as? KeyStore.PrivateKeyEntry
            if (entry != null) {
              val factory = KeyFactory.getInstance(entry.privateKey.algorithm, ANDROID_KEYSTORE)
              val info = factory.getKeySpec(entry.privateKey, KeyInfo::class.java) as KeyInfo
              info.isUserAuthenticationRequired
            } else false
          } catch (_: Exception) { false }

          if (!isBiometricGated) {
            promise.resolve(null)
            return@AsyncFunction
          }
          // Biometric-gated key found — delete so we can regenerate without auth requirement.
          val ks = KeyStore.getInstance(ANDROID_KEYSTORE).also { it.load(null) }
          ks.deleteEntry(KEY_ALIAS)
        }

        val kpg = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, ANDROID_KEYSTORE)
        val specBuilder = KeyGenParameterSpec.Builder(
          KEY_ALIAS,
          KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY
        )
          .setDigests(KeyProperties.DIGEST_SHA256)
          .setAlgorithmParameterSpec(ECGenParameterSpec("secp256r1"))
          .setUserAuthenticationRequired(false)

        // Try StrongBox (physically separate security chip), fall back to TEE
        try {
          specBuilder.setIsStrongBoxBacked(true)
        } catch (_: Exception) {
          // StrongBox not available on this device — TEE used instead
        }

        kpg.initialize(specBuilder.build())
        kpg.generateKeyPair()
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject("KEY_GEN_FAILED", e.message ?: "Key generation failed", e)
      }
    }

    AsyncFunction("getPublicJwk") { promise: Promise ->
      try {
        val ks = KeyStore.getInstance(ANDROID_KEYSTORE).also { it.load(null) }
        val entry = ks.getEntry(KEY_ALIAS, null) as? KeyStore.PrivateKeyEntry
          ?: throw Exception("Key not found — call generateKey() first")
        val pubKey = entry.certificate.publicKey as ECPublicKey
        val point = pubKey.w
        // ECPoint coordinates — P-256 is 32 bytes each
        fun encodeCoord(bi: java.math.BigInteger): String {
          val raw = bi.toByteArray()
          val padded = ByteArray(32)
          val src = if (raw.size > 32) raw.copyOfRange(raw.size - 32, raw.size) else raw
          src.copyInto(padded, 32 - src.size)
          return Base64.encodeToString(padded, Base64.NO_WRAP or Base64.URL_SAFE or Base64.NO_PADDING)
        }
        val jwk = JSONObject().apply {
          put("kty", "EC")
          put("crv", "P-256")
          put("x", encodeCoord(point.affineX))
          put("y", encodeCoord(point.affineY))
        }
        promise.resolve(jwk.toString())
      } catch (e: Exception) {
        promise.reject("GET_JWK_FAILED", e.message ?: "getPublicJwk failed", e)
      }
    }

    AsyncFunction("sign") { messageBase64url: String, promise: Promise ->
      try {
        val ks = KeyStore.getInstance(ANDROID_KEYSTORE).also { it.load(null) }
        val entry = ks.getEntry(KEY_ALIAS, null) as? KeyStore.PrivateKeyEntry
          ?: throw Exception("Key not found — call generateKey() first")
        val sig = Signature.getInstance("SHA256withECDSA").also {
          it.initSign(entry.privateKey)
          // messageBase64url is the raw message bytes encoded as base64url
          val msgBytes = Base64.decode(
            messageBase64url.replace('-', '+').replace('_', '/'),
            Base64.DEFAULT
          )
          it.update(msgBytes)
        }
        val derSig = sig.sign()
        // Convert DER-encoded ECDSA signature to raw R||S (64 bytes) for JWT
        val rawSig = derToRawP256(derSig)
        val result = Base64.encodeToString(rawSig, Base64.NO_WRAP or Base64.URL_SAFE or Base64.NO_PADDING)
        promise.resolve(result)
      } catch (e: Exception) {
        promise.reject("SIGN_FAILED", e.message ?: "sign failed", e)
      }
    }

    AsyncFunction("isHardwareBacked") { promise: Promise ->
      try {
        val ks = KeyStore.getInstance(ANDROID_KEYSTORE).also { it.load(null) }
        // If key exists in AndroidKeyStore it is always TEE or StrongBox backed
        promise.resolve(keyExists())
      } catch (e: Exception) {
        promise.resolve(false)
      }
    }

    AsyncFunction("deleteKey") { promise: Promise ->
      try {
        val ks = KeyStore.getInstance(ANDROID_KEYSTORE).also { it.load(null) }
        if (ks.containsAlias(KEY_ALIAS)) ks.deleteEntry(KEY_ALIAS)
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject("DELETE_FAILED", e.message ?: "deleteKey failed", e)
      }
    }

    // ─── Phase 1+ stub'ları — sırayla doldurulacak ─────────────────────────

    /**
     * Phase 1: Cihazın hardware key güvenlik seviyesini döndürür.
     * - StrongBox (API 28+): fiziksel ayrı güvenlik çipi (Pixel 3+, Samsung S20+)
     * - TEE (API 23+): Trusted Execution Environment (eski cihazlar)
     * - Software: AndroidKeyStore yok veya key SW backed
     *
     * KeyInfo.getSecurityLevel() API 31+ (Android 12+); öncesinde isInsideSecureHardware kullan.
     */
    AsyncFunction("getSecurityLevel") { promise: Promise ->
      try {
        if (!keyExists()) {
          promise.resolve(mapOf(
            "level" to "software",
            "isStrongBox" to false,
            "isUserAuthenticationRequired" to false,
          ))
          return@AsyncFunction
        }
        val ks = KeyStore.getInstance(ANDROID_KEYSTORE).also { it.load(null) }
        val entry = ks.getEntry(KEY_ALIAS, null) as? KeyStore.PrivateKeyEntry
          ?: throw Exception("Key entry not found")
        val factory = KeyFactory.getInstance(entry.privateKey.algorithm, ANDROID_KEYSTORE)
        val info = factory.getKeySpec(entry.privateKey, KeyInfo::class.java) as KeyInfo

        // API 31+ (Android 12): KeyInfo.getSecurityLevel() net seviye verir
        // Daha eski API: isInsideSecureHardware boolean (TEE veya yok)
        var level = "software"
        var isStrongBox = false
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          val securityLevel = info.securityLevel
          when (securityLevel) {
            KeyProperties.SECURITY_LEVEL_STRONGBOX -> { level = "strongbox"; isStrongBox = true }
            KeyProperties.SECURITY_LEVEL_TRUSTED_ENVIRONMENT -> level = "tee"
            KeyProperties.SECURITY_LEVEL_SOFTWARE -> level = "software"
            else -> level = if (info.isInsideSecureHardware) "tee" else "software"
          }
        } else {
          @Suppress("DEPRECATION")
          level = if (info.isInsideSecureHardware) "tee" else "software"
        }

        promise.resolve(mapOf(
          "level" to level,
          "isStrongBox" to isStrongBox,
          "isUserAuthenticationRequired" to info.isUserAuthenticationRequired,
        ))
      } catch (e: Exception) {
        promise.reject("GET_SECURITY_LEVEL_FAILED", e.message ?: "getSecurityLevel failed", e)
      }
    }

    /**
     * Phase 4: Android Key Attestation — Google HW CA'ya kadar uzanan X.509 cert chain üretir.
     *
     * KeyGenParameterSpec.setAttestationChallenge(challenge) çağrıldığında AndroidKeyStore
     * key oluşturulduğu sırada Google HW Attestation Root CA'ya bağlı bir certificate chain
     * üretir. Leaf certificate'in özel extension'ında (OID 1.3.6.1.4.1.11129.2.1.17):
     *   - attestationChallenge (replay koruması)
     *   - keymasterSecurityLevel (StrongBox/TEE/Software)
     *   - attestationApplicationId (paket adı doğrulama)
     * bilgileri yer alır.
     *
     * Backend AttestationService.ValidateAndroidAsync() bu zinciri Google root cert ile
     * doğrular ve security level + challenge eşleşmesi kontrol eder.
     *
     * Phase 3 biyometrik gating'i koruruz (her sign için user auth gerektirir).
     *
     * @param challengeB64 Backend'in /api/auth/attestation-challenge endpoint'inden gelen base64url nonce
     * @return PEM-encoded X.509 certificate chain (leaf → intermediate → ... → Google HW Root)
     */
    AsyncFunction("attestKey") { challengeB64: String, promise: Promise ->
      try {
        val challenge = Base64.decode(
          challengeB64.replace('-', '+').replace('_', '/'),
          Base64.NO_WRAP or Base64.NO_PADDING
        )

        // Eski key'i sil — attestation challenge ile yeniden üretilecek
        val ks = KeyStore.getInstance(ANDROID_KEYSTORE).also { it.load(null) }
        if (ks.containsAlias(KEY_ALIAS)) ks.deleteEntry(KEY_ALIAS)

        val builder = KeyGenParameterSpec.Builder(
          KEY_ALIAS,
          KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY
        )
          .setDigests(KeyProperties.DIGEST_SHA256)
          .setAlgorithmParameterSpec(ECGenParameterSpec("secp256r1"))
          .setAttestationChallenge(challenge)
          // Phase 3 biyometrik gating'i koru
          .setUserAuthenticationRequired(true)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          builder.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
          builder.setInvalidatedByBiometricEnrollment(true)
        }
        // StrongBox tercih et — en güçlü attestation chain'i verir
        try {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            builder.setIsStrongBoxBacked(true)
          }
        } catch (_: Exception) { /* TEE fallback */ }

        val kpg = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, ANDROID_KEYSTORE)
        kpg.initialize(builder.build())
        kpg.generateKeyPair()

        // Cert chain export (leaf → intermediate → ... → Google HW root)
        val chain = ks.getCertificateChain(KEY_ALIAS)
          ?: throw Exception("Certificate chain alınamadı")

        val pem = StringBuilder()
        for (cert in chain) {
          val der = cert.encoded
          val b64 = Base64.encodeToString(der, Base64.NO_WRAP)
          // 64-char satırlar
          val chunked = b64.chunked(64).joinToString("\n")
          pem.append("-----BEGIN CERTIFICATE-----\n")
          pem.append(chunked)
          pem.append("\n-----END CERTIFICATE-----\n")
        }

        promise.resolve(mapOf(
          "format" to "android-x509",
          "payload" to pem.toString(),
        ))
      } catch (e: Exception) {
        promise.reject("ATTEST_FAILED", e.message ?: "attestKey failed", e)
      }
    }

    /**
     * Phase 3: DPoP key'i biyometrik gating ile yeniden üret.
     *
     * Etki: setUserAuthenticationRequired(true) → key her sign() öncesi user auth gerektirir.
     * setInvalidatedByBiometricEnrollment(true) → yeni parmak izi kayıt olunca key kullanılamaz hâle gelir
     * → cihaz çalınmaya karşı koruma.
     *
     * NOT: Bu method'u çağırmadan önce kullanıcıya BiometricPrompt göstermek gerekir;
     * key oluşturma kendisi auth gerektirmez ama sonraki sign() çağrıları gerektirir.
     */
    AsyncFunction("regenerateWithBiometric") { invalidateOnEnrollment: Boolean, promise: Promise ->
      try {
        val ks = KeyStore.getInstance(ANDROID_KEYSTORE).also { it.load(null) }
        if (ks.containsAlias(KEY_ALIAS)) ks.deleteEntry(KEY_ALIAS)

        val builder = KeyGenParameterSpec.Builder(
          KEY_ALIAS,
          KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY
        )
          .setDigests(KeyProperties.DIGEST_SHA256)
          .setAlgorithmParameterSpec(ECGenParameterSpec("secp256r1"))
          .setUserAuthenticationRequired(true)

        // API 30+: setUserAuthenticationParameters with biometric strong
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          builder.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
        } else {
          @Suppress("DEPRECATION")
          builder.setUserAuthenticationValidityDurationSeconds(-1)  // her sign için auth
        }

        // API 24+: yeni biyometri kayıt edilince key invalidate olsun
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
          builder.setInvalidatedByBiometricEnrollment(invalidateOnEnrollment)
        }

        // StrongBox tercih et (fiziksel ayrı çip), fallback TEE
        try {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            builder.setIsStrongBoxBacked(true)
          }
        } catch (_: Exception) { /* StrongBox yok, TEE kullan */ }

        val kpg = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, ANDROID_KEYSTORE)
        kpg.initialize(builder.build())
        kpg.generateKeyPair()
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject("REGEN_BIOMETRIC_FAILED", e.message ?: "regenerateWithBiometric failed", e)
      }
    }

    /**
     * Phase 3: Cihazda biyometrik kayıt (parmak izi / Face ID / iris) var mı.
     * BiometricManager.canAuthenticate(BIOMETRIC_STRONG) →
     *   BIOMETRIC_SUCCESS: var ve kullanıma hazır
     *   diğerleri: yok / kayıt yapılmamış / donanım yok / güvensiz
     */
    AsyncFunction("isBiometryAvailable") { promise: Promise ->
      try {
        val ctx = appContext.reactContext
          ?: return@AsyncFunction promise.resolve(false)
        val bm = androidx.biometric.BiometricManager.from(ctx)
        val canAuth = bm.canAuthenticate(
          androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG
        )
        promise.resolve(canAuth == androidx.biometric.BiometricManager.BIOMETRIC_SUCCESS)
      } catch (e: Exception) {
        promise.resolve(false)
      }
    }
  }

  private fun keyExists(): Boolean {
    val ks = KeyStore.getInstance(ANDROID_KEYSTORE).also { it.load(null) }
    return ks.containsAlias(KEY_ALIAS)
  }

  // DER ECDSA → raw R||S (each 32 bytes, big-endian, zero-padded)
  private fun derToRawP256(der: ByteArray): ByteArray {
    var pos = 2 // skip SEQUENCE tag + length
    // R
    pos++ // INTEGER tag
    val rLen = der[pos++].toInt() and 0xff
    val r = der.copyOfRange(pos, pos + rLen)
    pos += rLen
    // S
    pos++ // INTEGER tag
    val sLen = der[pos++].toInt() and 0xff
    val s = der.copyOfRange(pos, pos + sLen)

    fun pad32(b: ByteArray): ByteArray {
      val out = ByteArray(32)
      val src = if (b.size > 32) b.copyOfRange(b.size - 32, b.size) else b
      src.copyInto(out, 32 - src.size)
      return out
    }
    return pad32(r) + pad32(s)
  }
}
