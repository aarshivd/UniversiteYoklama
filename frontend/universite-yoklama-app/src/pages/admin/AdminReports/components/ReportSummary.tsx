'use client';

import { motion } from 'framer-motion';
import {
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  TrendingUp,
  AlertTriangle,
  FileText,
  Building2,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';

interface ReportSummaryProps {
  summary: {
    totalCourses: number;
    totalStudents: number;
    totalTeachers: number;
    totalSessions: number;
    attendanceRate: number;
    studentsAtRisk: number;
    pendingExcuses: number;
    departmentName: string;
    facultyName: string;
  };
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// Helper functions for variant selection
const getAttendanceVariant = (rate: number) => {
  if (rate >= 80) return 'turquoise';
  if (rate >= 60) return 'gold';
  return 'orange';
};

const getRiskVariant = (count: number) => {
  if (count > 10) return 'orange';
  if (count > 5) return 'gold';
  return 'turquoise';
};

const getExcuseVariant = (count: number) => {
  return count > 10 ? 'orange' : 'navy';
};

const getAttendanceLabel = (rate: number) => {
  if (rate >= 80) return 'İyi seviye';
  if (rate >= 60) return 'Orta seviye';
  return 'Düşük seviye';
};

export default function ReportSummary({ summary }: ReportSummaryProps) {

  return (
    <div className="space-y-6">
      {/* Department Info */}
      <motion.div variants={itemVariants} className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
          <Building2 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <div>
          <h2 className="text-mtu-navy-900 dark:text-white font-semibold">{summary.departmentName}</h2>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{summary.facultyName}</p>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <motion.div variants={itemVariants}>
          <StatCard
            title="Toplam Öğrenci"
            value={summary.totalStudents}
            icon={GraduationCap}
            variant="turquoise"
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title="Toplam Öğretmen"
            value={summary.totalTeachers}
            icon={Users}
            variant="navy"
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title="Toplam Ders"
            value={summary.totalCourses}
            icon={BookOpen}
            variant="gold"
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title="Toplam Oturum"
            value={summary.totalSessions}
            icon={Calendar}
            variant="orange"
          />
        </motion.div>
      </div>

      {/* Attendance & Risk Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div variants={itemVariants}>
          <StatCard
            title="Genel Katılım Oranı"
            value={`%${summary.attendanceRate.toFixed(1)}`}
            icon={TrendingUp}
            variant={summary.attendanceRate >= 80 ? 'gradient' : getAttendanceVariant(summary.attendanceRate)}
            subtitle={getAttendanceLabel(summary.attendanceRate)}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title="Riskli Öğrenci"
            value={summary.studentsAtRisk}
            icon={AlertTriangle}
            variant={getRiskVariant(summary.studentsAtRisk)}
            subtitle={summary.totalStudents > 0 ? `Toplam öğrencinin %${((summary.studentsAtRisk / summary.totalStudents) * 100).toFixed(1)}'i` : undefined}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title="Bekleyen Mazeret"
            value={summary.pendingExcuses}
            icon={FileText}
            variant={getExcuseVariant(summary.pendingExcuses)}
          />
        </motion.div>
      </div>
    </div>
  );
}
