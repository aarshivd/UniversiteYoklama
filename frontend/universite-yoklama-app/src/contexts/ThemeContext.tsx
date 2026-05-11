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


type Theme = 'light' | 'dark' | 'system';

interface ThemeContextValue {

  theme: Theme;

  resolvedTheme: 'light' | 'dark';

  setTheme: (theme: Theme) => void;

  toggleTheme: () => void;
}


const ThemeContext = createContext<ThemeContextValue | null>(null);


export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}


interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
}


export function ThemeProvider({ children, defaultTheme = 'light' }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() =>
    getFromStorage<Theme>(STORAGE_KEYS.THEME, defaultTheme)
  );
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  const systemTheme = usePrefersColorScheme();


  useEffect(() => {
  
    if (theme === 'system') {
      setResolvedTheme(systemTheme);
    } else {
      setResolvedTheme(theme);
    }
  }, [theme, systemTheme]);

  useEffect(() => {
  
    const root = document.documentElement;

    root.classList.remove('light', 'dark');
    root.classList.add(resolvedTheme);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        resolvedTheme === 'dark' ? '#0f172a' : '#ffffff'
      );
    }
  }, [resolvedTheme]);


  const setTheme = useCallback((newTheme: Theme) => {
  
    setThemeState(newTheme);
    setToStorage(STORAGE_KEYS.THEME, newTheme);
  }, []);

  const toggleTheme = useCallback(() => {
  
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setTheme]);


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

