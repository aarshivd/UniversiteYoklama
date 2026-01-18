// ═══════════════════════════════════════════════════════════════
// CHART TYPE DEFINITIONS
// ═══════════════════════════════════════════════════════════════

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { StatCardVariant, StatCardSize } from './constants';

// ═══════════════════════════════════════════════════════════════
// BASE PROPS
// ═══════════════════════════════════════════════════════════════

/**
 * Tüm chart komponentlerinin ortak props'ları
 */
export interface BaseChartProps {
  /** Chart başlığı */
  title: string;
  /** Opsiyonel alt başlık */
  subtitle?: string;
  /** Yükleniyor durumu */
  loading?: boolean;
  /** Hata mesajı */
  error?: string | null;
  /** Chart yüksekliği (px veya CSS değeri) */
  height?: number | string;
  /** Yenile butonu callback'i */
  onRefresh?: () => void;
  /** Export butonu callback'i */
  onExport?: () => void;
  /** Tam ekran butonu callback'i */
  onFullscreen?: () => void;
  /** Ek CSS class'ları */
  className?: string;
  /** Animasyon aktif mi */
  animated?: boolean;
}

// ═══════════════════════════════════════════════════════════════
// CHART WRAPPER PROPS
// ═══════════════════════════════════════════════════════════════

export interface ChartWrapperProps extends BaseChartProps {
  /** Chart içeriği */
  children: ReactNode;
  /** Header'da ek aksiyonlar */
  headerActions?: ReactNode;
  /** Footer içeriği */
  footer?: ReactNode;
}

// ═══════════════════════════════════════════════════════════════
// LINE CHART
// ═══════════════════════════════════════════════════════════════

export interface LineConfig {
  /** Veri alanı adı */
  dataKey: string;
  /** Görünen ad */
  name: string;
  /** Çizgi rengi */
  color?: string;
  /** Çizgi kalınlığı */
  strokeWidth?: number;
  /** Nokta göster */
  dot?: boolean;
  /** Çizgi tipi */
  type?: 'monotone' | 'linear' | 'step' | 'basis' | 'natural';
  /** Kesikli çizgi */
  dashed?: boolean;
}

export interface LineChartProps extends BaseChartProps {
  /** Chart verisi */
  data: Record<string, unknown>[];
  /** Çizgi konfigürasyonları */
  lines: LineConfig[];
  /** X ekseni veri alanı */
  xAxisKey: string;
  /** X ekseni değer formatlayıcı */
  xAxisFormatter?: (value: unknown) => string;
  /** X ekseni tipi */
  xAxisType?: 'category' | 'number';
  /** Y ekseni aralığı */
  yAxisDomain?: [number | 'auto', number | 'auto'];
  /** Y ekseni değer formatlayıcı */
  yAxisFormatter?: (value: number) => string;
  /** Y ekseni birimi */
  yAxisUnit?: string;
  /** Tooltip değer formatlayıcı */
  tooltipFormatter?: (value: number, name: string) => string;
  /** Referans çizgisi */
  referenceLine?: ReferenceLineConfig;
  /** Legend göster */
  showLegend?: boolean;
  /** Legend pozisyonu */
  legendPosition?: 'top' | 'bottom';
  /** Gradient göster */
  showGradient?: boolean;
}

// ═══════════════════════════════════════════════════════════════
// BAR CHART
// ═══════════════════════════════════════════════════════════════

export interface BarConfig {
  /** Veri alanı adı */
  dataKey: string;
  /** Görünen ad */
  name: string;
  /** Bar rengi */
  color?: string;
  /** Stack grubu ID'si */
  stackId?: string;
  /** Köşe yuvarlaklığı */
  radius?: [number, number, number, number];
}

export interface BarChartProps extends BaseChartProps {
  /** Chart verisi */
  data: Record<string, unknown>[];
  /** Bar konfigürasyonları */
  bars: BarConfig[];
  /** X ekseni veri alanı */
  xAxisKey: string;
  /** Layout yönü */
  layout?: 'horizontal' | 'vertical';
  /** Stacked mod */
  stacked?: boolean;
  /** X ekseni değer formatlayıcı */
  xAxisFormatter?: (value: unknown) => string;
  /** Y ekseni aralığı */
  yAxisDomain?: [number | 'auto', number | 'auto'];
  /** Y ekseni değer formatlayıcı */
  yAxisFormatter?: (value: number) => string;
  /** Tooltip değer formatlayıcı */
  tooltipFormatter?: (value: number, name: string) => string;
  /** Legend göster */
  showLegend?: boolean;
  /** Bar genişliği */
  barSize?: number;
  /** Bar arası boşluk */
  barGap?: number;
  /** Bar üstünde label göster */
  showLabels?: boolean;
  /** Değere göre renk belirleme fonksiyonu */
  colorByValue?: (value: number) => string;
  /** Bar tıklama callback'i */
  onBarClick?: (data: Record<string, unknown>, index: number) => void;
}

// ═══════════════════════════════════════════════════════════════
// PIE CHART
// ═══════════════════════════════════════════════════════════════

export interface PieDataItem {
  /** Segment adı */
  name: string;
  /** Segment değeri */
  value: number;
  /** Segment rengi */
  color?: string;
}

