'use client';

import { motion } from 'framer-motion';
import { CheckCircle, XCircle, FileText } from 'lucide-react';
import { StatCard, type StatCardProps } from '@/components/molecules/StatCard';
import { getAttendanceColorKey } from '@/utils/chartHelpers';
import type { AttendanceStatsSummary } from '../types';

interface AttendanceStatsProps {
  stats: AttendanceStatsSummary;
  isLoading?: boolean;
}

export default function AttendanceStats({ stats }: Readonly<AttendanceStatsProps>) {
  const attendanceVariant: 'turquoise' | 'orange' =
    getAttendanceColorKey(stats.attendanceRate) === 'success' ? 'turquoise' : 'orange';

  const absentVariant: 'orange' | 'default' =
    stats.absentCount > 0 ? 'orange' : 'default';

  const items: StatCardProps[] = [
    {
      title: 'Kat\u0131l\u0131m Oran\u0131',
      value: `%${stats.attendanceRate.toFixed(1)}`,
      subtitle: `${stats.totalSessions} toplam oturum`,
      icon: CheckCircle,
      variant: attendanceVariant,
    },
    {
      title: 'Kat\u0131l\u0131nan',
      value: stats.presentCount.toString(),
      subtitle: 'oturum',
      icon: CheckCircle,
      variant: 'default',
    },
    {
      title: 'Ka\u00e7\u0131r\u0131lan',
      value: stats.absentCount.toString(),
      subtitle: 'oturum',
      icon: XCircle,
      variant: absentVariant,
    },
    {
      title: 'Mazeretli',
      value: stats.excusedCount.toString(),
      subtitle: 'oturum',
      icon: FileText,
      variant: 'default',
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
