'use client';

import { motion } from 'framer-motion';
import { CheckCircle, XCircle, Clock, FileCheck, History } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { tr } from 'date-fns/locale';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { RecentAttendanceItem } from '../types';

interface RecentActivityProps {
  activities: RecentAttendanceItem[];
  isLoading?: boolean;
}

const statusConfig = {
  Present: {
    icon: CheckCircle,
    label: 'Katıldı',
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/20',
    variant: 'success' as const,
  },
  Absent: {
    icon: XCircle,
    label: 'Katılmadı',
    color: 'text-red-500',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/20',
    variant: 'error' as const,
  },
  Late: {
    icon: Clock,
    label: 'Geç Kaldı',
    color: 'text-amber-500',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/20',
    variant: 'warning' as const,
  },
  Excused: {
    icon: FileCheck,
    label: 'Mazeretli',
    color: 'text-blue-500',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/20',
    variant: 'info' as const,
  },
};

function ActivitySkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3 p-3 animate-pulse">
          <div className="w-10 h-10 rounded-full bg-mtu-gray-200 dark:bg-mtu-navy-700" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 rounded bg-mtu-gray-200 dark:bg-mtu-navy-700" />
            <div className="h-3 w-24 rounded bg-mtu-gray-200 dark:bg-mtu-navy-700" />
          </div>
          <div className="h-5 w-16 rounded bg-mtu-gray-200 dark:bg-mtu-navy-700" />
        </div>
      ))}
    </div>
  );
}

function EmptyActivity() {
  return (
    <div className="text-center py-8">
      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-gray-100 dark:bg-mtu-navy-800 flex items-center justify-center">
        <History className="w-8 h-8 text-mtu-gray-400" />
      </div>
      <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
        Henüz Aktivite Yok
      </h3>
      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
        Yoklama kayıtların burada görünecek
      </p>
    </div>
  );
}

export default function RecentActivity({ activities, isLoading }: RecentActivityProps) {
  return (
    <GlassCard variant="default" padding="lg" hover="none">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white">
          Son Yoklamalar
        </h2>
        <Badge variant="soft" size="sm">
          {activities.length} kayıt
        </Badge>
      </div>

      {isLoading ? (
        <ActivitySkeleton />
      ) : activities.length === 0 ? (
        <EmptyActivity />
      ) : (
        <div className="space-y-2">
          {activities.slice(0, 5).map((activity, index) => {
            const config = statusConfig[activity.status];
            const StatusIcon = config.icon;
            let formattedDate = '';
            try {
              formattedDate = format(parseISO(activity.sessionDate), 'd MMM, EEEE', {
                locale: tr,
              });
            } catch {
              formattedDate = activity.sessionDate;
            }

            return (
              <motion.div
                key={`${activity.courseId}-${activity.sessionDate}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-xl',
                  'border transition-all duration-200',
                  'hover:bg-mtu-gray-50 dark:hover:bg-mtu-navy-800/50',
                  config.borderColor,
                  'bg-transparent'
                )}
              >
                <div
                  className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
                    config.bgColor
                  )}
                >
                  <StatusIcon className={cn('w-5 h-5', config.color)} />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-medium text-mtu-navy-900 dark:text-white truncate">
                    {activity.courseName}
                  </p>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                    {formattedDate}
                  </p>
                </div>

                <Badge variant={config.variant} size="xs">
                  {config.label}
                </Badge>
              </motion.div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}