export interface PieChartProps extends BaseChartProps {
  /** Chart verisi */
  data: PieDataItem[];
  /** Donut modu */
  donut?: boolean;
  /** İç yarıçap (donut için) */
  innerRadius?: number;
  /** Dış yarıçap */
  outerRadius?: number;
  /** Merkez etiketi (donut için) */
  centerLabel?: {
    value: string | number;
    label: string;
  };
  /** Tooltip değer formatlayıcı */
  tooltipFormatter?: (value: number, name: string) => string;
  /** Legend göster */
  showLegend?: boolean;
  /** Legend pozisyonu */
  legendPosition?: 'right' | 'bottom';
  /** Aktif segment index'i */
  activeIndex?: number;
  /** Segment tıklama callback'i */
  onSliceClick?: (data: PieDataItem, index: number) => void;
}

// ═══════════════════════════════════════════════════════════════
// AREA CHART
// ═══════════════════════════════════════════════════════════════

export interface AreaConfig {
  /** Veri alanı adı */
  dataKey: string;
  /** Görünen ad */
  name: string;
  /** Alan rengi */
  color?: string;
  /** Dolgu opaklığı */
  fillOpacity?: number;
  /** Çizgi kalınlığı */
  strokeWidth?: number;
  /** Çizgi tipi */
  type?: 'monotone' | 'linear' | 'step' | 'basis' | 'natural';
  /** Stack grubu ID'si */
  stackId?: string;
}

export interface AreaChartProps extends BaseChartProps {
  /** Chart verisi */
  data: Record<string, unknown>[];
  /** Alan konfigürasyonları */
  areas: AreaConfig[];
  /** X ekseni veri alanı */
  xAxisKey: string;
  /** Stacked mod */
  stacked?: boolean;
  /** X ekseni değer formatlayıcı */
  xAxisFormatter?: (value: unknown) => string;
  /** Y ekseni aralığı */
  yAxisDomain?: [number | 'auto', number | 'auto'];
  /** Y ekseni değer formatlayıcı */
  yAxisFormatter?: (value: number) => string;
  /** Tooltip değer formatlayıcı */
  tooltipFormatter?: (value: number, name: string) => string;
  /** Referans çizgisi */
  referenceLine?: ReferenceLineConfig;
  /** Legend göster */
  showLegend?: boolean;
}

// ═══════════════════════════════════════════════════════════════
// STAT CARD
// ═══════════════════════════════════════════════════════════════

export interface StatCardTrend {
  /** Yüzdesel değişim değeri */
  value: number;
  /** Trend açıklaması */
  label?: string;
  /** Manuel pozitif/negatif belirleme (yoksa otomatik) */
  isPositive?: boolean;
}

export interface StatCardProps {
  /** Kart başlığı */
  title: string;
  /** Ana değer */
  value: string | number;
  /** İkon komponenti */
  icon: LucideIcon;
  /** Özel ikon rengi */
  iconColor?: string;
  /** Özel ikon arka plan rengi */
  iconBgColor?: string;
  /** Trend bilgisi */
  trend?: StatCardTrend;
  /** Alt başlık */
  subtitle?: string;
  /** Varyant stili */
  variant?: StatCardVariant;
  /** Boyut */
  size?: StatCardSize;
  /** Yükleniyor durumu */
  loading?: boolean;
  /** Tıklama callback'i */
  onClick?: () => void;
  /** Ek CSS class'ları */
  className?: string;
}

// ═══════════════════════════════════════════════════════════════
// COMMON TYPES
// ═══════════════════════════════════════════════════════════════

export interface ReferenceLineConfig {
  /** Y değeri */
  y: number;
  /** Etiket metni */
  label: string;
  /** Çizgi rengi */
  color?: string;
  /** Kesikli çizgi */
  dashed?: boolean;
}

export interface TooltipPayload {
  name: string;
  value: number;
  color: string;
  dataKey: string;
  payload: Record<string, unknown>;
}

export interface ChartTooltipProps {
  /** Aktif mi */
  active?: boolean;
  /** Tooltip verisi */
  payload?: TooltipPayload[];
  /** X ekseni değeri */
  label?: string;
  /** Değer formatlayıcı */
  formatter?: (value: number, name: string) => string;
  /** Label formatlayıcı */
  labelFormatter?: (label: string) => string;
  /** Ek CSS class'ları */
  className?: string;
}

export interface ChartLegendProps {
  /** Legend verisi */
  payload?: Array<{
    value: string;
    color: string;
    type?: string;
    id?: string;
  }>;
  /** Ek CSS class'ları */
  className?: string;
}

// ═══════════════════════════════════════════════════════════════
// SKELETON & EMPTY STATE
// ═══════════════════════════════════════════════════════════════

export interface ChartSkeletonProps {
  /** Yükseklik */
  height?: number | string;
  /** Skeleton tipi */
  type?: 'line' | 'bar' | 'pie' | 'area';
  /** Ek CSS class'ları */
  className?: string;
}

export interface ChartEmptyStateProps {
  /** Başlık */
  title?: string;
  /** Açıklama */
  description?: string;
  /** İkon */
  icon?: LucideIcon;
  /** Aksiyon butonu */
  action?: {
    label: string;
    onClick: () => void;
  };
  /** Ek CSS class'ları */
  className?: string;
}

export interface ChartErrorProps {
  /** Hata mesajı */
  message: string;
  /** Yeniden deneme callback'i */
  onRetry?: () => void;
  /** Ek CSS class'ları */
  className?: string;
}
