/**
 * Native passkey hata kodlarından kullanıcı dostu mesajlara mapping.
 *
 * Android Credential Manager API (react-native-passkey 3.3.2):
 *   - 50152: RP ID cannot be validated (assetlinks.json eksik / RP ID localhost/IP)
 *   - 50100: User cancelled
 *   - 50113: No credential available / No create options
 *   - 50154: No credential found
 *
 * iOS AuthenticationServices:
 *   - 25026: Authenticator failure (Secure Enclave erişimi yok)
 *   - NotAllowedError: Permission denied veya timeout
 *   - InvalidStateError: Aynı authenticator zaten kayıtlı
 *   - SecurityError: Origin / HTTPS sorunları
 */

export type PasskeyErrorAction = 'retry' | 'support' | 'change-device' | 'settings';

export interface MappedPasskeyError {
  i18nKey: string;
  /** Türkçe fallback mesajı — i18n key bulunmazsa kullanılır. */
  fallbackMessage: string;
  /** Kullanıcıya gösterilecek aksiyon türü (button label localize edilir). */
  actionType: PasskeyErrorAction;
}

export function mapPasskeyError(raw: unknown): MappedPasskeyError {
  const code = typeof raw === 'string'
    ? raw
    : raw instanceof Error
      ? raw.message
      : String((raw as { code?: string } | null)?.code ?? raw ?? '');

  const lower = code.toLowerCase();

  if (code.includes('50152') || lower.includes('rp id cannot be validated')) {
    return {
      i18nKey: 'errors.passkey.rpIdInvalid',
      fallbackMessage:
        'Bu uygulama sürümü biyometrik kaydı tamamlayamadı (RP ID doğrulanamadı). ' +
        'Lütfen mağazadan uygulamayı güncelleyin veya BT ekibine başvurun.',
      actionType: 'support',
    };
  }

  if (code.includes('50100') || lower.includes('cancelled')) {
    return {
      i18nKey: 'errors.passkey.userCancelled',
      fallbackMessage: 'Biyometrik onay iptal edildi.',
      actionType: 'retry',
    };
  }

  if (code.includes('50113') || lower.includes('no credential') || lower.includes('no options')) {
    return {
      i18nKey: 'errors.passkey.noOptions',
      fallbackMessage:
        'Cihaz güvenlik konfigürasyonu uyuşmadı. Cihaz değiştirme talebi oluşturabilirsiniz.',
      actionType: 'change-device',
    };
  }

  if (code.includes('25026') || lower.includes('securityerror') || lower.includes('authenticator failure')) {
    return {
      i18nKey: 'errors.passkey.securityFailure',
      fallbackMessage:
        'Biyometrik servise ulaşılamadı. iOS: Ayarlar → Face ID, Android: Ekran kilidi kontrol edin.',
      actionType: 'settings',
    };
  }

  if (lower.includes('notallowederror')) {
    return {
      i18nKey: 'errors.passkey.notAllowed',
      fallbackMessage: 'Biyometrik onay alınamadı veya zaman aşımı.',
      actionType: 'retry',
    };
  }

  if (lower.includes('invalidstateerror') || lower.includes('already registered')) {
    return {
      i18nKey: 'errors.passkey.alreadyRegistered',
      fallbackMessage: 'Bu cihaz zaten kayıtlı.',
      actionType: 'change-device',
    };
  }

  return {
    i18nKey: 'errors.passkey.unknown',
    fallbackMessage: code || 'Beklenmeyen bir hata oluştu. Tekrar deneyin.',
    actionType: 'retry',
  };
}
