'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Calendar } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { AttendanceTrendPoint } from '../types';
import { CHART_COLORS } from '../types';

interface AttendanceTrendChartProps {
  data: AttendanceTrendPoint[];
  isLoading?: boolean;
}

export default function AttendanceTrendChart({ data, isLoading }: AttendanceTrendChartProps) {
  // Calculate chart dimensions
  const chartHeight = 200;
  const chartWidth = 100; // percentage

  // Calculate min/max for scaling
  const { minRate, maxRate, avgRate } = useMemo(() => {
    if (data.length === 0) return { minRate: 0, maxRate: 100, avgRate: 0 };

    const rates = data.map(d => d.rate);
    const min = Math.min(...rates);
    const max = Math.max(...rates);
    const avg = rates.reduce((sum, r) => sum + r, 0) / rates.length;

    return {
      minRate: Math.floor(min / 10) * 10,
      maxRate: Math.ceil(max / 10) * 10,
      avgRate: Math.round(avg * 10) / 10,
    };
  }, [data]);

  // Generate path for the line chart
  const linePath = useMemo(() => {
    if (data.length === 0) return '';

    const range = maxRate - minRate || 1;
    const xStep = chartWidth / (data.length - 1 || 1);

    const points = data.map((point, index) => {
      const x = index * xStep;
      const y = chartHeight - ((point.rate - minRate) / range) * chartHeight;
      return `${x},${y}`;
    });

    return `M ${points.join(' L ')}`;
  }, [data, minRate, maxRate, chartWidth]);

  // Generate area path (filled area under line)
  const areaPath = useMemo(() => {
    if (data.length === 0) return '';

    const range = maxRate - minRate || 1;
    const xStep = chartWidth / (data.length - 1 || 1);

    const points = data.map((point, index) => {
      const x = index * xStep;
      const y = chartHeight - ((point.rate - minRate) / range) * chartHeight;
      return `${x},${y}`;
    });

    return `M 0,${chartHeight} L ${points.join(' L ')} L ${chartWidth},${chartHeight} Z`;
  }, [data, minRate, maxRate, chartWidth]);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (Number.isNaN(date.getTime())) return dateString;
      return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    } catch {
      return dateString;
    }
  };

  if (isLoading) {
    return (
      <GlassCard variant="light" padding="md">
        <div className="animate-pulse">
          <div className="h-6 bg-white/10 rounded w-40 mb-4" />
          <div className="h-48 bg-white/5 rounded" />
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="md">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
            <TrendingUp className="w-5 h-5 text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Katılım Trendi</h3>
            <p className="text-sm text-mtu-gray-400">Son 7 gün</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-mtu-turquoise-400">%{avgRate}</p>
          <p className="text-xs text-mtu-gray-400">Ortalama</p>
        </div>
      </div>

      {/* Chart */}
      {data.length > 0 ? (
        <div className="relative">
          {/* Y-axis labels */}
          <div className="absolute left-0 top-0 bottom-0 w-10 flex flex-col justify-between text-xs text-mtu-gray-500">
            <span>%{maxRate}</span>
            <span>%{Math.round((maxRate + minRate) / 2)}</span>
            <span>%{minRate}</span>
          </div>

          {/* Chart area */}
          <div className="ml-12 mr-2">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-48"
              preserveAspectRatio="none"
            >
              {/* Grid lines */}
              <defs>
                <linearGradient id="areaGradient" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity="0.3" />
                  <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 25, 50, 75, 100].map((percent) => (
                <line
                  key={percent}
                  x1="0"
                  y1={(percent / 100) * chartHeight}
                  x2={chartWidth}
                  y2={(percent / 100) * chartHeight}
                  stroke="white"
                  strokeOpacity="0.1"
                  strokeDasharray="2"
                />
              ))}

              {/* Area */}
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
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1, ease: 'easeInOut' }}
              />

              {/* Data points */}
              {data.map((point, index) => {
                const range = maxRate - minRate || 1;
                const xStep = chartWidth / (data.length - 1 || 1);
                const x = index * xStep;
                const y = chartHeight - ((point.rate - minRate) / range) * chartHeight;

                return (
                  <motion.circle
                    key={`point-${point.date}`}
                    cx={x}
                    cy={y}
                    r={3}
                    fill={CHART_COLORS.primary}
                    initial={{ scale: 0, r: 3 }}
                    animate={{ scale: 1, r: 3 }}
                    whileHover={{ scale: 1.5, r: 4 }}
                    transition={{ delay: 0.5 + index * 0.1 }}
                    style={{ cursor: 'pointer' }}
                  />
                );
              })}
            </svg>

            {/* X-axis labels */}
            <div className="flex justify-between mt-2 text-xs text-mtu-gray-500">
              {data.map((point) => (
                <span key={`label-${point.date}`} className="text-center">
                  {formatDate(point.date)}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Calendar className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <p className="text-mtu-gray-400">Henüz trend verisi yok</p>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-white/10">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: CHART_COLORS.primary }}
          />
          <span className="text-sm text-mtu-gray-400">Katılım Oranı</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5" style={{ backgroundColor: CHART_COLORS.primary }} />
          <span className="text-sm text-mtu-gray-400">Trend</span>
        </div>
      </div>
    </GlassCard>
  );
}
