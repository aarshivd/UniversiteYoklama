'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Building2 } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ChartTooltip, numberFormatter } from '@/components/organisms/Charts';
import { useTheme } from '@/contexts/ThemeContext';
import type { DepartmentStats as DepartmentStatsType } from '../types';

interface DepartmentStatsProps {
  stats: DepartmentStatsType | undefined;
}

export default function DepartmentStats({ stats }: DepartmentStatsProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const chartTheme = {
    grid: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(38,47,89,0.08)',
    axisTick: isDark ? '#9CA3AF' : '#4B5563',
    axisLine: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(38,47,89,0.12)',
  };

  if (!stats) {
    return (
      <GlassCard variant="colored" padding="lg" className="h-full">
        <div className="h-64 flex items-center justify-center">
          <div className="w-full h-full bg-mtu-gray-100 dark:bg-white/5 animate-pulse rounded-xl" />
        </div>
      </GlassCard>
    );
  }

  const chartData = [
    {
      name: 'Öğrenci',
      value: stats.totalStudents,
      fill: '#12A7CD',
    },
    {
      name: 'Öğretmen',
      value: stats.totalTeachers,
      fill: '#8B5CF6',
    },
    {
      name: 'Ders',
      value: stats.totalCourses,
      fill: '#F59E0B',
    },
  ];

  return (
    <GlassCard variant="colored" padding="lg" className="h-full">
      <div className="flex items-center gap-3 mb-6">
        <Building2 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        <div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">Bölüm İstatistikleri</h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{stats.departmentName ?? 'Bölüm'}</p>
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
            <XAxis
              dataKey="name"
              tick={{ fill: chartTheme.axisTick, fontSize: 12 }}
              axisLine={{ stroke: chartTheme.axisLine }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: chartTheme.axisTick, fontSize: 12 }}
              axisLine={{ stroke: chartTheme.axisLine }}
              tickLine={false}
            />
            <Tooltip content={<ChartTooltip formatter={(value) => numberFormatter(Number(value))} />} />
            <Bar dataKey="value" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
