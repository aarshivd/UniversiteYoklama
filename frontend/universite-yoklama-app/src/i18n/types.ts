// ═══════════════════════════════════════════════════════════════
// I18N TYPES
// MTÜ Yoklama Sistemi - Çoklu Dil Desteği Tipleri
// ═══════════════════════════════════════════════════════════════

/** Desteklenen diller */
export type Language = 'tr' | 'en' | 'ar' | 'fr';

/** Çeviri dosyasının tipi - her dildeki key'ler özdeş olmalı, yeni key'ler eklenebilir */
export type TranslationResource = Record<string, Record<string, any>>;

/** Birinci seviye section key'leri */
export type TranslationSection = keyof TranslationResource;

/** Dil metadata bilgisi */
export interface LanguageInfo {
  code: Language;
  label: string;
  nativeLabel: string;
  direction: 'ltr' | 'rtl';
  flag: string;
  dateLocale: string;
}

/** Tüm desteklenen diller ve metadata */
export const LANGUAGES: Record<Language, LanguageInfo> = {
  tr: {
    code: 'tr',
    label: 'Türkçe',
    nativeLabel: 'Türkçe',
    direction: 'ltr',
    flag: '🇹🇷',
    dateLocale: 'tr-TR',
  },
  en: {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    direction: 'ltr',
    flag: '🇬🇧',
    dateLocale: 'en-US',
  },
  ar: {
    code: 'ar',
    label: 'العربية',
    nativeLabel: 'العربية',
    direction: 'rtl',
    flag: '🇸🇦',
    dateLocale: 'ar-SA',
  },
  fr: {
    code: 'fr',
    label: 'Français',
    nativeLabel: 'Français',
    direction: 'ltr',
    flag: '🇫🇷',
    dateLocale: 'fr-FR',
  },
} as const;

/** Varsayılan dil */
export const DEFAULT_LANGUAGE: Language = 'tr';

/** Geçerli dil kodu mu kontrol eder */
export function isValidLanguage(code: string): code is Language {
  return code === 'tr' || code === 'en' || code === 'ar' || code === 'fr';
}
