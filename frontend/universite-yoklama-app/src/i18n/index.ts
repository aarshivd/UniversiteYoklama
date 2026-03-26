// ═══════════════════════════════════════════════════════════════
// I18N INDEX
// MTÜ Yoklama Sistemi - Çeviri Sistemi Merkezi Modülü
// ═══════════════════════════════════════════════════════════════

import trTranslations from './locales/tr.json';
import enTranslations from './locales/en.json';
import arTranslations from './locales/ar.json';
import frTranslations from './locales/fr.json';
import { DEFAULT_LANGUAGE, type Language, type TranslationResource } from './types';

// ═══════════════════════════════════════════════════════════════
// TRANSLATION MAP
// ═══════════════════════════════════════════════════════════════

const translations: Record<Language, TranslationResource> = {
  tr: trTranslations,
  en: enTranslations as TranslationResource,
  ar: arTranslations as TranslationResource,
  fr: frTranslations as TranslationResource,
};

// ═══════════════════════════════════════════════════════════════
// TRANSLATION FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Belirtilen dil için çeviri kaynağını döndürür
 */
export function getTranslations(lang: Language): TranslationResource {
  return translations[lang] || translations[DEFAULT_LANGUAGE];
}

/**
 * Noktalı anahtar ile çeviri değerini alır
 * Örneğin: getTranslation('tr', 'common.loading') → 'Yükleniyor...'
 */
export function getTranslation(lang: Language, key: string): string {
  const resource = getTranslations(lang);
  const keys = key.split('.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let value: any = resource;

  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      // Anahtar bulunamazsa varsayılan dilde dene
      if (lang !== DEFAULT_LANGUAGE) {
        return getTranslation(DEFAULT_LANGUAGE, key);
      }
      // Varsayılan dilde de yoksa anahtarı döndür
      return key;
    }
  }

  return typeof value === 'string' ? value : key;
}

/**
 * Çeviri template'ine değişken yerleştirir
 * Örneğin: interpolate('Merhaba {name}!', { name: 'Ali' }) → 'Merhaba Ali!'
 */
export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    return key in vars ? String(vars[key]) : `{${key}}`;
  });
}

// Re-exports
export { LANGUAGES, DEFAULT_LANGUAGE, isValidLanguage } from './types';
export type { Language, TranslationResource, TranslationSection, LanguageInfo } from './types';
