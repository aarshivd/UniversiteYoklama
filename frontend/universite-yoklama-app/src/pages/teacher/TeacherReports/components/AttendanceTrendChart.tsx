'use client';

import { useTranslation } from '@/hooks/useTranslation';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Skeleton } from '@/components/atoms/Skeleton';
import { ChartTooltip, percentageFormatter } from '@/components/organisms/Charts/ChartTooltip';
import { CHART_COLORS } from '../types';
import type { TrendData } from '../types';

interface AttendanceTrendChartProps {
  readonly data: readonly TrendData[];
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function AttendanceTrendChart({
  data,
  isLoading = false,
  reducedMotion = false,
}: Readonly<AttendanceTrendChartProps>) {
  const { t } = useTranslation();
  // Loading state
  if (isLoading) {
  
    return (
      <div className="h-64" aria-busy="true">
        <Skeleton variant="glass" height="100%" className="rounded-lg" />
      </div>
    );
  }

  // Empty state
  if (data.length === 0) {
  
    return (
      <div className="flex flex-col items-center justify-center h-64 text-mtu-gray-500 dark:text-mtu-gray-400">
        <TrendingUp className="w-12 h-12 mb-4" aria-hidden="true" />
        <p>{t('report.noTrendData')}</p>
      </div>
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data as TrendData[]}
          margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(38,47,89,0.1)" />
          <XAxis
            dataKey="month"
            tick={{ fill: '#727271', fontSize: 12 }}
            axisLine={{ stroke: 'rgba(38,47,89,0.1)' }}
          />
          <YAxis
            tick={{ fill: '#727271', fontSize: 12 }}
            axisLine={{ stroke: 'rgba(38,47,89,0.1)' }}
            domain={[0, 100]}
            tickFormatter={(value) => `${value}%`}
          />
          <Tooltip
            content={
              <ChartTooltip
                formatter={(value, name) =>
                  name === 'Katılım Oranı'
                    ? percentageFormatter(Number(value))
                    : String(value)
                }
              />
            }
          />
          <Legend
            wrapperStyle={{ paddingTop: 10 }}
            formatter={(value) => (
              <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">{value}</span>
            )}
          />
          <Line
            type="monotone"
            dataKey="attendanceRate"
            name={t('common.attendanceRate')}
            stroke={CHART_COLORS.trend}
            strokeWidth={2}
            dot={{ fill: CHART_COLORS.trend, strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: CHART_COLORS.trend, strokeWidth: 2 }}
            isAnimationActive={!reducedMotion}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
