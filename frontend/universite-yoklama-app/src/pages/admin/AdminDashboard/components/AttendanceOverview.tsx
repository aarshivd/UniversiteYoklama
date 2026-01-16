'use client';

import { motion } from 'framer-motion';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { TrendingUp, Calendar } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import type { AdminDepartmentStatistics } from '../types';

interface AttendanceOverviewProps {
  statistics: AdminDepartmentStatistics | undefined;
}

export default function AttendanceOverview({
  statistics,
}: AttendanceOverviewProps) {
  if (!statistics) {
    return (
      <GlassCard variant="default" padding="lg">
        <div className="h-64 flex items-center justify-center">
          <div className="w-full h-full bg-white/5 animate-pulse rounded-xl" />
        </div>
      </GlassCard>
    );
  }

  // Create mock weekly data based on rates
  const weeklyData = [
    { day: 'Pzt', rate: statistics.weeklyAttendanceRate * 0.95 },
    { day: 'Sal', rate: statistics.weeklyAttendanceRate * 0.98 },
    { day: 'Çar', rate: statistics.weeklyAttendanceRate * 1.02 },
    { day: 'Per', rate: statistics.weeklyAttendanceRate },
    { day: 'Cum', rate: statistics.weeklyAttendanceRate * 0.97 },
  ].map((item) => ({
    ...item,
    rate: Math.min(100, Math.max(0, item.rate)),
  }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-mtu-navy-900 border border-white/10 rounded-lg p-3 shadow-lg">
          <p className="font-medium text-white mb-1">{label}</p>
          <p className="text-sm text-mtu-turquoise-400">
            Katılım: %{payload[0].value.toFixed(1)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <GlassCard variant="default" padding="lg">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <TrendingUp className="w-5 h-5 text-mtu-turquoise-400" />
          <h3 className="text-lg font-semibold text-white">
            Katılım Genel Bakış
          </h3>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-mtu-turquoise-500" />
            <span className="text-sm text-mtu-gray-400">
              Haftalık: %{statistics.weeklyAttendanceRate.toFixed(1)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-purple-500" />
            <span className="text-sm text-mtu-gray-400">
              Aylık: %{statistics.monthlyAttendanceRate.toFixed(1)}
            </span>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center">
          <p className="text-2xl font-bold text-mtu-turquoise-400">
            %{statistics.weeklyAttendanceRate.toFixed(0)}
          </p>
          <p className="text-xs text-mtu-gray-400 mt-1">Haftalık Ort.</p>
        </div>
        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center">
          <p className="text-2xl font-bold text-purple-400">
            %{statistics.monthlyAttendanceRate.toFixed(0)}
          </p>
          <p className="text-xs text-mtu-gray-400 mt-1">Aylık Ort.</p>
        </div>
        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center">
          <p className="text-2xl font-bold text-white">
            {statistics.todaySessions}
          </p>
          <p className="text-xs text-mtu-gray-400 mt-1">Bugünkü Oturum</p>
        </div>
        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center">
          <p className="text-2xl font-bold text-emerald-400">
            {statistics.activeSessions}
          </p>
          <p className="text-xs text-mtu-gray-400 mt-1">Aktif Oturum</p>
        </div>
      </div>

      {/* Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={weeklyData}
            margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis
              dataKey="day"
              tick={{ fill: '#9CA3AF', fontSize: 12 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: '#9CA3AF', fontSize: 12 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="rate"
              stroke="#12A7CD"
              strokeWidth={2}
              dot={{ fill: '#12A7CD', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: '#12A7CD', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
