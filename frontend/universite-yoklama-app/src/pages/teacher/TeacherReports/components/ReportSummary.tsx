'use client';

import { BookOpen, Users, Calendar, TrendingUp, AlertTriangle, UserX } from 'lucide-react';
import type { ReportSummary as ReportSummaryType } from '../types';

interface ReportSummaryProps {
  summary: ReportSummaryType;
}

export default function ReportSummary({ summary }: ReportSummaryProps) {
  const stats = [
    {
      label: 'Toplam Ders',
      value: summary.totalCourses,
      icon: BookOpen,
      color: 'text-mtu-turquoise-400',
      bgColor: 'bg-mtu-turquoise-500/10',
    },
    {
      label: 'Toplam Öğrenci',
      value: summary.totalStudents,
      icon: Users,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'Toplam Oturum',
      value: summary.totalSessions,
      icon: Calendar,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
    },
    {
      label: 'Ort. Katılım',
      value: `%${summary.averageAttendanceRate.toFixed(0)}`,
      icon: TrendingUp,
      color: summary.averageAttendanceRate >= 70 ? 'text-emerald-400' : 'text-amber-400',
      bgColor: summary.averageAttendanceRate >= 70 ? 'bg-emerald-500/10' : 'bg-amber-500/10',
    },
    {
      label: 'Riskli Dersler',
      value: summary.coursesAtRisk,
      icon: AlertTriangle,
      color: summary.coursesAtRisk > 0 ? 'text-amber-400' : 'text-emerald-400',
      bgColor: summary.coursesAtRisk > 0 ? 'bg-amber-500/10' : 'bg-emerald-500/10',
    },
    {
      label: 'Riskli Öğrenci',
      value: summary.studentsAtRisk,
      icon: UserX,
      color: summary.studentsAtRisk > 0 ? 'text-red-400' : 'text-emerald-400',
      bgColor: summary.studentsAtRisk > 0 ? 'bg-red-500/10' : 'bg-emerald-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className={`p-4 rounded-xl ${stat.bgColor} border border-white/10`}
          >
            <div className="flex items-center gap-2 mb-2">
              <Icon className={`w-4 h-4 ${stat.color}`} />
              <span className="text-xs text-mtu-gray-400">{stat.label}</span>
            </div>
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        );
      })}
    </div>
  );
}
