'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE TREND CHART COMPONENT
// SVG-based chart with multi-color data points by attendance rate
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { TrendingUp } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { MTU_CHART_COLORS } from '@/components/organisms/Charts/constants';
import { getRiskColor } from '@/utils/chartHelpers';
import type { TrendDataPoint } from '../types';

// Text color class based on attendance rate (dual-theme)
const getRiskTextClass = (rate: number): string => {
  
  if (rate >= 70) return 'text-emerald-600 dark:text-emerald-400';
  if (rate >= 50) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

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

  // 70% threshold line Y position
  const y70 = padding.top + chartHeight - ((70 - minValue) / valueRange) * chartHeight;

  return (
    <GlassCard variant="light" padding="md" className="border-l-4 border-l-mtu-turquoise-500">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <TrendingUp className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold text-sm">Bölüm Katılım Karşılaştırması</h3>
            <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">Bölümlere göre katılım oranları</p>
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
            <linearGradient id="areaGradientSuperAdmin" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#262F59" stopOpacity="0.4" />
              <stop offset="35%" stopColor="#12A7CD" stopOpacity="0.3" />
              <stop offset="65%" stopColor="#B99C71" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#EF7F1A" stopOpacity="0.1" />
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
                  className="stroke-mtu-gray-300/40 dark:stroke-white/10"
                  strokeDasharray="2,2"
                />
                <text
                  x={padding.left - 2}
                  y={y}
                  className="fill-mtu-gray-500 dark:fill-white/40"
                  fontSize="3"
                  textAnchor="end"
                  dominantBaseline="middle"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* 70% threshold reference line */}
          <line
            x1={padding.left}
            y1={y70}
            x2={width - padding.right}
            y2={y70}
            stroke="#10B981"
            strokeWidth="0.3"
            strokeDasharray="2,1"
            opacity="0.6"
          />
          <text
            x={width - padding.right + 1}
            y={y70}
            fill="#10B981"
            fontSize="2.5"
            textAnchor="start"
            dominantBaseline="middle"
          >
            hedef
          </text>

          {/* Area fill */}
          <motion.path
            d={areaPath}
            fill="url(#areaGradientSuperAdmin)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          />

          {/* Line */}
          <motion.path
            d={linePath}
            fill="none"
            stroke={MTU_CHART_COLORS.primary}
            strokeWidth="0.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />

          {/* Data points — multi-color by attendance rate */}
          {points.map((point, i) => (
            <motion.g key={i}>
              {/* Glow circle */}
              <circle
                cx={point.x}
                cy={point.y}
                r="3.5"
                fill={getRiskColor(data[i]?.value ?? 0)}
                opacity="0.25"
              />
              {/* Main point */}
              <motion.circle
                cx={point.x}
                cy={point.y}
                r="2.5"
                fill={getRiskColor(data[i]?.value ?? 0)}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5 + i * 0.05 }}
              />
              {/* X-axis label */}
              <text
                x={point.x}
                y={height - 3}
                className="fill-mtu-gray-500 dark:fill-white/50"
                fontSize="2.5"
                textAnchor="middle"
              >
                {data[i]?.date}
              </text>
            </motion.g>
          ))}
        </svg>
      </div>

      {/* Legend — grid layout with pills */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-mtu-gray-100 dark:border-white/10">
        {data.map((item, i) => (
          <div key={i} className={`flex items-center gap-2 px-2 py-1.5 rounded-lg ${
            item.value >= 70
              ? 'bg-emerald-50/60 dark:bg-emerald-500/5'
              : item.value >= 50
                ? 'bg-amber-50/60 dark:bg-amber-500/5'
                : 'bg-red-50/60 dark:bg-red-500/5'
          }`}>
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: getRiskColor(item.value) }}
            />
            <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 truncate">{item.label || item.date}</span>
            <span className={`text-xs font-bold ml-auto ${getRiskTextClass(item.value)}`}>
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
    <GlassCard variant="light" padding="md" className="border-l-4 border-l-mtu-turquoise-500">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
        <div className="space-y-1">
          <div className="w-32 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          <div className="w-24 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
        </div>
      </div>
      <div className="h-48 bg-mtu-navy-50/30 dark:bg-white/5 rounded-lg animate-pulse" />
    </GlassCard>
  );
}
