'use client';

import { motion } from 'framer-motion';
import { CheckCircle, XCircle, FileText } from 'lucide-react';
import { StatCard, type StatCardProps } from '@/components/molecules/StatCard';
import { getAttendanceColorKey } from '@/utils/chartHelpers';
import { useTranslation } from '@/hooks/useTranslation';
import type { AttendanceStatsSummary } from '../types';

interface AttendanceStatsProps {
  stats: AttendanceStatsSummary;
  isLoading?: boolean;
}

export default function AttendanceStats({ stats }: Readonly<AttendanceStatsProps>) {
  const { t } = useTranslation();
  const attendanceVariant: 'turquoise' | 'orange' =
    getAttendanceColorKey(stats.attendanceRate) === 'success' ? 'turquoise' : 'orange';

  const items: StatCardProps[] = [
    {
      title: t('dashboard.attendanceRateTitle'),
      value: `%${stats.attendanceRate.toFixed(1)}`,
      subtitle: t('attendance.totalSessions', { count: stats.totalSessions }),
      icon: CheckCircle,
      variant: attendanceVariant,
    },
    {
      title: t('attendance.attended'),
      value: stats.presentCount.toString(),
      subtitle: t('attendance.sessionsLabel'),
      icon: CheckCircle,
      variant: 'turquoise',
    },
    {
      title: t('attendance.notAttended'),
      value: stats.absentCount.toString(),
      subtitle: t('attendance.sessionsLabel'),
      icon: XCircle,
      variant: 'orange',
    },
    {
      title: t('attendance.excused'),
      value: stats.excusedCount.toString(),
      subtitle: t('attendance.sessionsLabel'),
      icon: FileText,
      variant: 'gold',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item, index) => (
        <motion.div
          key={item.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <StatCard {...item} />
        </motion.div>
      ))}
    </div>
  );
}

