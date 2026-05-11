// MTÜ Brand Color Scales — birebir web frontend `index.css` `@theme` bloğundan kopyalandı.
// Mobile + web arasında tutarlı kimlik için tek kaynak.

export const mtuNavy = {
  50: '#f0f1f4',
  100: '#d9dbe3',
  200: '#b3b7c7',
  300: '#8d93ab',
  400: '#676f8f',
  500: '#414b73',
  600: '#262F59',
  700: '#1e2547',
  800: '#161b35',
  900: '#0e1123',
  950: '#070911',
} as const;

export const mtuTurquoise = {
  50: '#e8f7fb',
  100: '#c5ecf5',
  200: '#8fd9eb',
  300: '#59c6e1',
  400: '#23b3d7',
  500: '#12A7CD',
  600: '#0e86a4',
  700: '#0b657b',
  800: '#074452',
  900: '#042329',
} as const;

export const mtuGold = {
  50: '#f9f6f1',
  100: '#f0e9dc',
  200: '#e1d3b9',
  300: '#d2bd96',
  400: '#c3a773',
  500: '#B99C71',
  600: '#9a7d52',
  700: '#7b5e3d',
  800: '#5c3f28',
  900: '#3d2013',
} as const;

export const mtuOrange = {
  50: '#fef4e8',
  100: '#fde4c5',
  200: '#fbc98b',
  300: '#f9ae51',
  400: '#f79317',
  500: '#EF7F1A',
  600: '#c66514',
  700: '#9d4b0f',
  800: '#74310a',
  900: '#4b1705',
} as const;

export const mtuGray = {
  50: '#f7f7f7',
  100: '#e3e3e3',
  200: '#c7c7c7',
  300: '#ababab',
  400: '#8f8f8f',
  500: '#727271',
  600: '#5b5b5a',
  700: '#444443',
  800: '#2d2d2c',
  900: '#161615',
} as const;

// Geriye uyumluluk: mevcut `universityColors.X` çağrıları bozulmasın.
export const universityColors = {
  navy: mtuNavy[600],
  navyLight: mtuNavy[500],
  navyDark: mtuNavy[800],
  turquoise: mtuTurquoise[500],
  turquoiseLight: mtuTurquoise[300],
  turquoiseDark: mtuTurquoise[700],
  gold: mtuGold[500],
  goldLight: mtuGold[300],
  orange: mtuOrange[500],
  orangeLight: mtuOrange[300],
  gray: mtuGray[500],
} as const;

export const statusColors = {
  success: { DEFAULT: '#10B981', light: '#D1FAE5', dark: '#065F46' },
  error: { DEFAULT: '#EF4444', light: '#FEE2E2', dark: '#991B1B' },
  warning: { DEFAULT: '#F59E0B', light: '#FEF3C7', dark: '#92400E' },
  info: { DEFAULT: mtuTurquoise[500], light: mtuTurquoise[100], dark: mtuTurquoise[700] },
} as const;

export const lightColors = {
  background: {
    // Web auth-gradient'ı taklit eden 4-stop spectrum (yumuşak turkuaz/gold/navy yansımaları).
    // +1 shade doygunlaştırıldı (50→100) — pastel hissi korunur, ekran cansız değil.
    gradient: [mtuTurquoise[100], mtuGold[100], '#E0E7FF', mtuNavy[100]] as const,
    gradientLocations: [0, 0.35, 0.7, 1] as const,
    surface: '#FBFCFE',
    card: 'rgba(255,255,255,0.55)',        // gerçek glass — arkadaki orb seçilebilir
    cardElevated: 'rgba(255,255,255,0.62)', // form glass + BlurView ile cam hissi
    inner: 'rgba(240,241,244,0.5)',         // web glass-inner
    // MTÜ Aurora Crossfade — 2 katmanlı dual gradient (opacity ping-pong ile renk akışı)
    spark: '#FBFCFE',
    sparkLayerA: [mtuTurquoise[100], '#FFFFFF', mtuGold[100]] as const,    // diagonal TL→BR
    sparkLayerB: [mtuGold[100], '#FFFFFF', mtuTurquoise[100]] as const,    // diagonal TR→BL (mirror)
    // Modal sheet'ler için solid yüzey — card glass'tan bağımsız (sheet altındaki içerik görünmez)
    modalSurface: 'rgba(255,255,255,0.97)',
  },
  text: {
    primary: mtuNavy[900],
    secondary: mtuNavy[700],
    tertiary: mtuGray[600],
    placeholder: mtuGray[400],
    inverse: '#FFFFFF',
    accent: mtuTurquoise[600],
  },
  glass: {
    background: 'rgba(255,255,255,0.75)',           // glass-light
    backgroundMedium: 'rgba(255,255,255,0.50)',
    backgroundIntense: 'rgba(255,255,255,0.92)',
    border: 'rgba(38,47,89,0.14)',                  // glass kenarı belirginleştirildi
    borderStrong: 'rgba(38,47,89,0.22)',
    blur: 24,
    tint: 'light' as const,
  },
  input: {
    background: 'rgba(255,255,255,0.85)',
    border: 'rgba(38,47,89,0.10)',
    focusBorder: mtuTurquoise[500],
    focusShadowOpacity: 0.25,
    labelBackground: '#FFFFFF',
  },
  nav: {
    background: 'rgba(255,255,255,0.75)',
    border: 'rgba(38,47,89,0.08)',
    blur: 30,
  },
  status: statusColors,
  button: {
    // Primary CTA: %78 turkuaz dominant + ince altın aksan (son %22)
    primary: [mtuTurquoise[500], mtuTurquoise[400], mtuGold[400]] as const,
    primaryLocations: [0, 0.78, 1] as const,
    secondary: 'transparent',
    accent: [mtuOrange[500], mtuGold[500]] as const,
    danger: [statusColors.error.DEFAULT, mtuOrange[700]] as const,
    success: [statusColors.success.DEFAULT, mtuTurquoise[700]] as const,
  },
  // Marka kimliği için altın/turkuaz accent'lar (border, divider, glow, step indicator).
  accent: {
    gold: mtuGold[500],
    goldSoft: 'rgba(185,156,113,0.30)',
    goldGlow: 'rgba(185,156,113,0.45)',     // primary altın gradient ile uyumlu, biraz daha belirgin
    divider: 'rgba(185,156,113,0.50)',
    stepActive: mtuGold[500],
    stepCompleted: mtuTurquoise[500],
    stepPending: mtuGray[300],
  },
  // Floating blob renkleri (animated background için)
  blob: {
    primary: [mtuTurquoise[300], mtuNavy[500]] as const,
    secondary: [mtuOrange[300], mtuGold[400]] as const,
  },
  statusBar: 'dark' as const,
};

