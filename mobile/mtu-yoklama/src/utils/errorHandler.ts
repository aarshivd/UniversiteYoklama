import Toast from 'react-native-toast-message';
import { getErrorMessage } from '@/types/api.types';
import i18n from '@/i18n';

// Backend'den gelen uzun Türkçe mesajları kısa i18n key'lerine map'le.
// Toast 50 karakterden uzun mesajlarda okunaksız olduğu için kullanıcıya kısa,
// net karşılık göster.
const MESSAGE_SHORTCUTS: Record<string, string> = {
  'Bu email adresi zaten kayıtlı ve doğrulanmış.': 'auth.emailAlreadyVerifiedShort',
  'Bu cihaz başka bir kullanıcıya kayıtlı. Cihaz değişiklik talebi oluşturmanız gerekiyor.': 'auth.deviceConflictShort',
  'Eğer bu e-posta adresine kayıtlı bir hesap varsa, doğrulama kodu gönderildi.': 'auth.codeSentMaskedShort',
};

export function shortenErrorMessage(raw: string): string {
  const key = MESSAGE_SHORTCUTS[raw];
  return key ? i18n.t(key) : raw;
}

export function handleApiError(error: unknown): void {
  const message = getErrorMessage(error);
  Toast.show({
    type: 'error',
    text1: i18n.t('common.error'),
    text2: shortenErrorMessage(message),
  });
}
