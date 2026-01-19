'use client';

import { motion } from 'framer-motion';
import { PieChart, Users } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Spinner } from '@/components/atoms/Spinner';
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
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="md">
        <output className="flex items-center justify-center py-12" aria-live="polite">
          <Spinner size="lg" />
          <span className="sr-only">Rol dağılımı yükleniyor...</span>
        </output>
      </GlassCard>
    );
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
    <GlassCard variant="strong" padding="md">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-purple-500/20">
          <PieChart className="w-5 h-5 text-purple-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Kullanıcı Dağılımı</h3>
          <p className="text-sm text-mtu-gray-400">{total} toplam kullanıcı</p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-center gap-8">
        {/* Pie Chart */}
        <div className="relative w-48 h-48">
          <svg
            viewBox="0 0 100 100"
            className="transform -rotate-90"
            role="img"
            aria-label={`Kullanıcı dağılımı pasta grafiği. Toplam ${total} kullanıcı.`}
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
            {/* Inner circle for donut effect */}
            <circle cx="50" cy="50" r="25" fill="#0a0e1a" />
          </svg>

          {/* Center text */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <Users className="w-6 h-6 text-mtu-turquoise-400 mx-auto mb-1" />
              <p className="text-lg font-bold text-white">{total}</p>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex-1 space-y-3">
          {data.map((item, index) => (
            <motion.div
              key={item.name}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-mtu-gray-300">{item.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-white font-medium">{item.value}</span>
                <span className="text-mtu-gray-500 text-sm w-12 text-right">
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
