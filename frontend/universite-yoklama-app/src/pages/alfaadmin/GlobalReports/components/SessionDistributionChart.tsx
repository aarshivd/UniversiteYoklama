'use client';



import { PieChart } from '@/components/organisms/Charts';
import { useTranslation } from '@/hooks/useTranslation';
import type { SessionDistributionData } from '../types';

interface SessionDistributionChartProps {
  data: SessionDistributionData[];
  isLoading?: boolean;
}

export default function SessionDistributionChart({
  data,
  isLoading,
}: SessionDistributionChartProps) {
  const { t } = useTranslation();
  const totalSessions = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <PieChart
      title={t('report.facultySessionDistribution')}
      subtitle={t('report.totalSessionsBadge', { count: totalSessions })}
      data={data}
      donut
      innerRadius={65}
      outerRadius={100}
      centerLabel={{
        value: totalSessions,
        label: t('report.sessionLabel'),
      }}
      showLegend
      legendPosition="right"
      tooltipFormatter={(value, name) => `${String(name)}: ${t('report.sessionTooltipFormat', { value: String(value) })}`}
      height={320}
      loading={isLoading}
      animated
    />
  );
}

