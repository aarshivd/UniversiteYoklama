'use client';



import { BarChart } from '@/components/organisms/Charts';
import { useTranslation } from '@/hooks/useTranslation';
import type { FacultyChartData } from '../types';
import { getAttendanceColor } from '../types';

interface FacultyComparisonChartProps {
  data: FacultyChartData[];
  isLoading?: boolean;
}

export default function FacultyComparisonChart({ data, isLoading }: FacultyComparisonChartProps) {
  const { t } = useTranslation();

  const chartData = data.map((d) => ({
    name: d.name.length > 25 ? d.name.substring(0, 22) + '...' : d.name,
    fullName: d.name,
    attendanceRate: Number(d.attendanceRate.toFixed(1)),
    studentCount: d.studentCount,
    studentsAtRisk: d.studentsAtRisk,
  }));

  const attendanceRateLabel = t('report.attendanceRatePct');

  return (
    <BarChart
      title={t('report.facultyAttendanceComparison')}
      subtitle={t('report.facultyBadge', { count: data.length })}
      data={chartData}
      bars={[
        {
          dataKey: 'attendanceRate',
          name: attendanceRateLabel,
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
        if (name === attendanceRateLabel) return `%${value}`;
        return String(value);
      }}
      loading={isLoading}
      animated
    />
  );
}

