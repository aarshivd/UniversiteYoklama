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
import { usePrefersColorScheme } from '@/hooks/useMediaQuery';

// ============================================================================
// TYPES
// ============================================================================

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextValue {
  /** Kullanıcının seçtiği tema tercihi */
  theme: Theme;
  /** Çözümlenmiş gerçek tema (system seçiliyse OS tercihine göre) */
  resolvedTheme: 'light' | 'dark';
  /** Tema tercihini ayarla */
  setTheme: (theme: Theme) => void;
  /** Light/dark arasında geçiş yap */
  toggleTheme: () => void;
}

// ============================================================================
// CONTEXT
// ============================================================================

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Theme context hook
 * @throws Error if used outside ThemeProvider
 */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// ============================================================================
// PROVIDER
// ============================================================================

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
}

/**
 * Theme state provider
 *
 * Features:
 * - localStorage persistence
 * - System theme detection via usePrefersColorScheme
 * - Auto-updates on OS theme change
 * - Meta theme-color updates for mobile browsers
 * - Memoized context value for performance
 */
export function ThemeProvider({ children, defaultTheme = 'light' }: ThemeProviderProps) {
  // State - getFromStorage ile SSR-safe
  const [theme, setThemeState] = useState<Theme>(() =>
    getFromStorage<Theme>(STORAGE_KEYS.THEME, defaultTheme)
  );
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  // System theme preference hook
  const systemTheme = usePrefersColorScheme();

  // =========================================================================
  // EFFECTS
  // =========================================================================

  // Resolve theme based on preference
  useEffect(() => {
  
    if (theme === 'system') {
      setResolvedTheme(systemTheme);
    } else {
      setResolvedTheme(theme);
    }
  }, [theme, systemTheme]);

  // Apply theme to document
  useEffect(() => {
  
    const root = document.documentElement;

    root.classList.remove('light', 'dark');
    root.classList.add(resolvedTheme);

    // Update meta theme-color for mobile browsers
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        resolvedTheme === 'dark' ? '#0f172a' : '#ffffff'
      );
    }
  }, [resolvedTheme]);

  // =========================================================================
  // CALLBACKS
  // =========================================================================

  const setTheme = useCallback((newTheme: Theme) => {
  
    setThemeState(newTheme);
    setToStorage(STORAGE_KEYS.THEME, newTheme);
  }, []);

  const toggleTheme = useCallback(() => {
  
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setTheme]);

  // =========================================================================
  // MEMOIZED VALUE
  // =========================================================================

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
    }),
    [theme, resolvedTheme, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
