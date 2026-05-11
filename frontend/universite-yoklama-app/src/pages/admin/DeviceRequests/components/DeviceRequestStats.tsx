'use client';

import { motion } from 'framer-motion';
import { Smartphone, Clock, CheckCircle, XCircle } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useTranslation } from '@/hooks/useTranslation';
import type { DeviceStats } from '../types';

interface DeviceRequestStatsProps {
  stats?: DeviceStats;
}

export default function DeviceRequestStats({ stats }: Readonly<DeviceRequestStatsProps>) {
  const reducedMotion = usePrefersReducedMotion();

  const { t } = useTranslation();

  const statCards = [
    {
      label: t('admin.pendingRequestsTitle'),
      value: stats?.pendingRequests || 0,
      icon: Clock,
      variant: 'gold' as const,
    },
    {
      label: t('admin.last24Hours'),
      value: stats?.requestsLast24Hours || 0,
      icon: Smartphone,
      variant: 'turquoise' as const,
    },
    {
      label: t('admin.approved7Days'),
      value: stats?.approvedLast7Days || 0,
      icon: CheckCircle,
      variant: 'success' as const,
    },
    {
      label: t('admin.rejected7Days'),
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

