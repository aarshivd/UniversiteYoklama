'use client';


import { useMemo } from 'react';
import {
  LineChart as RechartsLineChart,
  Line,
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
import type { LineChartProps } from './types';


export function LineChart({
  data,
  lines,
  xAxisKey,
  title,
  subtitle,
  loading = false,
  error = null,
  height = CHART_DEFAULTS.height,
  xAxisFormatter,
  xAxisType = 'category',
  yAxisDomain = [0, 'auto'],
  yAxisFormatter,
  yAxisUnit,
  tooltipFormatter,
  referenceLine,
  showLegend = true,
  legendPosition = 'top',
  showGradient = true,
  animated = true,
  onRefresh,
  onExport,
  className,
}: LineChartProps) {
  const processedLines = useMemo(() => {
  
    return lines.map((line, index) => ({
      ...line,
      color: line.color || MTU_CHART_COLORS.series[index % MTU_CHART_COLORS.series.length],
      strokeWidth: line.strokeWidth || CHART_DEFAULTS.strokeWidth,
      dot: line.dot ?? true,
      type: line.type || 'monotone',
    }));
  }, [lines]);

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
          <RechartsLineChart
            data={data}
            margin={CHART_DEFAULTS.margin}
          >
            {}
            {showGradient && (
              <defs>
                {processedLines.map((line) => (
                  <linearGradient
                    key={`gradient-${line.dataKey}`}
                    id={`line-gradient-${line.dataKey}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor={line.color} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={line.color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
            )}

            {}
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="currentColor"
              className="text-gray-200 dark:text-gray-700"
              opacity={0.5}
            />

            {}
            <XAxis
              dataKey={xAxisKey}
              type={xAxisType}
              tickFormatter={xAxisFormatter}
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={{
                stroke: 'currentColor',
                className: 'text-gray-300 dark:text-gray-600',
              }}
              className="text-gray-600 dark:text-gray-400"
            />

            {}
            <YAxis
              domain={yAxisDomain}
              tickFormatter={yAxisFormatter}
              unit={yAxisUnit}
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={{
                stroke: 'currentColor',
                className: 'text-gray-300 dark:text-gray-600',
              }}
              className="text-gray-600 dark:text-gray-400"
            />

            {}
            <Tooltip
              content={
                <ChartTooltip
                  formatter={tooltipFormatter}
                  labelFormatter={xAxisFormatter ? (label) => xAxisFormatter(label) : undefined}
                />
              }
            />

            {}
            {showLegend && (
              <Legend
                content={<ChartLegend />}
                verticalAlign={legendPosition}
              />
            )}

            {}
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

            {}
            {processedLines.map((line) => (
              <Line
                key={line.dataKey}
                type={line.type}
                dataKey={line.dataKey}
                name={line.name}
                stroke={line.color}
                strokeWidth={line.strokeWidth}
                strokeDasharray={line.dashed ? '5 5' : undefined}
                dot={
                  line.dot
                    ? {
                        r: CHART_DEFAULTS.dotRadius,
                        fill: line.color,
                        strokeWidth: 2,
                        stroke: '#fff',
                      }
                    : false
                }
                activeDot={{
                  r: CHART_DEFAULTS.activeDotRadius,
                  fill: line.color,
                  strokeWidth: 2,
                  stroke: '#fff',
                }}
                fill={showGradient ? `url(#line-gradient-${line.dataKey})` : undefined}
                animationDuration={animated ? CHART_ANIMATION.duration : 0}
                animationEasing={CHART_ANIMATION.easing as 'ease-out'}
              />
            ))}
          </RechartsLineChart>
        </ResponsiveContainer>
      )}
    </ChartWrapper>
  );
}

