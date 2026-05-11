import { useCallback } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

export type BiometricAction =
  | 'logout'
  | 'finalize'
  | 'block_start'
  | 'device_deactivate'
  | 'device_change'
  | 'credential_reset'
  | 'generic';

export interface RequireBiometryOptions {
  strict?: boolean;
  promptKey?: string;
}

const PROMPT_MESSAGES: Record<BiometricAction, string> = {
  logout: 'Çıkış için biometric onayı',
  finalize: 'Yoklamayı sonuçlandırmak için onay',
  block_start: 'Blok yoklama başlatmak için onay',
  device_deactivate: 'Cihazı devre dışı bırakmak için onay',
  device_change: 'Cihaz değişikliği için onay',
  credential_reset: 'Credential sıfırlamak için onay',
  generic: 'Devam etmek için biometric onayı',
};

function getPromptMessage(action: BiometricAction, fallback?: string): string {
  return PROMPT_MESSAGES[action] ?? fallback ?? PROMPT_MESSAGES.generic;
}

export function useBiometricStepUp() {
  const { t } = useTranslation();

  const requireBiometry = useCallback(
    async (
      actionOrPromptKey: BiometricAction | string = 'generic',
      options: RequireBiometryOptions = {},
    ): Promise<boolean> => {
      const isAction = (val: string): val is BiometricAction =>
        val in PROMPT_MESSAGES;

      const actionKey = isAction(actionOrPromptKey) ? actionOrPromptKey : 'generic';
      const fallbackPrompt = options.promptKey
        ? t(options.promptKey)
        : !isAction(actionOrPromptKey)
          ? t(actionOrPromptKey)
          : undefined;

      try {
        const hasHW = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (!hasHW || !isEnrolled) {
          if (options.strict) {
            Toast.show({
              type: 'error',
              text1: 'Biometric zorunlu',
              text2: 'Bu işlem için cihazında biometric tanımlı olmalı.',
            });
            return false;
          }
          return true;
        }

        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: getPromptMessage(actionKey, fallbackPrompt),
          cancelLabel: t('common.cancel') || 'İptal',
          disableDeviceFallback: false,
          fallbackLabel: t('auth.usePinFallback') || 'PIN Kullan',
        });

        if (!result.success) {
          Toast.show({
            type: 'error',
            text1: 'Doğrulanamadı',
            text2: 'Tekrar deneyin.',
          });
        }

        return result.success;
      } catch {
        if (options.strict) {
          Toast.show({
            type: 'error',
            text1: 'Biometric hatası',
            text2: 'İşleme devam edilemiyor.',
          });
          return false;
        }
        return true;
      }
    },
    [t],
  );

  return { requireBiometry };
}
