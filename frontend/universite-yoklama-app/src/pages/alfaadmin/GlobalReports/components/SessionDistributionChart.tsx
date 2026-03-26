'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// SESSION DISTRIBUTION CHART — PieChart donut showing faculty session counts
// ═══════════════════════════════════════════════════════════════════════════════

import { PieChart } from '@/components/organisms/Charts';
import type { SessionDistributionData } from '../types';

interface SessionDistributionChartProps {
  data: SessionDistributionData[];
  isLoading?: boolean;
}

export default function SessionDistributionChart({
  data,
  isLoading,
}: SessionDistributionChartProps) {
  const totalSessions = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <PieChart
      title="Fakülte Oturum Dağılımı"
      subtitle={`${totalSessions} toplam oturum`}
      data={data}
      donut
      innerRadius={65}
      outerRadius={100}
      centerLabel={{
        value: totalSessions,
        label: 'Oturum',
      }}
      showLegend
      legendPosition="right"
      tooltipFormatter={(value, name) => `${name}: ${value} oturum`}
      height={320}
      loading={isLoading}
      animated
    />
  );
}
