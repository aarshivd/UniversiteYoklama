// ═══════════════════════════════════════════════════════════════
// CHART HELPER FUNCTIONS
// MTÜ Yoklama Sistemi - Chart Yardımcı Fonksiyonları
// ═══════════════════════════════════════════════════════════════

import { MTU_CHART_COLORS } from '@/components/organisms/Charts/constants';
import type { PieDataItem } from '@/components/organisms/Charts/types';

// ═══════════════════════════════════════════════════════════════
// THRESHOLD CONSTANTS
// ═══════════════════════════════════════════════════════════════

/**
 * Katılım oranı eşik değerleri (yüzde)
 */
export const ATTENDANCE_THRESHOLDS = {
  /** Bu oranın üstü güvenli (yeşil) */
  SAFE: 80,
  /** Bu oranın üstü uyarı (turuncu), altı kritik (kırmızı) */
  WARNING: 60,
} as const;

/**
 * Risk durumu eşik değerleri (yüzde)
 */
export const RISK_THRESHOLDS = {
  /** Bu oranın üstü güvenli */
  SAFE: 70,
  /** Bu oranın üstü uyarı, altı kritik */
  WARNING: 50,
} as const;

// ═══════════════════════════════════════════════════════════════
// DATA TRANSFORMATION
// ═══════════════════════════════════════════════════════════════

/**
 * Katılım dağılımını PieChart formatına dönüştürür
 */
export function transformAttendanceDistribution(
  present: number,
  absent: number,
  excused: number
): PieDataItem[] {
  return [
    {
      name: 'Katıldı',
      value: present,
      color: MTU_CHART_COLORS.success,
    },
    {
      name: 'Katılmadı',
      value: absent,
      color: MTU_CHART_COLORS.error,
    },
    {
      name: 'Mazeretli',
      value: excused,
      color: MTU_CHART_COLORS.warning,
    },
  ].filter((item) => item.value > 0);
}

/**
 * Risk dağılımını PieChart formatına dönüştürür
 */
export function transformRiskDistribution(
  safe: number,
  warning: number,
  critical: number
): PieDataItem[] {
  return [
    {
      name: 'Güvenli',
      value: safe,
      color: MTU_CHART_COLORS.success,
    },
    {
      name: 'Riskli',
      value: warning,
      color: MTU_CHART_COLORS.warning,
    },
    {
      name: 'Kritik',
      value: critical,
      color: MTU_CHART_COLORS.error,
    },
  ].filter((item) => item.value > 0);
}

/**
 * Oturum tipi dağılımını PieChart formatına dönüştürür
 */
export function transformSessionTypeDistribution(
  theoretical: number,
  practical: number
): PieDataItem[] {
  return [
    {
      name: 'Teorik',
      value: theoretical,
      color: MTU_CHART_COLORS.primary,
    },
    {
      name: 'Uygulama',
      value: practical,
      color: MTU_CHART_COLORS.secondary,
    },
  ].filter((item) => item.value > 0);
}

/** MTU_CHART_COLORS içinden sadece string döndüren anahtarlar */
type ChartColorKey = 'primary' | 'secondary' | 'accent' | 'warning' | 'neutral' | 'success' | 'error' | 'info';

/**
 * Durum dağılımını PieChart formatına dönüştürür (generic)
 */
export function transformStatusDistribution(
  items: Array<{
    name: string;
    value: number;
    colorKey?: ChartColorKey;
  }>
): PieDataItem[] {
  return items
    .filter((item) => item.value > 0)
    .map((item, index) => ({
      name: item.name,
      value: item.value,
      color: item.colorKey
        ? MTU_CHART_COLORS[item.colorKey]
        : MTU_CHART_COLORS.series[index % MTU_CHART_COLORS.series.length] ?? MTU_CHART_COLORS.primary,
    }));
}

// ═══════════════════════════════════════════════════════════════
// FORMATTING HELPERS
// ═══════════════════════════════════════════════════════════════

/**
 * Ay etiketi formatlar
 * @example formatMonthLabel("2024-01-15") // "Oca '24"
 */
export function formatMonthLabel(date: string): string {
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return date;
    const month = d.toLocaleDateString('tr-TR', { month: 'short' });
    const year = d.getFullYear().toString().slice(-2);
    return `${month} '${year}`;
  } catch {
    return date;
  }
}

/**
 * Kısa tarih formatı
 * @example formatShortDate("2024-01-15") // "15 Oca"
 */
export function formatShortDate(date: string): string {
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return date;
    return d.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return date;
  }
}

/**
 * Hafta etiketi formatlar
 * @example formatWeekLabel(1) // "Hafta 1"
 */
export function formatWeekLabel(week: number): string {
  return `Hafta ${week}`;
}

/**
 * Yüzde etiketi formatlar
 * @example formatPercentageLabel(85.5) // "%85.5"
 */
