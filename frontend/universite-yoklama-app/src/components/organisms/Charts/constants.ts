// ═══════════════════════════════════════════════════════════════
// MTÜ CHART CONSTANTS
// Malatya Turgut Özal Üniversitesi Kurumsal Renkleri
// ═══════════════════════════════════════════════════════════════

/**
 * MTÜ Kurumsal Renk Paleti - Chart'larda kullanılacak renkler
 */
export const MTU_CHART_COLORS = {
  // Primary palette
  primary: '#262F59',      // Navy (Lacivert)
  secondary: '#12A7CD',    // Turquoise (Turkuaz)
  accent: '#B99C71',       // Gold (Altın)
  warning: '#EF7F1A',      // Orange (Turuncu)
  neutral: '#727271',      // Gray (Gri)

  // Status colors
  success: '#10B981',      // Emerald
  error: '#F43F5E',        // Rose
  info: '#3B82F6',         // Blue

  // Extended palette for multi-series charts
  series: [
    '#262F59', // Navy
    '#12A7CD', // Turquoise
    '#B99C71', // Gold
    '#EF7F1A', // Orange
    '#10B981', // Emerald (Success)
    '#F43F5E', // Rose (Error)
    '#8B5CF6', // Violet
    '#F59E0B', // Amber
  ],

  // Gradient stops for area/line charts
  gradients: {
    navy: ['#262F59', '#3a4a8c'],
    turquoise: ['#12A7CD', '#0d7a99'],
    gold: ['#B99C71', '#8a7552'],
    success: ['#10B981', '#059669'],
    error: ['#F43F5E', '#dc2626'],
    warning: ['#EF7F1A', '#c96615'],
  },
} as const;

/**
 * Chart animasyon sabitleri
 */
export const CHART_ANIMATION = {
  duration: 800,
  easing: 'ease-out',
  delay: 0,
} as const;

/**
 * Chart varsayılan boyutları
 */
export const CHART_DEFAULTS = {
  height: 300,
  margin: { top: 10, right: 30, left: 10, bottom: 10 },
  barSize: 40,
  barGap: 4,
  strokeWidth: 2,
  dotRadius: 4,
  activeDotRadius: 6,
} as const;

/**
 * Pie/Donut chart varsayılanları
 */
export const PIE_DEFAULTS = {
  innerRadius: 60,
  outerRadius: 100,
  paddingAngle: 2,
  cornerRadius: 4,
} as const;

/**
 * StatCard varyant stilleri
 */
export const STAT_CARD_VARIANTS = {
  default: {
    iconBg: 'bg-gray-100 dark:bg-gray-800',
    iconColor: 'text-gray-600 dark:text-gray-400',
  },
  success: {
    iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  warning: {
    iconBg: 'bg-amber-100 dark:bg-amber-900/30',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  error: {
    iconBg: 'bg-rose-100 dark:bg-rose-900/30',
    iconColor: 'text-rose-600 dark:text-rose-400',
  },
  info: {
    iconBg: 'bg-blue-100 dark:bg-blue-900/30',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  primary: {
    iconBg: 'bg-mtu-navy-100 dark:bg-mtu-navy-900/30',
    iconColor: 'text-mtu-navy-600 dark:text-mtu-navy-400',
  },
  secondary: {
    iconBg: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-900/30',
    iconColor: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
  },
} as const;

/**
 * StatCard boyut stilleri
 */
export const STAT_CARD_SIZES = {
  sm: {
    card: 'p-4',
    icon: 'w-10 h-10',
    iconSize: 'w-5 h-5',
    value: 'text-xl',
    title: 'text-xs',
  },
  md: {
    card: 'p-5',
    icon: 'w-12 h-12',
    iconSize: 'w-6 h-6',
    value: 'text-2xl',
    title: 'text-sm',
  },
  lg: {
    card: 'p-6',
    icon: 'w-14 h-14',
    iconSize: 'w-7 h-7',
    value: 'text-3xl',
    title: 'text-base',
  },
} as const;

// Type exports
export type ChartColorKey = keyof typeof MTU_CHART_COLORS;
export type StatCardVariant = keyof typeof STAT_CARD_VARIANTS;
export type StatCardSize = keyof typeof STAT_CARD_SIZES;
