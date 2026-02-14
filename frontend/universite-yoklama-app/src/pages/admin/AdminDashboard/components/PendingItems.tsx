'use client';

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
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const pendingItems = [
    {
      title: 'Bekleyen Mazeretler',
      count: items.pendingExcuses,
      icon: FileText,
      color: 'amber',
      bgColor: 'bg-amber-100 dark:bg-amber-500/20',
      textColor: 'text-amber-600 dark:text-amber-400',
      path: '/admin/excuses?status=Pending',
    },
    {
      title: 'Cihaz Talepleri',
      count: items.pendingDeviceRequests,
      icon: Smartphone,
      color: 'blue',
      bgColor: 'bg-blue-100 dark:bg-blue-500/20',
      textColor: 'text-blue-600 dark:text-blue-400',
      path: '/admin/device-requests?status=Pending',
    },
    {
      title: 'Program Çakışmaları',
      count: items.scheduleConflicts,
      icon: AlertTriangle,
      color: 'red',
      bgColor: 'bg-red-100 dark:bg-red-500/20',
      textColor: 'text-red-600 dark:text-red-400',
      path: '/admin/schedule?showConflicts=true',
    },
  ];

  const totalPending = pendingItems.reduce((sum, item) => sum + item.count, 0);

  return (
    <GlassCard variant="default" padding="lg" shadow="lg" className="h-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">Bekleyen İşlemler</h3>
        {totalPending > 0 ? (
          <Badge variant="warning" size="sm" className="animate-pulse">
            {totalPending} bekliyor
          </Badge>
        ) : (
          <Badge variant="success" size="sm">
            <CheckCircle className="w-3 h-3 mr-1" />
            Tümü işlendi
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
              p-4 rounded-xl border transition-all duration-300
              ${
                item.count > 0
                  ? 'bg-mtu-gray-50 dark:bg-white/5 border-mtu-gray-200 dark:border-white/10 hover:border-mtu-turquoise-500/30 cursor-pointer hover:bg-mtu-gray-100 dark:hover:bg-white/10'
                  : 'bg-mtu-gray-50 dark:bg-white/2 border-mtu-gray-100 dark:border-white/5 opacity-50'
              }
            `}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center ${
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
                      ? `${item.count} adet bekliyor`
                      : 'Tümü işlendi'}
                  </p>
                </div>
              </div>

              {item.count > 0 && (
                <div className="flex items-center gap-2">
                  <Badge variant="error" size="xs">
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
