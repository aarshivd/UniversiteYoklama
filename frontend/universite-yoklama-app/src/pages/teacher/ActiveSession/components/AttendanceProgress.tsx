'use client';

import { useReducedMotion } from 'framer-motion';
import { Users, UserCheck, UserX, TrendingUp } from 'lucide-react';
import type { AttendanceProgressProps } from '../types';

export default function AttendanceProgress({ stats }: AttendanceProgressProps) {
  const { totalStudents, presentCount, absentCount, attendanceRate } = stats;
  const prefersReducedMotion = useReducedMotion();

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
    <section className="space-y-4" aria-label="Katılım istatistikleri">
      {/* Main progress */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <TrendingUp className={`w-5 h-5 ${getTextColor()}`} aria-hidden="true" />
            <span className="font-medium text-mtu-navy-900 dark:text-white">Katılım Oranı</span>
          </div>
          <span
            className={`text-2xl font-bold ${getTextColor()}`}
            aria-label={`Yüzde ${attendanceRate.toFixed(0)} katılım oranı`}
          >
            %{attendanceRate.toFixed(0)}
          </span>
        </div>

        {/* Progress bar */}
        <div
          className="h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded-full overflow-hidden"
          role="progressbar"
          aria-label={`Katılım oranı: Yüzde ${attendanceRate.toFixed(0)}`}
          {...{
            'aria-valuenow': Math.round(attendanceRate),
            'aria-valuemin': 0,
            'aria-valuemax': 100,
          }}
        >
          <div
            className={`h-full ${getProgressColor()} rounded-full ${prefersReducedMotion ? '' : 'transition-all duration-500 ease-out'}`}
            style={{ width: `${Math.min(attendanceRate, 100)}%` }}
            aria-hidden="true"
          />
        </div>

        <div className="flex justify-between mt-1 text-xs text-mtu-gray-500" aria-hidden="true">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="Öğrenci sayıları">
        {/* Total */}
        <div className="p-2 sm:p-3 rounded-xl bg-mtu-navy-50/40 dark:bg-white/5 border border-mtu-navy-200/20 dark:border-white/10 text-center">
          <div className="flex items-center justify-center mb-1">
            <Users className="w-4 h-4 text-mtu-gray-500 dark:text-mtu-gray-400" aria-hidden="true" />
          </div>
          <p className="text-lg sm:text-xl font-bold text-mtu-navy-900 dark:text-white">{totalStudents}</p>
          <p className="text-xs text-mtu-gray-500">Toplam</p>
        </div>

        {/* Present */}
        <div
          className="p-2 sm:p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center"
          aria-label={`${presentCount} öğrenci katıldı`}
        >
          <div className="flex items-center justify-center mb-1">
            <UserCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="text-lg sm:text-xl font-bold text-emerald-400">{presentCount}</p>
          <p className="text-xs text-emerald-400/70">Katıldı</p>
        </div>

        {/* Absent */}
        <div
          className="p-2 sm:p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-center"
          aria-label={`${absentCount} öğrenci bekleniyor`}
        >
          <div className="flex items-center justify-center mb-1">
            <UserX className="w-4 h-4 text-red-400" aria-hidden="true" />
          </div>
          <p className="text-lg sm:text-xl font-bold text-red-400">{absentCount}</p>
          <p className="text-xs text-red-400/70">Bekleniyor</p>
        </div>
      </div>

      {/* Live indicator */}
      <output className="flex items-center justify-center gap-2 py-2" aria-live="polite">
        <span className="relative flex h-3 w-3" aria-hidden="true">
          <span className={`${prefersReducedMotion ? '' : 'animate-ping'} absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75`}></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
        </span>
        <span className="text-sm text-emerald-400">Canlı güncelleniyor</span>
      </output>
    </section>
  );
}
