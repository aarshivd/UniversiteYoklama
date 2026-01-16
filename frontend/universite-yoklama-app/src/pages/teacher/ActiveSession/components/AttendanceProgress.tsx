'use client';

import { Users, UserCheck, UserX, TrendingUp } from 'lucide-react';
import type { SessionStats } from '../types';

interface AttendanceProgressProps {
  stats: SessionStats;
}

export default function AttendanceProgress({ stats }: AttendanceProgressProps) {
  const { totalStudents, presentCount, absentCount, attendanceRate } = stats;

  // Determine progress color based on rate
  const getProgressColor = () => {
    if (attendanceRate >= 80) return 'bg-emerald-500';
    if (attendanceRate >= 60) return 'bg-mtu-turquoise-500';
    if (attendanceRate >= 40) return 'bg-amber-500';
    return 'bg-red-500';
  };

  const getTextColor = () => {
    if (attendanceRate >= 80) return 'text-emerald-400';
    if (attendanceRate >= 60) return 'text-mtu-turquoise-400';
    if (attendanceRate >= 40) return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <div className="space-y-4">
      {/* Main progress */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <TrendingUp className={`w-5 h-5 ${getTextColor()}`} />
            <span className="font-medium text-white">Katılım Oranı</span>
          </div>
          <span className={`text-2xl font-bold ${getTextColor()}`}>
            %{attendanceRate.toFixed(0)}
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-3 bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full ${getProgressColor()} rounded-full transition-all duration-500 ease-out`}
            style={{ width: `${Math.min(attendanceRate, 100)}%` }}
          />
        </div>

        <div className="flex justify-between mt-1 text-xs text-mtu-gray-500">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-3">
        {/* Total */}
        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center">
          <div className="flex items-center justify-center mb-1">
            <Users className="w-4 h-4 text-mtu-gray-400" />
          </div>
          <p className="text-xl font-bold text-white">{totalStudents}</p>
          <p className="text-xs text-mtu-gray-500">Toplam</p>
        </div>

        {/* Present */}
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
          <div className="flex items-center justify-center mb-1">
            <UserCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl font-bold text-emerald-400">{presentCount}</p>
          <p className="text-xs text-emerald-400/70">Katıldı</p>
        </div>

        {/* Absent */}
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-center">
          <div className="flex items-center justify-center mb-1">
            <UserX className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-xl font-bold text-red-400">{absentCount}</p>
          <p className="text-xs text-red-400/70">Bekleniyor</p>
        </div>
      </div>

      {/* Live indicator */}
      <div className="flex items-center justify-center gap-2 py-2">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
        </span>
        <span className="text-sm text-emerald-400">Canlı güncelleniyor</span>
      </div>
    </div>
  );
}
