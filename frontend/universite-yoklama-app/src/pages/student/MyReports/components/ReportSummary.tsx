'use client';

import { motion } from 'framer-motion';
import { BookOpen, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import { ChartStatCard } from '@/components/organisms/Charts';
import type { ReportSummary as ReportSummaryType } from '../types';

interface ReportSummaryProps {
  summary: ReportSummaryType;
  isLoading?: boolean;
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function ReportSummary({ summary, isLoading }: Readonly<ReportSummaryProps>) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="h-24 bg-white/10 rounded-2xl" />
          </div>
        ))}
      </div>
    );
  }

  const getAttendanceColor = (rate: number) => {
    if (rate >= 80) return 'success';
    if (rate >= 60) return 'warning';
    return 'error';
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <motion.div variants={itemVariants}>
        <ChartStatCard
          title="Toplam Ders"
          value={summary.totalCourses ?? 0}
          icon={BookOpen}
          variant="primary"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <ChartStatCard
          title="Genel Devam"
          value={`%${(summary.overallAttendanceRate ?? 0).toFixed(1)}`}
          icon={TrendingUp}
          variant={getAttendanceColor(summary.overallAttendanceRate ?? 0)}
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <ChartStatCard
          title="Sağlıklı Ders"
          value={summary.healthyCourses ?? 0}
          icon={CheckCircle}
          variant="success"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <ChartStatCard
          title="Riskli Ders"
          value={summary.riskCourses ?? 0}
          icon={AlertTriangle}
          variant={(summary.riskCourses ?? 0) > 0 ? 'error' : 'success'}
        />
      </motion.div>
    </div>
  );
}
