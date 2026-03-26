'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { motion } from 'framer-motion';
import {
  FileText,
  Smartphone,
  AlertTriangle,
  ChevronRight,
  CheckCircle,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { PendingItemsData } from '../types';

interface PendingItemsProps {
  items: PendingItemsData;
  onNavigate: (path: string) => void;
}

export default function PendingItems({ items, onNavigate }: PendingItemsProps) {
  const { t } = useTranslation();
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const pendingItems = [
    {
      title: t('admin.pendingExcuses'),
      count: items.pendingExcuses,
      icon: FileText,
      bgColor: 'bg-mtu-orange-100/80 dark:bg-mtu-orange-500/20',
      textColor: 'text-mtu-orange-600 dark:text-mtu-orange-400',
      borderLeft: 'border-l-mtu-orange-500!',
      activeBg: 'bg-mtu-orange-50/30 dark:bg-mtu-orange-500/5',
      badgeVariant: 'warning' as const,
      path: '/admin/excuses?status=Pending',
    },
    {
      title: t('admin.deviceRequests'),
      count: items.pendingDeviceRequests,
      icon: Smartphone,
      bgColor: 'bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/20',
      textColor: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
      borderLeft: 'border-l-mtu-turquoise-500!',
      activeBg: 'bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-500/5',
      badgeVariant: 'primary' as const,
      path: '/admin/device-requests?status=Pending',
    },
    {
      title: t('admin.scheduleConflicts'),
      count: items.scheduleConflicts,
      icon: AlertTriangle,
      bgColor: 'bg-mtu-gold-100/80 dark:bg-mtu-gold-500/20',
      textColor: 'text-mtu-gold-600 dark:text-mtu-gold-400',
      borderLeft: 'border-l-mtu-gold-500!',
      activeBg: 'bg-mtu-gold-50/30 dark:bg-mtu-gold-500/5',
      badgeVariant: 'warning' as const,
      path: '/admin/schedule?showConflicts=true',
    },
  ];

  const totalPending = pendingItems.reduce((sum, item) => sum + item.count, 0);

  return (
    <GlassCard variant="default" padding="lg" shadow="lg" className="h-full">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10">
            <AlertTriangle className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">{t('dashboard.pendingTasks')}</h3>
        </div>
        {totalPending > 0 ? (
          <Badge variant="warning" size="sm" className="animate-pulse">
            {totalPending} {t('admin.waiting')}
          </Badge>
        ) : (
          <Badge variant="success" size="sm">
            <CheckCircle className="w-3 h-3 mr-1" />
            {t('admin.allHandled')}
          </Badge>
        )}
      </div>

      <div className="space-y-3">
        {pendingItems.map((item, index) => (
          <motion.div
            key={item.title}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={reducedMotion ? { duration: 0 } : { delay: index * 0.1 }}
            onClick={() => item.count > 0 && onNavigate(item.path)}
            className={`
              p-4 rounded-xl transition-all duration-300
              ${
                item.count > 0
                  ? `glass-inner border-l-3 ${item.borderLeft} ${item.activeBg} hover:shadow-[0_4px_20px_rgba(38,47,89,0.08)] hover:-translate-y-0.5 dark:hover:border-mtu-turquoise-500/15 cursor-pointer`
                  : 'glass-inner border border-mtu-gray-200/20 dark:border-white/5 opacity-50'
              }
            `}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center backdrop-blur-sm ${
                    item.count > 0 ? item.bgColor : 'bg-mtu-gray-500/20'
                  }`}
                >
                  <item.icon
                    className={`w-5 h-5 ${
                      item.count > 0 ? item.textColor : 'text-mtu-gray-500'
                    }`}
                  />
                </div>
                <div>
                  <p className="font-medium text-mtu-navy-900 dark:text-white">{item.title}</p>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                    {item.count > 0
                      ? t('admin.waitingCount', { count: item.count.toString() })
                      : t('admin.allHandled')}
                  </p>
                </div>
              </div>

              {item.count > 0 && (
                <div className="flex items-center gap-2">
                  <Badge variant={item.badgeVariant} size="xs">
                    {item.count}
                  </Badge>
                  <ChevronRight className="w-5 h-5 text-mtu-gray-400 dark:text-mtu-gray-400" />
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}
