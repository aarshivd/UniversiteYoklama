import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { getColors, type ThemeColors } from './colors';
import { createGlassStyle } from './glassStyles';
import { spacing, screenPadding, cardPadding, borderRadius, iconSize, hitSlop, tabBarHeight, tabBarMargin } from './spacing';
import { fontSize, fontWeight, lineHeight } from './typography';
import { shadows, getShadow } from './shadows';
import { motion, withOpacity } from './motion';

let _themeStorage: ReturnType<typeof createMMKV> | null = null;
function getThemeStorage() {
  if (!_themeStorage) _themeStorage = createMMKV({ id: 'theme-storage' });
  return _themeStorage;
}
const THEME_KEY = 'user_theme';

type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  isDark: boolean;
  colors: ThemeColors;
  glass: ReturnType<typeof createGlassStyle>;
  shadows: typeof shadows;
  getShadow: typeof getShadow;
  spacing: typeof spacing;
  screenPadding: number;
  cardPadding: number;
  borderRadius: typeof borderRadius;
  iconSize: typeof iconSize;
  hitSlop: typeof hitSlop;
  tabBarHeight: number;
  tabBarMargin: number;
  fontSize: typeof fontSize;
  fontWeight: typeof fontWeight;
  lineHeight: typeof lineHeight;
  motion: typeof motion;
  withOpacity: typeof withOpacity;
  radius: typeof borderRadius;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getInitialTheme(systemScheme: ReturnType<typeof useColorScheme>): ThemeMode {
  const stored = getThemeStorage().getString(THEME_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme(systemScheme));

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      getThemeStorage().set(THEME_KEY, next);
      return next;
    });
  };

  const value = useMemo<ThemeContextValue>(() => ({
    theme,
    toggleTheme,
    isDark: theme === 'dark',
    colors: getColors(theme),
    glass: createGlassStyle(theme),
    shadows,
    getShadow,
    spacing,
    screenPadding,
    cardPadding,
    borderRadius,
    iconSize,
    hitSlop,
    tabBarHeight,
    tabBarMargin,
    fontSize,
    fontWeight,
    lineHeight,
    motion,
    withOpacity,
    radius: borderRadius,
  }), [theme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
