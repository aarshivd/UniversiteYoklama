
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { StatCardVariant, StatCardSize } from './constants';



export interface BaseChartProps {

  title: string;

  subtitle?: string;

  loading?: boolean;

  error?: string | null;

  height?: number | string;

  onRefresh?: () => void;

  onExport?: () => void;

  onFullscreen?: () => void;

  className?: string;

  animated?: boolean;
}


export interface ChartWrapperProps extends BaseChartProps {

  children: ReactNode;

  headerActions?: ReactNode;

  footer?: ReactNode;
}


export interface LineConfig {

  dataKey: string;

  name: string;

  color?: string;

  strokeWidth?: number;

  dot?: boolean;

  type?: 'monotone' | 'linear' | 'step' | 'basis' | 'natural';

  dashed?: boolean;
}

export interface LineChartProps extends BaseChartProps {

  data: Record<string, unknown>[];

  lines: LineConfig[];

  xAxisKey: string;

  xAxisFormatter?: (value: unknown) => string;

  xAxisType?: 'category' | 'number';

  yAxisDomain?: [number | 'auto', number | 'auto'];

  yAxisFormatter?: (value: number) => string;

  yAxisUnit?: string;

  tooltipFormatter?: (value: number, name: string) => string;

  referenceLine?: ReferenceLineConfig;

  showLegend?: boolean;

  legendPosition?: 'top' | 'bottom';

  showGradient?: boolean;
}


export interface BarConfig {

  dataKey: string;

  name: string;

  color?: string;

  stackId?: string;

  radius?: [number, number, number, number];
}

export interface BarChartProps extends BaseChartProps {

  data: Record<string, unknown>[];

  bars: BarConfig[];

  xAxisKey: string;

  layout?: 'horizontal' | 'vertical';

  stacked?: boolean;

  xAxisFormatter?: (value: unknown) => string;

  yAxisDomain?: [number | 'auto', number | 'auto'];

  yAxisFormatter?: (value: number) => string;

  tooltipFormatter?: (value: number, name: string) => string;

  showLegend?: boolean;

  barSize?: number;

  barGap?: number;

  showLabels?: boolean;

  colorByValue?: (value: number) => string;

  onBarClick?: (data: Record<string, unknown>, index: number) => void;
}


export interface PieDataItem {

  name: string;

  value: number;

  color?: string;
}

export interface PieChartProps extends BaseChartProps {

  data: PieDataItem[];

  donut?: boolean;

  innerRadius?: number;

  outerRadius?: number;

  centerLabel?: {
    value: string | number;
    label: string;
  };

  tooltipFormatter?: (value: number, name: string) => string;

  showLegend?: boolean;

  legendPosition?: 'right' | 'bottom';

  activeIndex?: number;

  onSliceClick?: (data: PieDataItem, index: number) => void;
}


export interface AreaConfig {

  dataKey: string;

  name: string;

  color?: string;

  fillOpacity?: number;

  strokeWidth?: number;

  type?: 'monotone' | 'linear' | 'step' | 'basis' | 'natural';

  stackId?: string;
}

export interface AreaChartProps extends BaseChartProps {

  data: Record<string, unknown>[];

  areas: AreaConfig[];

  xAxisKey: string;

  stacked?: boolean;

  xAxisFormatter?: (value: unknown) => string;

  yAxisDomain?: [number | 'auto', number | 'auto'];

  yAxisFormatter?: (value: number) => string;

  tooltipFormatter?: (value: number, name: string) => string;

  referenceLine?: ReferenceLineConfig;

  showLegend?: boolean;
}


export interface StatCardTrend {

  value: number;

  label?: string;

  isPositive?: boolean;
}

export interface StatCardProps {

  title: string;

  value: string | number;

  icon: LucideIcon;

  iconColor?: string;

  iconBgColor?: string;

  trend?: StatCardTrend;

  subtitle?: string;

  variant?: StatCardVariant;

  size?: StatCardSize;

  loading?: boolean;

  onClick?: () => void;

  className?: string;
}


export interface ReferenceLineConfig {

  y: number;

  label: string;

  color?: string;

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

  active?: boolean;

  payload?: TooltipPayload[];

  label?: string;

  formatter?: (value: number, name: string) => string;

  labelFormatter?: (label: string) => string;

  className?: string;
}

export interface ChartLegendProps {

  payload?: Array<{
    value: string;
    color: string;
    type?: string;
    id?: string;
  }>;

  className?: string;
}


export interface ChartSkeletonProps {

  height?: number | string;

  type?: 'line' | 'bar' | 'pie' | 'area';

  className?: string;
}

export interface ChartEmptyStateProps {

  title?: string;

  description?: string;

  icon?: LucideIcon;

  action?: {
    label: string;
    onClick: () => void;
  };

  className?: string;
}

export interface ChartErrorProps {

  message: string;

  onRetry?: () => void;

  className?: string;
}

