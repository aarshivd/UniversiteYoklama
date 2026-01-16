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

export default function ReportSummary({ summary }: ReportSummaryProps) {
  const getAttendanceVariant = (rate: number) => {
    if (rate >= 80) return 'turquoise';
    if (rate >= 60) return 'gold';
    return 'orange';
  };

  return (
    <div className="space-y-6">
      {/* Department Info */}
      <motion.div variants={itemVariants} className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
          <Building2 className="w-5 h-5 text-mtu-turquoise-400" />
        </div>
        <div>
          <h2 className="text-white font-semibold">{summary.departmentName}</h2>
          <p className="text-sm text-mtu-gray-400">{summary.facultyName}</p>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <motion.div variants={itemVariants}>
          <StatCard
            title="Toplam Öğrenci"
            value={summary.totalStudents}
            icon={<GraduationCap className="w-5 h-5" />}
            variant="navy"
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title="Toplam Öğretmen"
            value={summary.totalTeachers}
            icon={<Users className="w-5 h-5" />}
            variant="navy"
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title="Toplam Ders"
            value={summary.totalCourses}
            icon={<BookOpen className="w-5 h-5" />}
            variant="navy"
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title="Toplam Oturum"
            value={summary.totalSessions}
            icon={<Calendar className="w-5 h-5" />}
            variant="navy"
          />
        </motion.div>
      </div>

      {/* Attendance & Risk Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div variants={itemVariants}>
          <StatCard
            title="Genel Katılım Oranı"
            value={`%${summary.attendanceRate.toFixed(1)}`}
            icon={<TrendingUp className="w-5 h-5" />}
            variant={getAttendanceVariant(summary.attendanceRate)}
            trend={
              summary.attendanceRate >= 80
                ? { value: 'İyi', direction: 'up' }
                : summary.attendanceRate >= 60
                ? { value: 'Orta', direction: 'neutral' }
                : { value: 'Düşük', direction: 'down' }
            }
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title="Riskli Öğrenci"
            value={summary.studentsAtRisk}
            icon={<AlertTriangle className="w-5 h-5" />}
            variant={summary.studentsAtRisk > 10 ? 'orange' : summary.studentsAtRisk > 5 ? 'gold' : 'turquoise'}
            subtitle={summary.totalStudents > 0 ? `Toplam öğrencinin %${((summary.studentsAtRisk / summary.totalStudents) * 100).toFixed(1)}'i` : undefined}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <StatCard
            title="Bekleyen Mazeret"
            value={summary.pendingExcuses}
            icon={<FileText className="w-5 h-5" />}
            variant={summary.pendingExcuses > 10 ? 'orange' : 'navy'}
          />
        </motion.div>
      </div>
    </div>
  );
}
