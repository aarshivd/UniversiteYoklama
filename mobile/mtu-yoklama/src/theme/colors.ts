export const universityColors = {
  navy: '#262F59',
  navyLight: '#3A4580',
  turquoise: '#12A7CD',
  turquoiseLight: '#5BC4DE',
  gold: '#B99C71',
  orange: '#EF7F1A',
  gray: '#727271',
} as const;

export const statusColors = {
  success: { DEFAULT: '#10B981', light: '#D1FAE5', dark: '#065F46' },
  error: { DEFAULT: '#F43F5E', light: '#FFE4E6', dark: '#9F1239' },
  warning: { DEFAULT: '#F59E0B', light: '#FEF3C7', dark: '#92400E' },
  info: { DEFAULT: '#3B82F6', light: '#DBEAFE', dark: '#1E40AF' },
} as const;

export const lightColors = {
  background: {
    gradient: ['#F8FAFC', '#EEF2FF', '#E0E7FF'] as const,
    gradientLocations: [0, 0.5, 1] as const,
    surface: '#F8FAFC',
    card: 'rgba(255,255,255,0.70)',
    cardElevated: 'rgba(255,255,255,0.85)',
  },
  text: {
    primary: '#0F172A',
    secondary: '#1E293B',
    tertiary: '#64748B',
    placeholder: '#94A3B8',
    inverse: '#FFFFFF',
  },
  glass: {
    background: 'rgba(255,255,255,0.70)',
    backgroundMedium: 'rgba(255,255,255,0.50)',
    border: 'rgba(255,255,255,0.80)',
    blur: 40,
    tint: 'light' as const,
  },
  input: {
    background: 'rgba(255,255,255,0.80)',
    border: 'rgba(203,213,225,0.60)',
    focusBorder: '#12A7CD',
    focusShadowOpacity: 0.25,
  },
  nav: {
    background: 'rgba(255,255,255,0.60)',
    border: 'rgba(255,255,255,0.30)',
    blur: 40,
  },
  status: statusColors,
  button: {
    primary: ['#262F59', '#3A4580'] as const,
    secondary: 'transparent',
    danger: ['#F43F5E', '#E11D48'] as const,
    success: ['#10B981', '#059669'] as const,
  },
  statusBar: 'dark' as const,
};

export const darkColors = {
  background: {
    gradient: ['#0F172A', '#1E293B', '#262F59'] as const,
    gradientLocations: [0, 0.4, 1] as const,
    surface: '#0F172A',
    card: 'rgba(255,255,255,0.08)',
    cardElevated: 'rgba(255,255,255,0.12)',
  },
  text: {
    primary: '#FFFFFF',
    secondary: '#F1F5F9',
    tertiary: '#94A3B8',
    placeholder: '#64748B',
    inverse: '#0F172A',
  },
  glass: {
    background: 'rgba(255,255,255,0.08)',
    backgroundMedium: 'rgba(255,255,255,0.05)',
    border: 'rgba(255,255,255,0.15)',
    blur: 20,
    tint: 'dark' as const,
  },
  input: {
    background: 'rgba(255,255,255,0.06)',
    border: 'rgba(255,255,255,0.12)',
    focusBorder: '#12A7CD',
    focusShadowOpacity: 0.3,
  },
  nav: {
    background: 'rgba(15,23,42,0.80)',
    border: 'rgba(255,255,255,0.08)',
    blur: 30,
  },
  status: statusColors,
  button: {
    primary: ['#12A7CD', '#0E8AAD'] as const,
    secondary: 'transparent',
    danger: ['#F43F5E', '#E11D48'] as const,
    success: ['#10B981', '#059669'] as const,
  },
  statusBar: 'light' as const,
};

export type ThemeColors = typeof lightColors;

export function getColors(theme: 'light' | 'dark'): ThemeColors {
  return theme === 'light' ? lightColors : darkColors;
}