export function formatPercentageLabel(value: number): string {
  return `%${value.toFixed(1)}`;
}

/**
 * Sayı etiketi formatlar (binlik ayraçlı)
 * @example formatNumberLabel(1234) // "1.234"
 */
export function formatNumberLabel(value: number): string {
  return value.toLocaleString('tr-TR');
}

// ═══════════════════════════════════════════════════════════════
// COLOR HELPERS
// ═══════════════════════════════════════════════════════════════

/**
 * Katılım oranına göre renk döndürür
 */
export function getAttendanceColor(rate: number): string {
  if (rate >= ATTENDANCE_THRESHOLDS.SAFE) return MTU_CHART_COLORS.success;
  if (rate >= ATTENDANCE_THRESHOLDS.WARNING) return MTU_CHART_COLORS.warning;
  return MTU_CHART_COLORS.error;
}

/**
 * Katılım oranına göre renk anahtarı döndürür (Tailwind class için)
 */
export function getAttendanceColorKey(rate: number): 'success' | 'warning' | 'error' {
  if (rate >= ATTENDANCE_THRESHOLDS.SAFE) return 'success';
  if (rate >= ATTENDANCE_THRESHOLDS.WARNING) return 'warning';
  return 'error';
}

/**
 * Risk durumuna göre renk döndürür
 */
export function getRiskStatusColor(
  status: 'Güvenli' | 'Risk' | 'Kritik' | string
): string {
  switch (status) {
    case 'Güvenli':
      return MTU_CHART_COLORS.success;
    case 'Risk':
      return MTU_CHART_COLORS.warning;
    case 'Kritik':
      return MTU_CHART_COLORS.error;
    default:
      return MTU_CHART_COLORS.neutral;
  }
}

/**
 * Oturum durumuna göre renk döndürür
 */
export function getSessionStatusColor(
  status: 'active' | 'completed' | 'cancelled' | string
): string {
  switch (status) {
    case 'active':
      return MTU_CHART_COLORS.success;
    case 'completed':
      return MTU_CHART_COLORS.primary;
    case 'cancelled':
      return MTU_CHART_COLORS.error;
    default:
      return MTU_CHART_COLORS.neutral;
  }
}

/**
 * Risk oranına göre renk döndürür
 */
export function getRiskColor(rate: number): string {
  if (rate >= RISK_THRESHOLDS.SAFE) return MTU_CHART_COLORS.success;
  if (rate >= RISK_THRESHOLDS.WARNING) return MTU_CHART_COLORS.warning;
  return MTU_CHART_COLORS.error;
}

// ═══════════════════════════════════════════════════════════════
// CALCULATION HELPERS
// ═══════════════════════════════════════════════════════════════

/**
 * Trend yüzdesini hesaplar
 */
export function calculateTrend(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

/**
 * Ortalama hesaplar
 */
export function calculateAverage(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, val) => sum + val, 0) / values.length;
}

/**
 * Yüzde hesaplar
 */
export function calculatePercentage(value: number, total: number): number {
  if (total === 0) return 0;
  return (value / total) * 100;
}

/**
 * En yüksek ve en düşük değerleri bulur
 */
export function findMinMax(values: number[]): { min: number; max: number } {
  if (values.length === 0) return { min: 0, max: 0 };
  return {
    min: Math.min(...values),
    max: Math.max(...values),
  };
}

// ═══════════════════════════════════════════════════════════════
// DATA AGGREGATION
// ═══════════════════════════════════════════════════════════════

/**
 * Veriyi gruplara ayırır
 */
export function groupDataBy<T>(
  data: T[],
  keyFn: (item: T) => string
): Record<string, T[]> {
  return data.reduce(
    (acc, item) => {
      const key = keyFn(item);
      const existing = acc[key];
      if (existing) {
        existing.push(item);
      } else {
        acc[key] = [item];
      }
      return acc;
    },
    {} as Record<string, T[]>
  );
}

/**
 * Veriyi belirli bir alana göre sıralar
 */
export function sortDataBy<T>(
  data: T[],
  keyFn: (item: T) => number,
  order: 'asc' | 'desc' = 'desc'
): T[] {
  return [...data].sort((a, b) => {
    const diff = keyFn(a) - keyFn(b);
    return order === 'asc' ? diff : -diff;
  });
}

/**
 * En iyi N öğeyi getirir
 */
export function getTopN<T>(
  data: T[],
  n: number,
  keyFn: (item: T) => number
): T[] {
  return sortDataBy(data, keyFn, 'desc').slice(0, n);
}

/**
 * En kötü N öğeyi getirir
 */
export function getBottomN<T>(
  data: T[],
  n: number,
  keyFn: (item: T) => number
): T[] {
  return sortDataBy(data, keyFn, 'asc').slice(0, n);
}
