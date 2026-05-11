'use client';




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


interface LanguageContextValue {

  language: Language;

  setLanguage: (lang: Language) => void;

  t: (key: string, vars?: Record<string, string | number>) => string;

  dir: 'ltr' | 'rtl';

  isRTL: boolean;

  dateLocale: string;

  translations: TranslationResource;
}


const LanguageContext = createContext<LanguageContextValue | null>(null);


export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}


interface LanguageProviderProps {
  children: ReactNode;
  defaultLanguage?: Language;

  onLanguageChange?: (lang: Language) => void;
}


export function LanguageProvider({
  children,
  defaultLanguage = DEFAULT_LANGUAGE,
  onLanguageChange,
}: LanguageProviderProps) {
  const [language, setLanguageState] = useState<Language>(() => {
  
    const stored = getFromStorage<string>(STORAGE_KEYS.LANGUAGE, defaultLanguage);
    return isValidLanguage(stored) ? stored : defaultLanguage;
  });


  useEffect(() => {
  
    const root = document.documentElement;
    const langInfo = LANGUAGES[language];

    root.setAttribute('lang', language);

    root.setAttribute('dir', langInfo.direction);

    root.classList.toggle('rtl', langInfo.direction === 'rtl');
    root.classList.toggle('ltr', langInfo.direction === 'ltr');
  }, [language]);


  const setLanguage = useCallback(
    (newLang: Language) => {
  
      if (!isValidLanguage(newLang)) return;

      setLanguageState(newLang);
      setToStorage(STORAGE_KEYS.LANGUAGE, newLang);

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

