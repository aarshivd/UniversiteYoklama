'use client';

import { useMemo, useState, useCallback } from 'react';
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Sector,
} from 'recharts';
import { ChartWrapper } from './ChartWrapper';
import { ChartTooltip } from './ChartTooltip';
import { ChartEmptyState } from './ChartEmptyState';
import { MTU_CHART_COLORS, PIE_DEFAULTS, CHART_ANIMATION } from './constants';
import type { PieChartProps, PieDataItem } from './types';

/**
 * Active shape renderer for hover effect
 */
const renderActiveShape = (props: Record<string, unknown>) => {
  const {
    cx,
    cy,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    fill,
  } = props as {
    cx: number;
    cy: number;
    innerRadius: number;
    outerRadius: number;
    startAngle: number;
    endAngle: number;
    fill: string;
  };

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={(outerRadius as number) + 10}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        style={{ filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.15))' }}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={(outerRadius as number) + 15}
        outerRadius={(outerRadius as number) + 20}
        fill={fill}
        opacity={0.3}
      />
    </g>
  );
};

/**
 * Glassmorphism tasarımlı pasta grafik komponenti
 *
 * Özellikler:
 * - Donut modu
 * - Center label
 * - Active slice efekti
 * - Custom legend
 * - Click handler
 *
 * @example
 * ```tsx
 * <PieChart
 *   title="Katılım Dağılımı"
 *   data={[
 *     { name: 'Katıldı', value: 85, color: '#10B981' },
 *     { name: 'Katılmadı', value: 10, color: '#F43F5E' },
 *     { name: 'Mazeretli', value: 5, color: '#F59E0B' },
 *   ]}
 *   donut
 *   centerLabel={{ value: '85%', label: 'Katılım' }}
 * />
 * ```
 */
export function PieChart({
  data,
  title,
  subtitle,
  donut = false,
  innerRadius: customInnerRadius,
  outerRadius: customOuterRadius,
  centerLabel,
  loading = false,
  error = null,
  height = 300,
  tooltipFormatter,
  showLegend = true,
  legendPosition = 'right',
  activeIndex: controlledActiveIndex,
  onSliceClick,
  animated = true,
  onRefresh,
  onExport,
  className,
}: PieChartProps) {
  const [internalActiveIndex, setInternalActiveIndex] = useState<number | undefined>(undefined);
  const activeIndex = controlledActiveIndex ?? internalActiveIndex;

  // Process data with colors
  const processedData = useMemo(() => {
    return data.map((item, index) => ({
      ...item,
      color: item.color || MTU_CHART_COLORS.series[index % MTU_CHART_COLORS.series.length],
    }));
  }, [data]);

  // Calculate total for percentage display
  const total = useMemo(() => {
    return data.reduce((sum, item) => sum + item.value, 0);
  }, [data]);

  // Radius calculations
  const innerRadius = donut ? (customInnerRadius ?? PIE_DEFAULTS.innerRadius) : 0;
  const outerRadius = customOuterRadius ?? PIE_DEFAULTS.outerRadius;

  const handleMouseEnter = useCallback(
    (_: unknown, index: number) => {
      if (controlledActiveIndex === undefined) {
        setInternalActiveIndex(index);
      }
    },
    [controlledActiveIndex]
  );

  const handleMouseLeave = useCallback(() => {
    if (controlledActiveIndex === undefined) {
      setInternalActiveIndex(undefined);
    }
  }, [controlledActiveIndex]);

  const handleClick = useCallback(
    (_: unknown, index: number) => {
      if (onSliceClick) {
        onSliceClick(processedData[index], index);
      }
    },
    [onSliceClick, processedData]
  );

  // Check if data is empty
  const isEmpty = !data || data.length === 0;

  // Default tooltip formatter for pie charts
  const defaultTooltipFormatter = useCallback(
    (value: number) => {
      const percentage = ((value / total) * 100).toFixed(1);
      return `${value.toLocaleString('tr-TR')} (%${percentage})`;
    },
    [total]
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
          <RechartsPieChart>
            <Pie
              data={processedData}
              cx="50%"
              cy="50%"
              innerRadius={innerRadius}
              outerRadius={outerRadius}
              paddingAngle={PIE_DEFAULTS.paddingAngle}
              dataKey="value"
              nameKey="name"
              activeIndex={activeIndex}
              activeShape={renderActiveShape}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              onClick={handleClick}
              animationDuration={animated ? CHART_ANIMATION.duration : 0}
              animationEasing={CHART_ANIMATION.easing as 'ease-out'}
              cursor={onSliceClick ? 'pointer' : undefined}
            >
              {processedData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  stroke="white"
                  strokeWidth={2}
                />
              ))}
            </Pie>

            {/* Center label for donut */}
            {donut && centerLabel && (
              <g>
                <text
                  x="50%"
                  y="45%"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-gray-900 dark:fill-white font-bold text-2xl"
                >
                  {centerLabel.value}
                </text>
                <text
                  x="50%"
                  y="57%"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-gray-500 dark:fill-gray-400 text-sm"
                >
                  {centerLabel.label}
                </text>
              </g>
            )}

            {/* Tooltip */}
            <Tooltip
              content={
                <ChartTooltip formatter={tooltipFormatter || defaultTooltipFormatter} />
              }
            />

            {/* Legend */}
            {showLegend && (
              <Legend
                layout={legendPosition === 'right' ? 'vertical' : 'horizontal'}
                align={legendPosition === 'right' ? 'right' : 'center'}
                verticalAlign={legendPosition === 'right' ? 'middle' : 'bottom'}
                iconType="circle"
                formatter={(value: string) => (
                  <span className="text-gray-700 dark:text-gray-300">{value}</span>
                )}
              />
            )}
          </RechartsPieChart>
        </ResponsiveContainer>
      )}
    </ChartWrapper>
  );
}