export const darkColors = {
  background: {
    // Web dashboard dark gradient
    gradient: [mtuNavy[950], mtuNavy[800], mtuNavy[700], mtuTurquoise[800]] as const,
    gradientLocations: [0, 0.4, 0.7, 1] as const,
    surface: mtuNavy[950],
    card: 'rgba(38,47,89,0.42)',                    // gerçek glass — arkadaki orb seçilebilir
    cardElevated: 'rgba(38,47,89,0.50)',            // form glass + BlurView ile cam hissi
    inner: 'rgba(14,17,35,0.35)',                   // glass-inner dark
    // MTÜ Aurora Crossfade dark — derin navy zemin + turkuaz/altın akış (OLED-friendly)
    spark: mtuNavy[950],
    sparkLayerA: [mtuNavy[950], mtuTurquoise[800], mtuNavy[900]] as const,  // diagonal TL→BR
    sparkLayerB: [mtuNavy[950], mtuGold[800], mtuNavy[900]] as const,        // diagonal TR→BL (mirror)
    // Modal sheet'ler için solid yüzey — card glass'tan bağımsız
    modalSurface: 'rgba(14,17,35,0.97)',
  },
  text: {
    primary: '#FFFFFF',
    secondary: '#E5E9F2',
    tertiary: mtuNavy[200],
    placeholder: mtuNavy[300],
    inverse: mtuNavy[900],
    accent: mtuTurquoise[300],
  },
  glass: {
    background: 'rgba(38,47,89,0.55)',              // glass-navy
    backgroundMedium: 'rgba(255,255,255,0.06)',
    backgroundIntense: 'rgba(38,47,89,0.85)',
    border: 'rgba(18,167,205,0.25)',                // glass kenarı belirginleştirildi
    borderStrong: 'rgba(18,167,205,0.40)',
    blur: 24,
    tint: 'dark' as const,
  },
  input: {
    background: 'rgba(14,17,35,0.40)',
    border: 'rgba(255,255,255,0.10)',
    focusBorder: mtuTurquoise[400],
    focusShadowOpacity: 0.35,
    labelBackground: mtuNavy[700],
  },
  nav: {
    background: 'rgba(14,17,35,0.85)',
    border: 'rgba(18,167,205,0.15)',
    blur: 30,
  },
  status: statusColors,
  button: {
    // Primary CTA dark: %78 turkuaz dominant + ince açık altın aksan (son %22)
    primary: [mtuTurquoise[500], mtuTurquoise[400], mtuGold[300]] as const,
    primaryLocations: [0, 0.78, 1] as const,
    secondary: 'transparent',
    accent: [mtuOrange[400], mtuGold[400]] as const,
    danger: [statusColors.error.DEFAULT, mtuOrange[700]] as const,
    success: [statusColors.success.DEFAULT, mtuTurquoise[700]] as const,
  },
  // Marka kimliği için altın/turkuaz accent'lar (border, divider, glow, step indicator).
  // Dark mode'da daha açık tonlar — koyu arkaplan üzerinde kontrast korunur.
  accent: {
    gold: mtuGold[300],
    goldSoft: 'rgba(210,189,150,0.25)',
    goldGlow: 'rgba(210,189,150,0.40)',     // primary altın gradient ile uyumlu
    divider: 'rgba(210,189,150,0.55)',
    stepActive: mtuGold[300],
    stepCompleted: mtuTurquoise[400],
    stepPending: mtuGray[600],
  },
  blob: {
    primary: [mtuTurquoise[600], mtuNavy[700]] as const,
    secondary: [mtuOrange[700], mtuGold[700]] as const,
  },
  statusBar: 'light' as const,
};

export type ThemeColors = typeof lightColors;

export function getColors(theme: 'light' | 'dark'): ThemeColors {
  return (theme === 'light' ? lightColors : darkColors) as ThemeColors;
}
