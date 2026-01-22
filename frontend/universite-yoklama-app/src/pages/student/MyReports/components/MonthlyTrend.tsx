'use client';

import { useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from 'recharts';
import type { PieLabelRenderProps } from 'recharts';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { ChartTooltipProps } from '@/components/organisms/Charts';
import type { StudentCourseReport } from '../types';

interface MonthlyTrendProps {
  courseReports: StudentCourseReport[];
  overallRate: number;
  isLoading?: boolean;
}

const COLORS = {
  present: '#10b981',  // emerald-500
  absent: '#ef4444',   // red-500
  excused: '#f59e0b',  // amber-500
};

const CustomTooltip = ({ active, payload }: Readonly<ChartTooltipProps>) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    if (!data) return null;

    return (
      <div className="bg-mtu-navy-900/95 border border-white/10 rounded-lg p-3 shadow-xl">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: data.color }}
          />
          <span className="text-sm text-white">{data.name}</span>
        </div>
        <p className="text-lg font-bold text-white mt-1">
          {data.value} oturum
        </p>
      </div>
    );
  }
  return null;
};

const renderCustomizedLabel = (props: PieLabelRenderProps) => {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props;

  // Guard against undefined values
  if (midAngle === undefined || percent === undefined) return null;
  if (percent < 0.05) return null;

  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={12}
      fontWeight="bold"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

export default function MonthlyTrend({ courseReports, overallRate, isLoading }: Readonly<MonthlyTrendProps>) {
  // Calculate overall statistics from course reports
  const pieData = useMemo(() => {
    let totalSessions = 0;
    let attendedSessions = 0;

    courseReports.forEach(course => {
      totalSessions += course.totalTheoreticalSessions + course.totalPracticalSessions;
      attendedSessions += course.attendedTheoreticalSessions + course.attendedPracticalSessions;
    });

    const absentSessions = totalSessions - attendedSessions;

    return [
      { name: 'Katılınan', value: attendedSessions, color: COLORS.present },
      { name: 'Katılınmayan', value: absentSessions, color: COLORS.absent },
    ].filter(item => item.value > 0);
  }, [courseReports]);

  // Calculate risk distribution
  const riskDistribution = useMemo(() => {
    const distribution = {
      Low: 0,
      Medium: 0,
      High: 0,
      Critical: 0,
    };

    courseReports.forEach(course => {
      distribution[course.riskLevel]++;
    });

    return [
      { name: 'Düşük Risk', value: distribution.Low, color: '#10b981' },
      { name: 'Orta Risk', value: distribution.Medium, color: '#f59e0b' },
      { name: 'Yüksek Risk', value: distribution.High, color: '#f97316' },
      { name: 'Kritik Risk', value: distribution.Critical, color: '#ef4444' },
    ].filter(item => item.value > 0);
  }, [courseReports]);

  if (isLoading) {
    return (
      <GlassCard variant="light" padding="md">
        <div className="animate-pulse">
          <div className="h-6 w-48 bg-white/10 rounded mb-4" />
          <div className="h-64 bg-white/10 rounded" />
        </div>
      </GlassCard>
    );
  }

  if (courseReports.length === 0) {
    return (
      <GlassCard variant="light" padding="md">
        <h3 className="text-lg font-semibold text-white mb-4">
          Devam Dağılımı
        </h3>
        <div className="h-64 flex items-center justify-center text-mtu-gray-400">
          Gösterilecek veri yok
        </div>
      </GlassCard>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Attendance Distribution */}
      <GlassCard variant="light" padding="md">
        <h3 className="text-lg font-semibold text-white mb-2">
          Genel Devam Dağılımı
        </h3>
        <p className="text-sm text-mtu-gray-400 mb-4">
          Tüm derslerdeki toplam oturum katılımı
        </p>

        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
                labelLine={false}
                label={renderCustomizedLabel}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                formatter={(value) => <span className="text-xs text-mtu-gray-300">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Overall Rate Display */}
        <div className="mt-4 pt-4 border-t border-white/10 text-center">
          <div className="text-3xl font-bold text-mtu-turquoise-400">
            %{overallRate.toFixed(1)}
          </div>
          <div className="text-xs text-mtu-gray-400">Genel Devam Oranı</div>
        </div>
      </GlassCard>

      {/* Risk Distribution */}
      <GlassCard variant="light" padding="md">
        <h3 className="text-lg font-semibold text-white mb-2">
          Risk Dağılımı
        </h3>
        <p className="text-sm text-mtu-gray-400 mb-4">
          Derslerin risk seviyelerine göre dağılımı
        </p>

        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={riskDistribution}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
                labelLine={false}
                label={renderCustomizedLabel}
              >
                {riskDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                formatter={(value) => <span className="text-xs text-mtu-gray-300">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Risk Summary */}
        <div className="mt-4 pt-4 border-t border-white/10">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div>
              <div className="text-2xl font-bold text-emerald-400">
                {riskDistribution.find(r => r.name === 'Düşük Risk')?.value || 0}
              </div>
              <div className="text-xs text-mtu-gray-400">Sağlıklı</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-red-400">
                {(riskDistribution.find(r => r.name === 'Yüksek Risk')?.value || 0) +
                 (riskDistribution.find(r => r.name === 'Kritik Risk')?.value || 0)}
              </div>
              <div className="text-xs text-mtu-gray-400">Riskli</div>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
