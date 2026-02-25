'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY COMPARISON CHART — Horizontal BarChart with color-by-value
// ═══════════════════════════════════════════════════════════════════════════════

import { Building2 } from 'lucide-react';
import { BarChart } from '@/components/organisms/Charts';
import type { FacultyChartData } from '../types';
import { getAttendanceColor } from '../types';

interface FacultyComparisonChartProps {
  data: FacultyChartData[];
  isLoading?: boolean;
}

export default function FacultyComparisonChart({ data, isLoading }: FacultyComparisonChartProps) {
  const chartData = data.map((d) => ({
    name: d.name.length > 25 ? d.name.substring(0, 22) + '...' : d.name,
    fullName: d.name,
    attendanceRate: Number(d.attendanceRate.toFixed(1)),
    studentCount: d.studentCount,
    studentsAtRisk: d.studentsAtRisk,
  }));

  return (
    <BarChart
      title="Fakülte Katılım Karşılaştırması"
      subtitle={`${data.length} fakülte`}
      data={chartData}
      bars={[
        {
          dataKey: 'attendanceRate',
          name: 'Katılım Oranı (%)',
          radius: [0, 4, 4, 0],
        },
      ]}
      xAxisKey="name"
      layout="vertical"
      height={Math.max(300, data.length * 60)}
      yAxisDomain={[0, 100]}
      showLabels
      barSize={28}
      colorByValue={(value) => getAttendanceColor(value as number)}
      tooltipFormatter={(value, name) => {
        if (name === 'Katılım Oranı (%)') return `%${value}`;
        return String(value);
      }}
      loading={isLoading}
      animated
    />
  );
}
