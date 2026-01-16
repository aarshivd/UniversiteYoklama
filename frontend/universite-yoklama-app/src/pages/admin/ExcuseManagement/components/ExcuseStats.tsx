'use client';

import { motion } from 'framer-motion';
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { ExcuseSummary } from '../types';

interface ExcuseStatsProps {
  summary: ExcuseSummary;
}

export default function ExcuseStats({ summary }: ExcuseStatsProps) {
  const statCards = [
    {
      label: 'Toplam Mazeret',
      value: summary.totalCount,
      icon: <FileText className="w-6 h-6" />,
      variant: 'turquoise' as const,
    },
    {
      label: 'Beklemede',
      value: summary.pendingCount,
      icon: <Clock className="w-6 h-6" />,
      variant: 'gold' as const,
    },
    {
      label: 'Onaylanan',
      value: summary.approvedCount,
      icon: <CheckCircle className="w-6 h-6" />,
      variant: 'default' as const,
    },
    {
      label: 'Reddedilen',
      value: summary.rejectedCount,
      icon: <XCircle className="w-6 h-6" />,
      variant: 'orange' as const,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <StatCard
            title={stat.label}
            value={stat.value}
            icon={stat.icon}
            variant={stat.variant}
          />
        </motion.div>
      ))}
    </div>
  );
}
