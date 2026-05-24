'use client';


import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { ChartTooltipProps, TooltipPayload } from '@/components/organisms/Charts';
import { useTranslation } from '@/hooks/useTranslation';
import type { CourseComparisonData } from '../types';

interface AttendanceChartProps {
  data: CourseComparisonData[];
  isLoading?: boolean;
}

const CustomTooltip = ({ active, payload, label }: Readonly<ChartTooltipProps>) => {
  
  if (active && payload && payload.length) {
    return (
      <div className="bg-mtu-navy-900/95 border border-white/10 rounded-lg p-3 shadow-xl">
        <p className="text-sm font-medium text-white mb-2">{label}</p>
        {payload.map((entry: TooltipPayload, index: number) => (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-mtu-gray-400">{entry.name}:</span>
            <span className="text-white font-medium">%{entry.value?.toFixed(1)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function AttendanceChart({ data, isLoading }: Readonly<AttendanceChartProps>) {
  const { t } = useTranslation();

  const chartData = useMemo(() => {

    return data.map(item => ({
      name: item.courseCode,
      fullName: item.courseName,
      [t('attendance.theoretical')]: item.theoretical,
      [t('attendance.practical')]: item.practical,
    }));
  }, [data, t]);

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="md">
        <div className="animate-pulse">
          <div className="h-6 w-48 bg-white/10 rounded mb-4" />
          <div className="h-64 bg-white/10 rounded" />
        </div>
      </GlassCard>
    );
  }

  if (data.length === 0) {
    return (
      <GlassCard variant="default" padding="md">
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-4">
          {t('report.courseComparison')}
        </h3>
        <div className="h-64 flex items-center justify-center text-mtu-gray-500 dark:text-mtu-gray-400">
          {t('report.noComparisonData')}
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/20 dark:border-mtu-turquoise-500/10">
      <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-4">
        {t('report.courseAttendanceComparison')}
      </h3>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(38,47,89,0.1)" className="dark:[stroke:rgba(255,255,255,0.1)]" />
            <XAxis
              dataKey="name"
              tick={{ fill: '#9CA3AF', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#9CA3AF', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              tickLine={false}
              domain={[0, 100]}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
            <Legend
              wrapperStyle={{ paddingTop: 12 }}
              formatter={(value) => <span className="text-xs text-mtu-navy-600 dark:text-mtu-gray-300">{value}</span>}
            />
            <Bar
              dataKey={t('attendance.theoretical')}
              fill="#12A7CD"
              radius={[4, 4, 0, 0]}
              maxBarSize={48}
            />
            <Bar
              dataKey={t('attendance.practical')}
              fill="#EF7F1A"
              radius={[4, 4, 0, 0]}
              maxBarSize={48}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
        <div className="flex flex-wrap gap-4 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-mtu-turquoise-500" />
            <span>{t('report.legendGood')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-mtu-gold-500" />
            <span>{t('report.legendAttention')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-mtu-orange-500" />
            <span>{t('report.legendRisky')}</span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

