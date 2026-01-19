'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Building2 } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { ChartTooltipProps } from '@/components/organisms/Charts';
import type { DepartmentStats as DepartmentStatsType } from '../types';

interface DepartmentStatsProps {
  stats: DepartmentStatsType | undefined;
}

// Custom tooltip component for department stats chart
function DepartmentTooltip({ active, payload, label }: Readonly<ChartTooltipProps>) {
  if (!active || !payload?.length) return null;

  return (
    <div className="bg-mtu-navy-900 border border-white/10 rounded-lg p-3 shadow-lg">
      <p className="font-medium text-white">{label}</p>
      <p className="text-sm text-mtu-turquoise-400">
        {payload[0]?.value?.toLocaleString('tr-TR') ?? '0'}
      </p>
    </div>
  );
}

export default function DepartmentStats({ stats }: DepartmentStatsProps) {
  if (!stats) {
    return (
      <GlassCard variant="default" padding="lg" className="h-full">
        <div className="h-64 flex items-center justify-center">
          <div className="w-full h-full bg-white/5 animate-pulse rounded-xl" />
        </div>
      </GlassCard>
    );
  }

  const chartData = [
    {
      name: 'Öğrenci',
      value: stats.totalStudents,
      fill: '#12A7CD',
    },
    {
      name: 'Öğretmen',
      value: stats.totalTeachers,
      fill: '#8B5CF6',
    },
    {
      name: 'Ders',
      value: stats.totalCourses,
      fill: '#F59E0B',
    },
  ];

  return (
    <GlassCard variant="default" padding="lg" className="h-full">
      <div className="flex items-center gap-3 mb-6">
        <Building2 className="w-5 h-5 text-mtu-turquoise-400" />
        <div>
          <h3 className="text-lg font-semibold text-white">Bölüm İstatistikleri</h3>
          <p className="text-sm text-mtu-gray-400">{stats.departmentName ?? 'Bölüm'}</p>
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis
              dataKey="name"
              tick={{ fill: '#9CA3AF', fontSize: 12 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            />
            <YAxis
              tick={{ fill: '#9CA3AF', fontSize: 12 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            />
            <Tooltip content={<DepartmentTooltip />} />
            <Bar dataKey="value" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
