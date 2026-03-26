'use client';

import { useTranslation } from '@/hooks/useTranslation';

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

const getAttendanceLabel = (t: (key: string) => string, rate: number) => {

  if (rate >= 80) return t('admin.attendanceLevelGood');
  if (rate >= 60) return t('admin.attendanceLevelMedium');
  return t('admin.attendanceLevelLow');
};

export default function ReportSummary({ summary }: ReportSummaryProps) {
  const { t } = useTranslation();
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
            title={t('admin.totalStudents')}
            value={summary.totalStudents}
            icon={GraduationCap}
            variant="turquoise"
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title={t('admin.totalTeachers')}
            value={summary.totalTeachers}
            icon={Users}
            variant="navy"
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title={t('admin.totalCourses')}
            value={summary.totalCourses}
            icon={BookOpen}
            variant="gold"
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title={t('common.totalSessions')}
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
            title={t('admin.overallAttendanceRate')}
            value={`%${summary.attendanceRate.toFixed(1)}`}
            icon={TrendingUp}
            variant={summary.attendanceRate >= 80 ? 'gradient' : getAttendanceVariant(summary.attendanceRate)}
            subtitle={getAttendanceLabel(t, summary.attendanceRate)}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title={t('admin.studentsAtRisk')}
            value={summary.studentsAtRisk}
            icon={AlertTriangle}
            variant={getRiskVariant(summary.studentsAtRisk)}
            subtitle={summary.totalStudents > 0 ? t('admin.percentageOfTotal', { percentage: ((summary.studentsAtRisk / summary.totalStudents) * 100).toFixed(1) }) : undefined}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title={t('admin.pendingExcuses')}
            value={summary.pendingExcuses}
            icon={FileText}
            variant={getExcuseVariant(summary.pendingExcuses)}
          />
        </motion.div>
      </div>
    </div>
  );
}
