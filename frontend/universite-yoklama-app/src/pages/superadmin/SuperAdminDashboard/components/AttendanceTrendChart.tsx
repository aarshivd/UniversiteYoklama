'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE TREND CHART COMPONENT
// SVG-based chart showing attendance trend by department
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { TrendingUp } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { TrendDataPoint } from '../types';
import { CHART_COLORS } from '../types';

interface AttendanceTrendChartProps {
  data: TrendDataPoint[];
  isLoading?: boolean;
}

export default function AttendanceTrendChart({
  data,
  isLoading,
}: AttendanceTrendChartProps) {
  if (isLoading || data.length === 0) {
    return <ChartSkeleton />;
  }

  const maxValue = Math.max(...data.map((d) => d.value), 100);
  const minValue = Math.min(...data.map((d) => d.value), 0);
  const valueRange = maxValue - minValue || 1;

  // Chart dimensions
  const width = 100;
  const height = 60;
  const padding = { top: 5, right: 5, bottom: 15, left: 10 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Generate path points
  const points = data.map((d, i) => ({
    x: padding.left + (i * chartWidth) / (data.length - 1 || 1),
    y: padding.top + chartHeight - ((d.value - minValue) / valueRange) * chartHeight,
  }));

  // Create smooth curve path
  const linePath = points
    .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
    .join(' ');

  // Create area path for gradient fill
  const areaPath =
    linePath +
    ` L ${points[points.length - 1]?.x || padding.left} ${padding.top + chartHeight}` +
    ` L ${padding.left} ${padding.top + chartHeight} Z`;

  return (
    <GlassCard variant="solid" padding="md">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
            <TrendingUp className="w-4 h-4 text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold text-sm">Bölüm Katılım Karşılaştırması</h3>
            <p className="text-xs text-mtu-gray-400">Bölümlere göre katılım oranları</p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-48"
          preserveAspectRatio="none"
        >
          {/* Gradient definition */}
          <defs>
            <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity="0.3" />
              <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 25, 50, 75, 100].map((tick) => {
            const y =
              padding.top + chartHeight - ((tick - minValue) / valueRange) * chartHeight;
            return (
              <g key={tick}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={width - padding.right}
                  y2={y}
                  stroke="white"
                  strokeOpacity="0.1"
                  strokeDasharray="2,2"
                />
                <text
                  x={padding.left - 2}
                  y={y}
                  fill="white"
                  fillOpacity="0.4"
                  fontSize="3"
                  textAnchor="end"
                  dominantBaseline="middle"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          <motion.path
            d={areaPath}
            fill="url(#areaGradient)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          />

          {/* Line */}
          <motion.path
            d={linePath}
            fill="none"
            stroke={CHART_COLORS.primary}
            strokeWidth="0.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />

          {/* Data points */}
          {points.map((point, i) => (
            <motion.g key={i}>
              <motion.circle
                cx={point.x}
                cy={point.y}
                r="1.5"
                fill={CHART_COLORS.primary}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5 + i * 0.05 }}
              />
              {/* X-axis label */}
              <text
                x={point.x}
                y={height - 3}
                fill="white"
                fillOpacity="0.5"
                fontSize="2.5"
                textAnchor="middle"
              >
                {data[i]?.date}
              </text>
            </motion.g>
          ))}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-white/10">
        {data.slice(0, 5).map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor:
                  item.value >= 70
                    ? CHART_COLORS.success
                    : item.value >= 50
                    ? CHART_COLORS.warning
                    : CHART_COLORS.danger,
              }}
            />
            <span className="text-xs text-mtu-gray-400">{item.label || item.date}</span>
            <span
              className={`text-xs font-medium ${
                item.value >= 70
                  ? 'text-emerald-400'
                  : item.value >= 50
                  ? 'text-amber-400'
                  : 'text-red-400'
              }`}
            >
              %{item.value.toFixed(1)}
            </span>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

function ChartSkeleton() {
  return (
    <GlassCard variant="solid" padding="md">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-white/10 animate-pulse" />
        <div className="space-y-1">
          <div className="w-32 h-4 bg-white/10 rounded animate-pulse" />
          <div className="w-24 h-3 bg-white/10 rounded animate-pulse" />
        </div>
      </div>
      <div className="h-48 bg-white/5 rounded-lg animate-pulse" />
    </GlassCard>
  );
}
