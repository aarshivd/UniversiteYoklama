'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ChartTooltip, percentageFormatter } from '@/components/organisms/Charts';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/hooks/useTranslation';
import type { AdminDepartmentStatistics } from '../types';

interface AttendanceOverviewProps {
  statistics: AdminDepartmentStatistics | undefined;
}

export default function AttendanceOverview({
  statistics,
}: AttendanceOverviewProps) {
  const { resolvedTheme } = useTheme();
  const { t } = useTranslation();
  const isDark = resolvedTheme === 'dark';

  const chartTheme = {
    grid: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(38,47,89,0.06)',
    axisTick: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(38,47,89,0.5)',
    axisLine: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(38,47,89,0.08)',
  };

  if (!statistics) {
    return (
      <GlassCard variant="strong" padding="lg">
        <div className="h-64 flex items-center justify-center">
          <div className="w-full h-full bg-mtu-navy-50/50 dark:bg-white/5 animate-pulse rounded-xl" />
        </div>
      </GlassCard>
    );
  }

  // Approximate weekly variation from the average rates
  const dayLabels = [t('admin.monday'), t('admin.tuesday'), t('admin.wednesday'), t('admin.thursday'), t('admin.friday')];
  const weeklyData = [
    { day: dayLabels[0], rate: statistics.weeklyAttendanceRate * 0.95, monthlyRate: statistics.monthlyAttendanceRate * 0.97 },
    { day: dayLabels[1], rate: statistics.weeklyAttendanceRate * 0.98, monthlyRate: statistics.monthlyAttendanceRate * 0.99 },
    { day: dayLabels[2], rate: statistics.weeklyAttendanceRate * 1.02, monthlyRate: statistics.monthlyAttendanceRate * 1.01 },
    { day: dayLabels[3], rate: statistics.weeklyAttendanceRate, monthlyRate: statistics.monthlyAttendanceRate },
    { day: dayLabels[4], rate: statistics.weeklyAttendanceRate * 0.97, monthlyRate: statistics.monthlyAttendanceRate * 0.98 },
  ].map((item) => ({
    ...item,
    rate: Math.min(100, Math.max(0, item.rate)),
    monthlyRate: Math.min(100, Math.max(0, item.monthlyRate)),
  }));

  const summaryCards = [
    {
      label: t('admin.weeklyAverage'),
      value: `%${statistics.weeklyAttendanceRate.toFixed(0)}`,
      valueColor: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
      borderColor: 'border-t-2 border-t-mtu-turquoise-500',
      bgFill: 'bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/8',
    },
    {
      label: t('admin.monthlyAverage'),
      value: `%${statistics.monthlyAttendanceRate.toFixed(0)}`,
      valueColor: 'text-mtu-gold-600 dark:text-mtu-gold-400',
      borderColor: 'border-t-2 border-t-mtu-gold-500',
      bgFill: 'bg-mtu-gold-50/40 dark:bg-mtu-gold-500/8',
    },
    {
      label: t('admin.todaySessions'),
      value: statistics.todaySessions,
      valueColor: 'text-mtu-navy-700 dark:text-white',
      borderColor: 'border-t-2 border-t-mtu-navy-500',
      bgFill: 'bg-mtu-navy-50/40 dark:bg-mtu-navy-500/8',
    },
    {
      label: t('admin.activeSessions'),
      value: statistics.activeSessions,
      valueColor: statistics.activeSessions > 0 ? 'text-mtu-orange-600 dark:text-mtu-orange-400' : 'text-mtu-gray-500 dark:text-mtu-gray-400',
      borderColor: 'border-t-2 border-t-mtu-orange-500',
      bgFill: statistics.activeSessions > 0 ? 'bg-mtu-orange-50/40 dark:bg-mtu-orange-500/8' : '',
    },
  ];

  return (
    <GlassCard variant="strong" padding="lg" shadow="md">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
            <TrendingUp className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
            {t('admin.attendanceOverview')}
          </h3>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-mtu-turquoise-500" />
            <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
              {t('admin.weekly')}: %{statistics.weeklyAttendanceRate.toFixed(1)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-mtu-gold-500" />
            <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
              {t('admin.monthly')}: %{statistics.monthlyAttendanceRate.toFixed(1)}
            </span>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {summaryCards.map((card) => (
          <GlassCard
            key={card.label}
            variant="mini"
            padding="xs"
            shadow="xs"
            className={`text-center min-h-24 flex flex-col items-center justify-center ${card.borderColor} ${card.bgFill} hover:shadow-[0_6px_24px_rgba(38,47,89,0.12)] hover:-translate-y-1 transition-all duration-300`}
          >
            <p className={`text-2xl font-bold ${card.valueColor}`}>
              {card.value}
            </p>
            <p className="text-xs font-medium text-mtu-gray-600 dark:text-mtu-gray-400 mt-1">{card.label}</p>
          </GlassCard>
        ))}
      </div>

      {/* Chart */}
      <div className="glass-chart-bg p-4 h-48 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={weeklyData}
            margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
            <XAxis
              dataKey="day"
              tick={{ fill: chartTheme.axisTick, fontSize: 12 }}
              axisLine={{ stroke: chartTheme.axisLine }}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: chartTheme.axisTick, fontSize: 12 }}
              axisLine={{ stroke: chartTheme.axisLine }}
              tickLine={false}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip content={<ChartTooltip formatter={(value) => percentageFormatter(Number(value))} />} />
            <Line
              type="monotone"
              dataKey="rate"
              name={t('admin.weekly')}
              stroke="#12A7CD"
              strokeWidth={2}
              dot={{ fill: '#12A7CD', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: '#12A7CD', strokeWidth: 2 }}
            />
            <Line
              type="monotone"
              dataKey="monthlyRate"
              name={t('admin.monthly')}
              stroke="#B99C71"
              strokeWidth={1.5}
              strokeDasharray="5 5"
              dot={false}
              activeDot={{ r: 4, stroke: '#B99C71', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
