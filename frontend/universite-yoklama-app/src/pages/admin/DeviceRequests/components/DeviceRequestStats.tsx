'use client';

import { motion } from 'framer-motion';
import { Smartphone, Clock, CheckCircle, XCircle } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { DeviceStats } from '../types';

interface DeviceRequestStatsProps {
  stats?: DeviceStats;
}

export default function DeviceRequestStats({ stats }: Readonly<DeviceRequestStatsProps>) {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  const statCards = [
    {
      label: 'Bekleyen Talepler',
      value: stats?.pendingRequests || 0,
      icon: Clock,
      variant: 'gold' as const,
    },
    {
      label: 'Son 24 Saat',
      value: stats?.requestsLast24Hours || 0,
      icon: Smartphone,
      variant: 'turquoise' as const,
    },
    {
      label: 'Onaylanan (7 Gün)',
      value: stats?.approvedLast7Days || 0,
      icon: CheckCircle,
      variant: 'success' as const,
    },
    {
      label: 'Reddedilen (7 Gün)',
      value: stats?.rejectedLast7Days || 0,
      icon: XCircle,
      variant: 'orange' as const,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : { delay: index * 0.1 }}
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
