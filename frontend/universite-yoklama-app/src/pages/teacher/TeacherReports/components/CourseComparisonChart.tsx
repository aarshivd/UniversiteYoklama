'use client';


import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { Skeleton } from '@/components/atoms/Skeleton';
import { ChartTooltip, percentageFormatter } from '@/components/organisms/Charts/ChartTooltip';
import { useTranslation } from '@/hooks/useTranslation';
import { CHART_COLORS } from '../types';
import type { CourseComparisonData } from '../types';

interface CourseComparisonChartProps {
  readonly data: readonly CourseComparisonData[];
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function CourseComparisonChart({
  data,
  isLoading = false,
  reducedMotion = false,
}: Readonly<CourseComparisonChartProps>) {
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
        <BarChart3 className="w-12 h-12 mb-4" aria-hidden="true" />
        <p>{t('report.noCourseData')}</p>
      </div>
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data as CourseComparisonData[]}
          margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(38,47,89,0.1)" />
          <XAxis
            dataKey="courseCode"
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
                formatter={(value) => percentageFormatter(Number(value))}
              />
            }
          />
          <Legend
            wrapperStyle={{ paddingTop: 10 }}
            formatter={(value) => (
              <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">{value}</span>
            )}
          />
          <Bar
            dataKey="theoretical"
            name={t('teacher.theoretical')}
            fill={CHART_COLORS.theoretical}
            radius={[4, 4, 0, 0]}
            isAnimationActive={!reducedMotion}
          />
          <Bar
            dataKey="practical"
            name={t('teacher.practical')}
            fill={CHART_COLORS.practical}
            radius={[4, 4, 0, 0]}
            isAnimationActive={!reducedMotion}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
