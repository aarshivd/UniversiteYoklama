'use client';


import { useMemo, useCallback } from 'react';
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts';
import { usePrefersReducedMotion } from '@/hooks';
import { ChartWrapper } from './ChartWrapper';
import { ChartTooltip } from './ChartTooltip';
import { ChartLegend } from './ChartLegend';
import { ChartEmptyState } from './ChartEmptyState';
import { MTU_CHART_COLORS, CHART_DEFAULTS, CHART_ANIMATION } from './constants';
import type { BarChartProps } from './types';

/**
 * Glassmorphism tasarımlı çubuk grafik komponenti
 *
 * Özellikler:
 * - Horizontal/Vertical layout
 * - Stacked bars
 * - Data-driven colors
 * - Click handler
 * - Gradient bars
 * - Labels on bars
 *
 * @example
 * ```tsx
 * <BarChart
 *   title="Ders Bazında Katılım"
 *   data={courses}
 *   bars={[{ dataKey: 'attendanceRate', name: 'Katılım' }]}
 *   xAxisKey="courseName"
 *   layout="vertical"
 *   colorByValue={(val) => val >= 70 ? '#10B981' : '#F43F5E'}
 * />
 * ```
 */
export function BarChart({
  data,
  bars,
  xAxisKey,
  title,
  subtitle,
  layout = 'horizontal',
  stacked = false,
  loading = false,
  error = null,
  height = CHART_DEFAULTS.height,
  xAxisFormatter,
  yAxisDomain = [0, 'auto'],
  yAxisFormatter,
  tooltipFormatter,
  showLegend = true,
  barSize = CHART_DEFAULTS.barSize,
  barGap = CHART_DEFAULTS.barGap,
  showLabels = false,
  colorByValue,
  animated = true,
  onRefresh,
  onExport,
  onBarClick,
  className,
}: Readonly<BarChartProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();

  // Process bar configs with default colors
  const processedBars = useMemo(() => {
  
    return bars.map((bar, index) => ({
      ...bar,
      color: bar.color || MTU_CHART_COLORS.series[index % MTU_CHART_COLORS.series.length],
      stackId: stacked ? 'stack' : bar.stackId,
      radius: bar.radius || ([4, 4, 0, 0] as [number, number, number, number]),
    }));
  }, [bars, stacked]);

  const isVertical = layout === 'vertical';

  // Check if data is empty
  const isEmpty = !data || data.length === 0;

  // Determine if animations should be enabled
  const shouldAnimate = animated && !prefersReducedMotion;

  // Wrapper for bar click handler to match Recharts BarRectangleItem signature
  const handleBarClick = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (data: any, index: number) => {
  
      if (onBarClick && data?.payload) {
        onBarClick(data.payload as Record<string, unknown>, index);
      }
    },
    [onBarClick]
  );

  // Wrapper for label formatter to match Recharts LabelList signature
  const labelFormatter = useCallback(
    (value: unknown): string => {
  
      if (value === undefined || value === null || value === false) return '';
      if (typeof value === 'number') {
        return yAxisFormatter ? yAxisFormatter(value) : String(value);
      }
      if (typeof value === 'string') {
        return value;
      }
      return '';
    },
    [yAxisFormatter]
  );

  return (
    <ChartWrapper
      title={title}
      subtitle={subtitle}
      loading={loading}
      error={error}
      height={height}
      onRefresh={onRefresh}
      onExport={onExport}
      className={className}
    >
      {isEmpty ? (
        <ChartEmptyState />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <RechartsBarChart
            data={data}
            layout={layout}
            margin={{
              ...CHART_DEFAULTS.margin,
              left: isVertical ? 100 : CHART_DEFAULTS.margin.left,
            }}
            barSize={barSize}
            barGap={barGap}
          >
            {/* Gradient definitions */}
            <defs>
              {processedBars.map((bar) => (
                <linearGradient
                  key={`gradient-${bar.dataKey}`}
                  id={`bar-gradient-${bar.dataKey}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor={bar.color} stopOpacity={1} />
                  <stop offset="95%" stopColor={bar.color} stopOpacity={0.7} />
                </linearGradient>
              ))}
            </defs>

            {/* Grid */}
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="currentColor"
              className="text-mtu-gray-200 dark:text-mtu-gray-700"
              opacity={0.5}
              horizontal={!isVertical}
              vertical={isVertical}
            />

            {/* Axes */}
            {isVertical ? (
              <>
                <XAxis
                  type="number"
                  domain={yAxisDomain}
                  tickFormatter={yAxisFormatter}
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={{
                    stroke: 'currentColor',
                    className: 'text-mtu-gray-300 dark:text-mtu-gray-600',
                  }}
                  className="text-mtu-gray-600 dark:text-mtu-gray-400"
                />
                <YAxis
                  type="category"
                  dataKey={xAxisKey}
                  tickFormatter={xAxisFormatter}
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={{
                    stroke: 'currentColor',
                    className: 'text-mtu-gray-300 dark:text-mtu-gray-600',
                  }}
                  className="text-mtu-gray-600 dark:text-mtu-gray-400"
                  width={120}
                />
              </>
            ) : (
              <>
                <XAxis
                  dataKey={xAxisKey}
                  tickFormatter={xAxisFormatter}
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={{
                    stroke: 'currentColor',
                    className: 'text-mtu-gray-300 dark:text-mtu-gray-600',
                  }}
                  className="text-mtu-gray-600 dark:text-mtu-gray-400"
                />
                <YAxis
                  domain={yAxisDomain}
                  tickFormatter={yAxisFormatter}
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={{
                    stroke: 'currentColor',
                    className: 'text-mtu-gray-300 dark:text-mtu-gray-600',
                  }}
                  className="text-mtu-gray-600 dark:text-mtu-gray-400"
                />
              </>
            )}

            {/* Tooltip */}
            <Tooltip
              content={
                <ChartTooltip
                  formatter={tooltipFormatter}
                  labelFormatter={xAxisFormatter ? (label) => xAxisFormatter(label) : undefined}
                />
              }
              cursor={{
                fill: 'currentColor',
                className: 'text-mtu-gray-100 dark:text-mtu-gray-800',
                opacity: 0.5,
              }}
            />

            {/* Legend */}
            {showLegend && bars.length > 1 && (
              <Legend content={<ChartLegend />} />
            )}

            {/* Bars */}
            {processedBars.map((bar) => (
              <Bar
                key={bar.dataKey}
                dataKey={bar.dataKey}
                name={bar.name}
                fill={colorByValue ? undefined : `url(#bar-gradient-${bar.dataKey})`}
                stackId={bar.stackId}
                radius={bar.radius}
                animationDuration={shouldAnimate ? CHART_ANIMATION.duration : 0}
                animationEasing={CHART_ANIMATION.easing as 'ease-out'}
                onClick={onBarClick ? handleBarClick : undefined}
                cursor={onBarClick ? 'pointer' : undefined}
              >
                {/* Data-driven colors */}
                {colorByValue &&
                  data.map((entry, index) => (
                    <Cell
                      key={`bar-cell-${bar.dataKey}-${index}`}
                      fill={colorByValue(entry[bar.dataKey] as number)}
                    />
                  ))}

                {/* Labels on bars */}
                {showLabels && (
                  <LabelList
                    dataKey={bar.dataKey}
                    position={isVertical ? 'right' : 'top'}
                    formatter={labelFormatter}
                    style={{ fontSize: 11, fill: '#666' }}
                  />
                )}
              </Bar>
            ))}
          </RechartsBarChart>
        </ResponsiveContainer>
      )}
    </ChartWrapper>
  );
}
