'use client';

import { motion } from 'framer-motion';
import {
  Smartphone,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { DeviceStats } from '../types';

interface DeviceRequestStatsProps {
  stats?: DeviceStats;
}

export default function DeviceRequestStats({ stats }: DeviceRequestStatsProps) {
  const statCards = [
    {
      label: 'Bekleyen Talepler',
      value: stats?.pendingRequests || 0,
      icon: <Clock className="w-6 h-6" />,
      variant: 'gold' as const,
    },
    {
      label: 'Son 24 Saat',
      value: stats?.requestsLast24Hours || 0,
      icon: <Smartphone className="w-6 h-6" />,
      variant: 'turquoise' as const,
    },
    {
      label: 'Onaylanan (7 Gün)',
      value: stats?.approvedLast7Days || 0,
      icon: <CheckCircle className="w-6 h-6" />,
      variant: 'default' as const,
    },
    {
      label: 'Reddedilen (7 Gün)',
      value: stats?.rejectedLast7Days || 0,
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
