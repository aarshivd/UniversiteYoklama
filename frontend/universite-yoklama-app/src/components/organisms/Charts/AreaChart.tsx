'use client';


import { useMemo } from 'react';
import {
  AreaChart as RechartsAreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { ChartWrapper } from './ChartWrapper';
import { ChartTooltip } from './ChartTooltip';
import { ChartLegend } from './ChartLegend';
import { ChartEmptyState } from './ChartEmptyState';
import { MTU_CHART_COLORS, CHART_DEFAULTS, CHART_ANIMATION } from './constants';
import type { AreaChartProps } from './types';

/**
 * Glassmorphism tasarımlı alan grafik komponenti
 *
 * Özellikler:
 * - Gradient fill
 * - Stacked areas
 * - Multiple areas
 * - Reference line
 *
 * @example
 * ```tsx
 * <AreaChart
 *   title="Haftalık Trend"
 *   data={weeklyData}
 *   areas={[
 *     { dataKey: 'theoretical', name: 'Teorik', color: '#262F59' },
 *     { dataKey: 'practical', name: 'Uygulama', color: '#12A7CD' },
 *   ]}
 *   xAxisKey="week"
 *   stacked
 * />
 * ```
 */
export function AreaChart({
  data,
  areas,
  xAxisKey,
  title,
  subtitle,
  stacked = false,
  loading = false,
  error = null,
  height = CHART_DEFAULTS.height,
  xAxisFormatter,
  yAxisDomain = [0, 'auto'],
  yAxisFormatter,
  tooltipFormatter,
  referenceLine,
  showLegend = true,
  animated = true,
  onRefresh,
  onExport,
  className,
}: AreaChartProps) {
  // Process area configs with default colors
  const processedAreas = useMemo(() => {
  
    return areas.map((area, index) => ({
      ...area,
      color: area.color || MTU_CHART_COLORS.series[index % MTU_CHART_COLORS.series.length],
      fillOpacity: area.fillOpacity ?? 0.6,
      strokeWidth: area.strokeWidth || CHART_DEFAULTS.strokeWidth,
      type: area.type || 'monotone',
      stackId: stacked ? 'stack' : area.stackId,
    }));
  }, [areas, stacked]);

  // Check if data is empty
  const isEmpty = !data || data.length === 0;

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
          <RechartsAreaChart
            data={data}
            margin={CHART_DEFAULTS.margin}
          >
            {/* Gradient definitions */}
            <defs>
              {processedAreas.map((area) => (
                <linearGradient
                  key={`gradient-${area.dataKey}`}
                  id={`area-gradient-${area.dataKey}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor={area.color} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={area.color} stopOpacity={0.1} />
                </linearGradient>
              ))}
            </defs>

            {/* Grid */}
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="currentColor"
              className="text-gray-200 dark:text-gray-700"
              opacity={0.5}
            />

            {/* X Axis */}
            <XAxis
              dataKey={xAxisKey}
              tickFormatter={xAxisFormatter}
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={{
                stroke: 'currentColor',
                className: 'text-gray-300 dark:text-gray-600',
              }}
              className="text-gray-600 dark:text-gray-400"
            />

            {/* Y Axis */}
            <YAxis
              domain={yAxisDomain}
              tickFormatter={yAxisFormatter}
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={{
                stroke: 'currentColor',
                className: 'text-gray-300 dark:text-gray-600',
              }}
              className="text-gray-600 dark:text-gray-400"
            />

            {/* Tooltip */}
            <Tooltip
              content={
                <ChartTooltip
                  formatter={tooltipFormatter}
                  labelFormatter={xAxisFormatter ? (label) => xAxisFormatter(label) : undefined}
                />
              }
            />

            {/* Legend */}
            {showLegend && <Legend content={<ChartLegend />} />}

            {/* Reference line */}
            {referenceLine && (
              <ReferenceLine
                y={referenceLine.y}
                stroke={referenceLine.color || MTU_CHART_COLORS.warning}
                strokeDasharray={referenceLine.dashed !== false ? '5 5' : undefined}
                label={{
                  value: referenceLine.label,
                  position: 'right',
                  fill: referenceLine.color || MTU_CHART_COLORS.warning,
                  fontSize: 12,
                }}
              />
            )}

            {/* Areas */}
            {processedAreas.map((area) => (
              <Area
                key={area.dataKey}
                type={area.type}
                dataKey={area.dataKey}
                name={area.name}
                stroke={area.color}
                strokeWidth={area.strokeWidth}
                fill={`url(#area-gradient-${area.dataKey})`}
                fillOpacity={area.fillOpacity}
                stackId={area.stackId}
                animationDuration={animated ? CHART_ANIMATION.duration : 0}
                animationEasing={CHART_ANIMATION.easing as 'ease-out'}
              />
            ))}
          </RechartsAreaChart>
        </ResponsiveContainer>
      )}
    </ChartWrapper>
  );
}
