'use client';



// ═══════════════════════════════════════════════════════════════
// LANGUAGE CONTEXT
// MTÜ Yoklama Sistemi - Çoklu Dil Yönetimi
// ═══════════════════════════════════════════════════════════════

import {

  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS } from '@/utils/constants';
import { getFromStorage, setToStorage } from '@/utils/helpers';
import {
  getTranslation,
  getTranslations,
  interpolate,
  LANGUAGES,
  DEFAULT_LANGUAGE,
  isValidLanguage,
  type Language,
  type TranslationResource,
} from '@/i18n';

// ============================================================================
// TYPES
// ============================================================================

interface LanguageContextValue {
  /** Seçili dil kodu */
  language: Language;
  /** Dili değiştir (localStorage + opsiyonel backend sync) */
  setLanguage: (lang: Language) => void;
  /** Çeviri fonksiyonu: t('common.loading') → 'Loading...' */
  t: (key: string, vars?: Record<string, string | number>) => string;
  /** Metin yönü: 'ltr' veya 'rtl' */
  dir: 'ltr' | 'rtl';
  /** RTL dil mi? */
  isRTL: boolean;
  /** Tarih locale string: 'tr-TR', 'en-US', 'ar-SA' */
  dateLocale: string;
  /** Mevcut dilin tüm çevirileri */
  translations: TranslationResource;
}

// ============================================================================
// CONTEXT
// ============================================================================

const LanguageContext = createContext<LanguageContextValue | null>(null);

/**
 * Language context hook
 * @throws Error if used outside LanguageProvider
 */
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

// ============================================================================
// PROVIDER
// ============================================================================

interface LanguageProviderProps {
  children: ReactNode;
  defaultLanguage?: Language;
  /** Dil değiştiğinde backend'e sync callback (opsiyonel) */
  onLanguageChange?: (lang: Language) => void;
}

/**
 * Language state provider
 *
 * Features:
 * - localStorage persistence (mtu_language key)
 * - document dir & lang attribute updates
 * - RTL CSS class toggle
 * - Backend sync callback
 * - Memoized context value for performance
 */
export function LanguageProvider({
  children,
  defaultLanguage = DEFAULT_LANGUAGE,
  onLanguageChange,
}: LanguageProviderProps) {
  // State - getFromStorage ile SSR-safe
  const [language, setLanguageState] = useState<Language>(() => {
  
    const stored = getFromStorage<string>(STORAGE_KEYS.LANGUAGE, defaultLanguage);
    return isValidLanguage(stored) ? stored : defaultLanguage;
  });

  // =========================================================================
  // EFFECTS
  // =========================================================================

  // Apply language to document
  useEffect(() => {
  
    const root = document.documentElement;
    const langInfo = LANGUAGES[language];

    // Set HTML lang attribute
    root.setAttribute('lang', language);

    // Set text direction
    root.setAttribute('dir', langInfo.direction);

    // Toggle RTL class for CSS
    root.classList.toggle('rtl', langInfo.direction === 'rtl');
    root.classList.toggle('ltr', langInfo.direction === 'ltr');
  }, [language]);

  // =========================================================================
  // CALLBACKS
  // =========================================================================

  const setLanguage = useCallback(
    (newLang: Language) => {
  
      if (!isValidLanguage(newLang)) return;

      setLanguageState(newLang);
      setToStorage(STORAGE_KEYS.LANGUAGE, newLang);

      // Backend'e sync (opsiyonel)
      onLanguageChange?.(newLang);
    },
    [onLanguageChange]
  );

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
  
      const value = getTranslation(language, key);
      return vars ? interpolate(value, vars) : value;
    },
    [language]
  );

  // =========================================================================
  // MEMOIZED VALUE
  // =========================================================================

  const value = useMemo<LanguageContextValue>(() => {
  
    const langInfo = LANGUAGES[language];
    return {
      language,
      setLanguage,
      t,
      dir: langInfo.direction,
      isRTL: langInfo.direction === 'rtl',
      dateLocale: langInfo.dateLocale,
      translations: getTranslations(language),
    };
  }, [language, setLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
