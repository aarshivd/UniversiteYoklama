'use client';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Skeleton } from '@/components/atoms/Skeleton';
import type { TrendData } from '../types';

interface AttendanceTrendChartProps {
  readonly data: readonly TrendData[];
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function AttendanceTrendChart({
  data,
  isLoading = false,
  reducedMotion = false,
}: Readonly<AttendanceTrendChartProps>) {
  // Loading state
  if (isLoading) {
    return (
      <div className="h-64" aria-busy="true">
        <Skeleton variant="glass" height="100%" className="rounded-lg" />
      </div>
    );
  }

  // Empty state
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-mtu-gray-500">
        <TrendingUp className="w-12 h-12 mb-4" aria-hidden="true" />
        <p>Trend verisi bulunamadı</p>
      </div>
    );
  }

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-mtu-navy-900 border border-white/10 rounded-lg p-3 shadow-lg">
          <p className="font-medium text-white mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={`tooltip-${entry.name}-${index}`} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.dataKey === 'attendanceRate' ? `%${entry.value.toFixed(1)}` : entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data as TrendData[]}
          margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
          <XAxis
            dataKey="month"
            tick={{ fill: '#9CA3AF', fontSize: 12 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
          />
          <YAxis
            tick={{ fill: '#9CA3AF', fontSize: 12 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            domain={[0, 100]}
            tickFormatter={(value) => `${value}%`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: 10 }}
            formatter={(value) => (
              <span className="text-mtu-gray-300 text-sm">{value}</span>
            )}
          />
          <Line
            type="monotone"
            dataKey="attendanceRate"
            name="Katılım Oranı"
            stroke="#12A7CD"
            strokeWidth={2}
            dot={{ fill: '#12A7CD', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: '#12A7CD', strokeWidth: 2 }}
            isAnimationActive={!reducedMotion}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
