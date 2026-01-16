'use client';

import { Users, TrendingUp, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import type { StudentStatsSummary } from '../types';
import { statusConfig } from '../types';

interface StudentStatsProps {
  stats: StudentStatsSummary;
}

export default function StudentStats({ stats }: StudentStatsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
      {/* Total */}
      <div className="p-3 rounded-xl bg-white/5 border border-white/10">
        <div className="flex items-center gap-2 mb-1">
          <Users className="w-4 h-4 text-mtu-turquoise-400" />
          <span className="text-xs text-mtu-gray-400">Toplam</span>
        </div>
        <p className="text-xl font-bold text-white">{stats.totalStudents}</p>
      </div>

      {/* Average */}
      <div className={`
        p-3 rounded-xl border
        ${stats.averageAttendanceRate >= 70
          ? 'bg-emerald-500/10 border-emerald-500/30'
          : 'bg-amber-500/10 border-amber-500/30'
        }
      `}>
        <div className="flex items-center gap-2 mb-1">
          <TrendingUp className={`w-4 h-4 ${stats.averageAttendanceRate >= 70 ? 'text-emerald-400' : 'text-amber-400'}`} />
          <span className="text-xs text-mtu-gray-400">Ort. Katılım</span>
        </div>
        <p className={`text-xl font-bold ${stats.averageAttendanceRate >= 70 ? 'text-emerald-400' : 'text-amber-400'}`}>
          %{stats.averageAttendanceRate.toFixed(0)}
        </p>
      </div>

      {/* Excellent */}
      <div className={`p-3 rounded-xl ${statusConfig.Excellent.bgColor} border ${statusConfig.Excellent.borderColor}`}>
        <div className="flex items-center gap-2 mb-1">
          <CheckCircle className={`w-4 h-4 ${statusConfig.Excellent.color}`} />
          <span className="text-xs text-mtu-gray-400">Mükemmel</span>
        </div>
        <p className={`text-xl font-bold ${statusConfig.Excellent.color}`}>{stats.excellent}</p>
      </div>

      {/* Good */}
      <div className={`p-3 rounded-xl ${statusConfig.Good.bgColor} border ${statusConfig.Good.borderColor}`}>
        <div className="flex items-center gap-2 mb-1">
          <CheckCircle className={`w-4 h-4 ${statusConfig.Good.color}`} />
          <span className="text-xs text-mtu-gray-400">İyi</span>
        </div>
        <p className={`text-xl font-bold ${statusConfig.Good.color}`}>{stats.good}</p>
      </div>

      {/* Warning */}
      <div className={`p-3 rounded-xl ${statusConfig.Warning.bgColor} border ${statusConfig.Warning.borderColor}`}>
        <div className="flex items-center gap-2 mb-1">
          <AlertTriangle className={`w-4 h-4 ${statusConfig.Warning.color}`} />
          <span className="text-xs text-mtu-gray-400">Uyarı</span>
        </div>
        <p className={`text-xl font-bold ${statusConfig.Warning.color}`}>{stats.warning}</p>
      </div>

      {/* Critical */}
      <div className={`p-3 rounded-xl ${statusConfig.Critical.bgColor} border ${statusConfig.Critical.borderColor}`}>
        <div className="flex items-center gap-2 mb-1">
          <XCircle className={`w-4 h-4 ${statusConfig.Critical.color}`} />
          <span className="text-xs text-mtu-gray-400">Kritik</span>
        </div>
        <p className={`text-xl font-bold ${statusConfig.Critical.color}`}>{stats.critical}</p>
      </div>
    </div>
  );
}
