'use client';


import { useMemo } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import {
  AreaChart,
  MTU_CHART_COLORS,
  percentageFormatter,
  shortDateFormatter,
} from '@/components/organisms/Charts';
import type { AttendanceTrendPoint } from '../types';
import type { ReportFilters } from '../types';

interface AttendanceTrendChartProps {
  data: AttendanceTrendPoint[];
  isLoading?: boolean;
  dateRange?: ReportFilters['dateRange'];
}

export default function AttendanceTrendChart({
  data,
  isLoading,
  dateRange = 'week',
}: AttendanceTrendChartProps) {
  const { t } = useTranslation();

  const DATE_RANGE_LABELS: Record<string, string> = {
    week: t('admin.last7Days'),
    month: t('admin.last30Days'),
    semester: t('admin.thisSemester'),
    year: t('admin.thisYear'),
    custom: t('admin.customDateRange'),
  };

  // Calculate average rate for reference line
  const avgRate = useMemo(() => {

    if (data.length === 0) return 0;
    const rates = data.map(d => d.rate);
    return Math.round((rates.reduce((sum, r) => sum + r, 0) / rates.length) * 10) / 10;
  }, [data]);

  // Transform data for recharts - format dates as short Turkish labels
  const chartData = useMemo(() => {

    return data.map(d => ({
      date: d.date,
      rate: d.rate,
      sessions: d.sessions,
    }));
  }, [data]);

  const subtitle = DATE_RANGE_LABELS[dateRange] || t('admin.last7Days');

  return (
    <AreaChart
      title={t('admin.attendanceTrend')}
      subtitle={`${subtitle} • ${t('admin.average')}: %${avgRate}`}
      loading={isLoading}
      data={chartData}
      areas={[
        {
          dataKey: 'rate',
          name: t('admin.attendanceRate'),
          color: MTU_CHART_COLORS.primary,
        },
      ]}
      xAxisKey="date"
      xAxisFormatter={(value) => shortDateFormatter(String(value))}
      yAxisDomain={[0, 100]}
      yAxisFormatter={percentageFormatter}
      tooltipFormatter={(value) => `%${Number(value).toFixed(1)}`}
      referenceLine={
        avgRate > 0
          ? {
            y: avgRate,
            label: `${t('admin.avg')}: %${avgRate}`,
            color: MTU_CHART_COLORS.warning,
          }
          : undefined
      }
      height={300}
    />
  );
}
