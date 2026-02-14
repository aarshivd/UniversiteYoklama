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
import type { AdminDepartmentStatistics } from '../types';

interface AttendanceOverviewProps {
  statistics: AdminDepartmentStatistics | undefined;
}

export default function AttendanceOverview({
  statistics,
}: AttendanceOverviewProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const chartTheme = {
    grid: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(38,47,89,0.08)',
    axisTick: isDark ? '#9CA3AF' : '#4B5563',
    axisLine: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(38,47,89,0.12)',
  };

  if (!statistics) {
    return (
      <GlassCard variant="strong" padding="lg">
        <div className="h-64 flex items-center justify-center">
          <div className="w-full h-full bg-mtu-gray-100 dark:bg-white/5 animate-pulse rounded-xl" />
        </div>
      </GlassCard>
    );
  }

  // Create mock weekly data based on rates
  const weeklyData = [
    { day: 'Pzt', rate: statistics.weeklyAttendanceRate * 0.95 },
    { day: 'Sal', rate: statistics.weeklyAttendanceRate * 0.98 },
    { day: 'Çar', rate: statistics.weeklyAttendanceRate * 1.02 },
    { day: 'Per', rate: statistics.weeklyAttendanceRate },
    { day: 'Cum', rate: statistics.weeklyAttendanceRate * 0.97 },
  ].map((item) => ({
    ...item,
    rate: Math.min(100, Math.max(0, item.rate)),
  }));

  return (
    <GlassCard variant="strong" padding="lg">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <TrendingUp className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
            Katılım Genel Bakış
          </h3>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-mtu-turquoise-500" />
            <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
              Haftalık: %{statistics.weeklyAttendanceRate.toFixed(1)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-purple-500" />
            <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
              Aylık: %{statistics.monthlyAttendanceRate.toFixed(1)}
            </span>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="p-3 rounded-xl bg-mtu-turquoise-50 dark:bg-white/5 border border-mtu-turquoise-200 dark:border-white/10 text-center">
          <p className="text-2xl font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
            %{statistics.weeklyAttendanceRate.toFixed(0)}
          </p>
          <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 mt-1">Haftalık Ort.</p>
        </div>
        <div className="p-3 rounded-xl bg-purple-50 dark:bg-white/5 border border-purple-200 dark:border-white/10 text-center">
          <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
            %{statistics.monthlyAttendanceRate.toFixed(0)}
          </p>
          <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 mt-1">Aylık Ort.</p>
        </div>
        <div className="p-3 rounded-xl bg-mtu-navy-50 dark:bg-white/5 border border-mtu-navy-200 dark:border-white/10 text-center">
          <p className="text-2xl font-bold text-mtu-navy-700 dark:text-white">
            {statistics.todaySessions}
          </p>
          <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 mt-1">Bugünkü Oturum</p>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-white/5 border border-emerald-200 dark:border-white/10 text-center">
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {statistics.activeSessions}
          </p>
          <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 mt-1">Aktif Oturum</p>
        </div>
      </div>

      {/* Chart */}
      <div className="h-64">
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
              stroke="#12A7CD"
              strokeWidth={2}
              dot={{ fill: '#12A7CD', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: '#12A7CD', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
