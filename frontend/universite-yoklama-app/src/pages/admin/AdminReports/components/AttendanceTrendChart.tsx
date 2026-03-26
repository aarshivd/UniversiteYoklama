'use client';

import { useMemo } from 'react';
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

const DATE_RANGE_LABELS: Record<string, string> = {
  week: 'Son 7 Gün',
  month: 'Son 30 Gün',
  semester: 'Bu Dönem',
  year: 'Bu Yıl',
  custom: 'Özel Tarih Aralığı',
};

export default function AttendanceTrendChart({
  data,
  isLoading,
  dateRange = 'week',
}: AttendanceTrendChartProps) {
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

  const subtitle = DATE_RANGE_LABELS[dateRange] || 'Son 7 Gün';

  return (
    <AreaChart
      title="Katılım Trendi"
      subtitle={`${subtitle} • Ortalama: %${avgRate}`}
      loading={isLoading}
      data={chartData}
      areas={[
        {
          dataKey: 'rate',
          name: 'Katılım Oranı (%)',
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
            label: `Ort: %${avgRate}`,
            color: MTU_CHART_COLORS.warning,
          }
          : undefined
      }
      height={300}
    />
  );
}
