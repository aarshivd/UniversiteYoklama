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
import { useTranslation } from '@/hooks/useTranslation';
import type { StudentCourseReport } from '../types';

interface MonthlyTrendProps {
  courseReports: StudentCourseReport[];
  overallRate: number;
  isLoading?: boolean;
}

const COLORS = {
  present: '#12A7CD',
  absent: '#EF7F1A',
};

const STATUS_COLORS: Record<string, string> = {
  'Güvenli': '#12A7CD',
  'Risk': '#B99C71',
  'Devamsız': '#EF7F1A',
};

const CustomTooltipInner = ({ active, payload, sessionUnit }: Readonly<ChartTooltipProps & { sessionUnit: string }>) => {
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
          {data.value} {sessionUnit}
        </p>
      </div>
    );
  }
  return null;
};

const renderCustomizedLabel = (props: PieLabelRenderProps) => {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props;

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
  const { t } = useTranslation();

  const pieData = useMemo(() => {
    let totalSessions = 0;
    let attendedSessions = 0;

    courseReports.forEach(course => {
      totalSessions += course.totalTheoreticalSessions + course.totalPracticalSessions;
      attendedSessions += course.attendedTheoreticalSessions + course.attendedPracticalSessions;
    });

    const absentSessions = totalSessions - attendedSessions;

    return [
      { name: t('attendance.attended'), value: attendedSessions, color: COLORS.present },
      { name: t('attendance.notAttended'), value: absentSessions, color: COLORS.absent },
    ].filter(item => item.value > 0);
  }, [courseReports, t]);

  const statusDistribution = useMemo(() => {
    const distribution: Record<string, number> = {};

    courseReports.forEach(course => {
      const status = course.status || 'Güvenli';
      distribution[status] = (distribution[status] || 0) + 1;
    });

    const statusLabel: Record<string, string> = {
      'Güvenli': t('attendance.safe'),
      'Risk': t('report.critical'),
      'Devamsız': t('report.absentStatus'),
    };

    return Object.entries(distribution).map(([name, value]) => ({
      name: statusLabel[name] || name,
      rawName: name,
      value,
      color: STATUS_COLORS[name] || '#9ca3af',
    })).filter(item => item.value > 0);
  }, [courseReports, t]);

  const CustomTooltip = (props: ChartTooltipProps) => (
    <CustomTooltipInner {...props} sessionUnit={t('report.sessionUnit')} />
  );

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="md">
        <div className="animate-pulse">
          <div className="h-6 w-48 bg-white/10 rounded mb-4" />
          <div className="h-64 bg-white/10 rounded" />
        </div>
      </GlassCard>
    );
  }

  if (courseReports.length === 0) {
    return (
      <GlassCard variant="default" padding="md">
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-4">
          {t('report.attendanceDistribution')}
        </h3>
        <div className="h-64 flex items-center justify-center text-mtu-gray-400">
          {t('report.noData')}
        </div>
      </GlassCard>
    );
  }

  const healthyCount = statusDistribution.find(r => r.rawName === 'Güvenli')?.value || 0;
  const riskCount = statusDistribution.find(r => r.rawName === 'Risk')?.value || 0;
  const failedCount = statusDistribution.find(r => r.rawName === 'Devamsız')?.value || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {}
      <GlassCard variant="colored" padding="md">
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
          {t('report.attendanceDistribution')}
        </h3>
        <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">
          {t('report.totalSessionAttendance')}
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
                formatter={(value) => <span className="text-xs text-mtu-navy-600 dark:text-mtu-gray-300">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {}
        <div className="mt-4 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10 text-center">
          <div className="inline-flex flex-col items-center px-5 py-3 rounded-xl bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/40 dark:border-mtu-turquoise-500/20">
            <div className="text-3xl font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
              %{overallRate.toFixed(1)}
            </div>
            <div className="text-xs text-mtu-turquoise-700/70 dark:text-mtu-turquoise-400/70 mt-0.5">{t('report.overallAttendanceRate')}</div>
          </div>
        </div>
      </GlassCard>

      {}
      <GlassCard variant="default" padding="md" className="border-l-4 border-l-mtu-gold-400">
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
          {t('report.statusDistribution')}
        </h3>
        <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">
          {t('report.statusByLevel')}
        </p>

        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusDistribution}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
                labelLine={false}
                label={renderCustomizedLabel}
              >
                {statusDistribution.map((entry, index) => (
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

        {}
        <div className="mt-4 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="px-3 py-2 rounded-xl bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/40 dark:border-mtu-turquoise-500/20">
              <div className="text-2xl font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                {healthyCount}
              </div>
              <div className="text-xs text-mtu-turquoise-700/70 dark:text-mtu-turquoise-400/70">{t('report.successful')}</div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/40 dark:border-mtu-gold-500/20">
              <div className="text-2xl font-bold text-mtu-gold-600 dark:text-mtu-gold-400">
                {riskCount}
              </div>
              <div className="text-xs text-mtu-gold-700/70 dark:text-mtu-gold-400/70">{t('report.riskyCourses')}</div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/40 dark:border-mtu-orange-500/20">
              <div className="text-2xl font-bold text-mtu-orange-600 dark:text-mtu-orange-400">
                {failedCount}
              </div>
              <div className="text-xs text-mtu-orange-700/70 dark:text-mtu-orange-400/70">{t('report.remained')}</div>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

