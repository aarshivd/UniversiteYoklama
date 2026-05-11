'use client';


import { motion } from 'framer-motion';
import { BookOpen, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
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
  const skeletonColors = [
    'bg-mtu-navy-50/40 dark:bg-mtu-navy-500/5 border border-mtu-navy-200/30',
    'bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/5 border border-mtu-turquoise-200/30',
    'bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-500/5 border border-mtu-turquoise-200/20',
    'bg-mtu-orange-50/40 dark:bg-mtu-orange-500/5 border border-mtu-orange-200/30',
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {skeletonColors.map((color, i) => (
          <div key={i} className="animate-pulse">
            <div className={`h-24 rounded-2xl backdrop-blur-sm ${color}`} />
          </div>
        ))}
      </div>
    );
  }

  const getAttendanceVariant = (rate: number): 'turquoise' | 'gold' | 'orange' => {
  
    if (rate >= 80) return 'turquoise';
    if (rate >= 60) return 'gold';
    return 'orange';
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <motion.div variants={itemVariants}>
        <StatCard
          title="Toplam Ders"
          value={summary.totalCourses ?? 0}
          subtitle="kayıtlı ders"
          icon={BookOpen}
          variant="navy"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Genel Devam"
          value={`%${(summary.overallAttendanceRate ?? 0).toFixed(1)}`}
          subtitle="ortalama oran"
          icon={TrendingUp}
          variant={getAttendanceVariant(summary.overallAttendanceRate ?? 0)}
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Sağlıklı Ders"
          value={summary.healthyCourses ?? 0}
          subtitle="güvenli durum"
          icon={CheckCircle}
          variant="turquoise"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Riskli Ders"
          value={summary.riskCourses ?? 0}
          subtitle="dikkat edilmeli"
          icon={AlertTriangle}
          variant={(summary.riskCourses ?? 0) > 0 ? 'orange' : 'turquoise'}
        />
      </motion.div>
    </div>
  );
}

