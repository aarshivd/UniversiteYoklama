'use client';

import { motion } from 'framer-motion';
import { TrendingUp } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Spinner } from '@/components/atoms/Spinner';
import type { TrendDataPoint } from '../types';
import { CHART_COLORS } from '../types';

interface UniversityTrendChartProps {
  data: TrendDataPoint[];
  isLoading: boolean;
}

export default function UniversityTrendChart({
  data,
  isLoading,
}: UniversityTrendChartProps) {
  if (isLoading) {
    return (
      <GlassCard variant="solid" padding="md">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (data.length === 0) {
    return (
      <GlassCard variant="solid" padding="md">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-emerald-500/20">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          </div>
          <h3 className="text-white font-semibold">Haftalık Trend</h3>
        </div>
        <div className="flex items-center justify-center py-12">
          <p className="text-mtu-gray-400">Görüntülenecek veri bulunamadı</p>
        </div>
      </GlassCard>
    );
  }

  // Chart dimensions
  const width = 100;
  const height = 40;
  const padding = 2;

  const maxAttendance = Math.max(...data.map((d) => d.attendance));
  const minAttendance = Math.min(...data.map((d) => d.attendance));
  const range = maxAttendance - minAttendance || 1;

  // Generate points for the line
  const points = data.map((d, i) => {
    const x = padding + (i / (data.length - 1)) * (width - padding * 2);
    const y = height - padding - ((d.attendance - minAttendance) / range) * (height - padding * 2);
    return { x, y, ...d };
  });

  // Create SVG path
  const linePath = points.map((p, i) => (i === 0 ? `M ${p.x},${p.y}` : `L ${p.x},${p.y}`)).join(' ');

  // Area path
  const areaPath = `${linePath} L ${points[points.length - 1].x},${height - padding} L ${padding},${height - padding} Z`;

  // Calculate average
  const avgAttendance = data.reduce((sum, d) => sum + d.attendance, 0) / data.length;

  return (
    <GlassCard variant="solid" padding="md">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/20">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Haftalık Katılım Trendi</h3>
            <p className="text-sm text-mtu-gray-400">Son 7 gün</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-white">%{avgAttendance.toFixed(1)}</p>
          <p className="text-sm text-mtu-gray-400">Ortalama</p>
        </div>
      </div>

      {/* Chart */}
      <div className="relative h-48">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          {/* Gradient */}
          <defs>
            <linearGradient id="alfaAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity="0.3" />
              <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 25, 50, 75, 100].map((percent) => {
            const y = height - padding - (percent / 100) * (height - padding * 2);
            return (
              <line
                key={percent}
                x1={padding}
                y1={y}
                x2={width - padding}
                y2={y}
                stroke="rgba(255,255,255,0.1)"
                strokeDasharray="2,2"
              />
            );
          })}

          {/* Area */}
          <motion.path
            d={areaPath}
            fill="url(#alfaAreaGradient)"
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
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1 }}
          />

          {/* Data points */}
          {points.map((point, index) => (
            <motion.circle
              key={index}
              cx={point.x}
              cy={point.y}
              r="1"
              fill={CHART_COLORS.primary}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 + index * 0.05 }}
            />
          ))}
        </svg>

        {/* X-axis labels */}
        <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2">
          {data.map((d, i) => (
            <span key={i} className="text-xs text-mtu-gray-500">
              {d.date}
            </span>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-center gap-6">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-turquoise-500" />
          <span className="text-sm text-mtu-gray-400">Katılım Oranı</span>
        </div>
      </div>
    </GlassCard>
  );
}
