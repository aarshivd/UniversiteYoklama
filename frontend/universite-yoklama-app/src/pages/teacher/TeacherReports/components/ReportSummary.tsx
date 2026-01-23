'use client';

import { motion } from 'framer-motion';
import { BookOpen, Users, Calendar, TrendingUp, AlertTriangle, UserX } from 'lucide-react';
import { Skeleton } from '@/components/atoms/Skeleton';
import { cn } from '@/utils/cn';
import type { ReportSummary as ReportSummaryType } from '../types';

interface ReportSummaryProps {
  readonly summary: ReportSummaryType;
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function ReportSummary({
  summary,
  isLoading = false,
  reducedMotion = false,
}: Readonly<ReportSummaryProps>) {
  // Loading state
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3" aria-busy="true">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={`skeleton-${i}`} variant="card" height="96px" className="rounded-xl" />
        ))}
      </div>
    );
  }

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
    <motion.div
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3"
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: reducedMotion ? { duration: 0 } : { staggerChildren: 0.08 },
        },
      }}
    >
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <motion.div
            key={stat.label}
            variants={{
              hidden: reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 },
              visible: {
                opacity: 1,
                y: 0,
                transition: reducedMotion ? { duration: 0 } : { duration: 0.3 },
              },
            }}
            className={cn('p-4 rounded-xl border border-white/10', stat.bgColor)}
          >
            <div className="flex items-center gap-2 mb-2">
              <Icon className={cn('w-4 h-4', stat.color)} aria-hidden="true" />
              <span className="text-xs text-mtu-gray-400">{stat.label}</span>
            </div>
            <p className={cn('text-2xl font-bold', stat.color)}>{stat.value}</p>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
