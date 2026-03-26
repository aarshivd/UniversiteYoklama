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
import { Badge } from '@/components/atoms/Badge';
import { ChartTooltip, numberFormatter } from '@/components/organisms/Charts';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/hooks/useTranslation';
import type { DepartmentStats as DepartmentStatsType } from '../types';

interface DepartmentStatsProps {
  stats: DepartmentStatsType | undefined;
}

export default function DepartmentStats({ stats }: DepartmentStatsProps) {
  const { resolvedTheme } = useTheme();
  const { t } = useTranslation();
  const isDark = resolvedTheme === 'dark';

  const chartTheme = {
    grid: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(38,47,89,0.06)',
    axisTick: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(38,47,89,0.5)',
    axisLine: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(38,47,89,0.08)',
  };

  if (!stats) {
    return (
      <GlassCard variant="colored" padding="lg" className="h-full">
        <div className="h-64 flex items-center justify-center">
          <div className="w-full h-full bg-mtu-navy-50/50 dark:bg-white/5 animate-pulse rounded-xl" />
        </div>
      </GlassCard>
    );
  }

  const chartData = [
    {
      name: t('admin.studentLabel'),
      value: stats.totalStudents,
      fill: '#12A7CD', // turquoise
    },
    {
      name: t('admin.teacherLabel'),
      value: stats.totalTeachers,
      fill: '#B99C71', // gold
    },
    {
      name: t('admin.courseLabel'),
      value: stats.totalCourses,
      fill: '#EF7F1A', // orange
    },
  ];

  return (
    <GlassCard variant="colored" padding="lg" shadow="md" className="h-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 shadow-sm">
            <Building2 className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">{t('admin.departmentStatistics')}</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{stats.departmentName ?? t('admin.department')}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary" size="xs">{stats.totalStudents} {t('admin.students')}</Badge>
          <Badge variant="warning" size="xs">{stats.totalTeachers} {t('admin.teachers')}</Badge>
          <Badge variant="info" size="xs">{stats.totalCourses} {t('admin.courses')}</Badge>
        </div>
      </div>

      <div className="glass-chart-bg p-4 h-48 sm:h-64">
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
            <Bar dataKey="value" name={t('admin.quantity')} radius={[8, 8, 0, 0]} barSize={48} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
