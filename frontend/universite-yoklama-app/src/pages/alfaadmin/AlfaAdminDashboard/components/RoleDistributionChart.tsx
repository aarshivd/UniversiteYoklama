'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// ROLE DISTRIBUTION CHART — Dual-theme donut chart with glassmorphism
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { PieChart, Users } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { GlassCard } from '@/components/molecules/GlassCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { RoleDistributionData } from '../types';

interface RoleDistributionChartProps {
  data: RoleDistributionData[];
  isLoading: boolean;
}

export default function RoleDistributionChart({
  data,
  isLoading,
}: Readonly<RoleDistributionChartProps>) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  if (isLoading) {
    return <ChartSkeleton />;
  }

  const total = data.reduce((sum, item) => sum + item.value, 0);

  // Calculate SVG pie chart segments
  const segments = data.reduce<{ start: number; end: number; color: string; name: string; value: number; percentage: number }[]>(
    (acc, item) => {
  
      const percentage = (item.value / total) * 100;
      const start = acc.at(-1)?.end ?? 0;
      const end = start + percentage;
      acc.push({
        start,
        end,
        color: item.color,
        name: item.name,
        value: item.value,
        percentage,
      });
      return acc;
    },
    []
  );

  // Convert percentage to SVG arc coordinates
  const polarToCartesian = (centerX: number, centerY: number, radius: number, angleInDegrees: number) => {
  
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: centerX + radius * Math.cos(angleInRadians),
      y: centerY + radius * Math.sin(angleInRadians),
    };
  };

  const describeArc = (x: number, y: number, radius: number, startAngle: number, endAngle: number) => {
  
    const start = polarToCartesian(x, y, radius, endAngle);
    const end = polarToCartesian(x, y, radius, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
    return [
      'M', start.x, start.y,
      'A', radius, radius, 0, largeArcFlag, 0, end.x, end.y,
      'L', x, y,
      'Z',
    ].join(' ');
  };

  return (
    <GlassCard variant="light" padding="md" className="border-l-4 border-l-mtu-turquoise-500">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <PieChart className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-base text-mtu-navy-900 dark:text-white font-semibold">{t('alfaAdmin.userDistribution')}</h3>
          <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('alfaAdmin.totalUsersCount', { count: total })}</p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-center gap-8">
        {/* Pie Chart */}
        <div className="relative w-48 h-48 flex-shrink-0">
          <svg
            viewBox="0 0 100 100"
            className="transform -rotate-90"
            role="img"
            aria-label={t('alfaAdmin.userDistributionChartAria', { count: total })}
          >
            {segments.map((segment, index) => {
  
              const startAngle = (segment.start / 100) * 360;
              const endAngle = (segment.end / 100) * 360;

              // Handle full circle case
              if (segment.percentage >= 99.9) {
                return (
                  <circle
                    key={index}
                    cx="50"
                    cy="50"
                    r="40"
                    fill={segment.color}
                  />
                );
              }

              return (
                <motion.path
                  key={index}
                  d={describeArc(50, 50, 40, startAngle, endAngle)}
                  fill={segment.color}
                  initial={reducedMotion ? undefined : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={reducedMotion ? { duration: 0 } : { delay: index * 0.1 }}
                />
              );
            })}
            {/* Inner circle for donut effect — theme-aware */}
            <circle cx="50" cy="50" r="25" className="fill-white dark:fill-[#070911]" />
          </svg>

          {/* Center text */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <Users className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 mx-auto mb-1" />
              <p className="text-2xl font-bold text-mtu-navy-900 dark:text-white">{total}</p>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex-1 space-y-2 w-full">
          {data.map((item, index) => (
            <motion.div
              key={item.name}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-mtu-gray-50/60 dark:bg-white/5"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-mtu-navy-800 dark:text-mtu-gray-300 text-sm font-medium">{item.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-base text-mtu-navy-900 dark:text-white font-bold">{item.value}</span>
                <span className="text-mtu-gray-500 text-sm font-semibold w-14 text-right">
                  %{item.percentage.toFixed(1)}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}

function ChartSkeleton() {
  return (
    <GlassCard variant="light" padding="md" className="border-l-4 border-l-mtu-turquoise-500">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
        <div className="space-y-1">
          <div className="w-32 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          <div className="w-24 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
        </div>
      </div>
      <div className="flex flex-col lg:flex-row items-center gap-8">
        <div className="w-48 h-48 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse flex-shrink-0" />
        <div className="flex-1 space-y-2 w-full">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-10 rounded-lg bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          ))}
        </div>
      </div>
    </GlassCard>
  );
}
