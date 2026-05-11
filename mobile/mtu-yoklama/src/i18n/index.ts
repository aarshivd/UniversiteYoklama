import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';
import * as Localization from 'expo-localization';
import { appStorage } from '@store/persistStorage';
import tr from './locales/tr.json';
import en from './locales/en.json';
import fr from './locales/fr.json';
import ar from './locales/ar.json';

const LANG_KEY = 'app_language';
export const SUPPORTED_LANGUAGES = ['tr', 'en', 'fr', 'ar'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

function detectInitialLanguage(): SupportedLanguage {
  // Kullanıcının daha önce dil seçimini kaydettiyse ona uy.
  const stored = appStorage.getString(LANG_KEY);
  if (stored && (SUPPORTED_LANGUAGES as readonly string[]).includes(stored)) {
    return stored as SupportedLanguage;
  }
  // Kayıtlı bir tercih yoksa: device locale'i dikkate alma — uygulama
  // doğası gereği TR (Üniversite + Türkçe içerik). Ayarlar ekranından değişebilir.
  return 'tr';
}

// Localization import'u koruma — gelecek device-aware logic için.
void Localization;

const initialLanguage = detectInitialLanguage();

i18n.use(initReactI18next).init({
  resources: {
    tr: { translation: tr },
    en: { translation: en },
    fr: { translation: fr },
    ar: { translation: ar },
  },
  lng: initialLanguage,
  fallbackLng: 'tr',
  interpolation: { escapeValue: false },
  returnNull: false,
  compatibilityJSON: 'v4',
});

const isRtl = initialLanguage === 'ar';
if (I18nManager.isRTL !== isRtl) {
  I18nManager.allowRTL(isRtl);
  I18nManager.forceRTL(isRtl);
}

export async function changeLanguage(lang: SupportedLanguage): Promise<void> {
  appStorage.set(LANG_KEY, lang);
  await i18n.changeLanguage(lang);
  const shouldBeRtl = lang === 'ar';
  if (I18nManager.isRTL !== shouldBeRtl) {
    I18nManager.allowRTL(shouldBeRtl);
    I18nManager.forceRTL(shouldBeRtl);
  }
}

export default i18n;
