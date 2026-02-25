'use client';

import { motion } from 'framer-motion';
import { CheckCircle, XCircle, History } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { tr } from 'date-fns/locale';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { StudentRecentAttendance } from '@/types/dashboard.types';

interface RecentActivityProps {
  readonly activities: readonly StudentRecentAttendance[];
  readonly isLoading?: boolean;
}

const getStatusConfig = (item: StudentRecentAttendance) => {
  // "Sınıf Dışında" treated as absent (backend counts isAbsent = true)
  const status = item.status === 'Sınıf Dışında' ? 'Katılmadı' : item.status;

  switch (status) {
    case 'Katıldı':
      return {
        icon: CheckCircle,
        label: 'Katıldı',
        color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
        bgColor: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/10',
        borderColor: 'border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20',
        variant: 'success' as const,
      };
    default: // 'Katılmadı' (and remapped 'Sınıf Dışında')
      return {
        icon: XCircle,
        label: 'Katılmadı',
        color: 'text-mtu-orange-600 dark:text-mtu-orange-400',
        bgColor: 'bg-mtu-orange-100 dark:bg-mtu-orange-500/10',
        borderColor: 'border-mtu-orange-200/50 dark:border-mtu-orange-500/20',
        variant: 'error' as const,
      };
  }
};

function ActivitySkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Aktiviteler yükleniyor">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3 p-3 animate-pulse" aria-hidden="true">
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
    <div className="text-center py-8" role="status">
      <div
        className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-gray-100 dark:bg-mtu-navy-800 flex items-center justify-center"
        aria-hidden="true"
      >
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

export default function RecentActivity({ activities, isLoading }: Readonly<RecentActivityProps>) {
  const reducedMotion = usePrefersReducedMotion();

  const renderContent = () => {
    if (isLoading) {
      return <ActivitySkeleton />;
    }

    if (activities.length === 0) {
      return <EmptyActivity />;
    }

    return (
      <div className="space-y-2" aria-labelledby="recent-activity-heading">
        {activities.slice(0, 8).map((activity, index) => {
          const config = getStatusConfig(activity);
          const StatusIcon = config.icon;
          let formattedDate = '';
          let isoDate = '';
          try {
            const parsedDate = parseISO(activity.sessionDate);
            formattedDate = format(parsedDate, 'd MMM, EEEE', { locale: tr });
            isoDate = parsedDate.toISOString();
          } catch {
            formattedDate = activity.sessionDate;
            isoDate = activity.sessionDate;
          }

          return (
            <motion.article
              key={`${activity.sessionId}-${activity.courseCode}`}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
              className={cn(
                'flex items-center gap-3 p-3 rounded-xl',
                'border transition-all duration-200',
                'hover:bg-mtu-navy-50/50 dark:hover:bg-mtu-navy-800/50',
                config.borderColor,
                'bg-white/50 dark:bg-transparent'
              )}
              aria-label={`${activity.courseName}, ${formattedDate}, ${config.label}`}
            >
              <div
                className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
                  config.bgColor
                )}
                aria-hidden="true"
              >
                <StatusIcon className={cn('w-5 h-5', config.color)} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" size="xs">{activity.courseCode}</Badge>
                  <p className="font-medium text-mtu-navy-900 dark:text-white truncate text-sm">
                    {activity.courseName}
                  </p>
                </div>
                <time
                  dateTime={isoDate}
                  className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 block mt-0.5"
                >
                  {formattedDate}
                </time>
              </div>

              <Badge variant={config.variant} size="xs">
                {config.label}
              </Badge>
            </motion.article>
          );
        })}
      </div>
    );
  };

  return (
    <GlassCard variant="light" padding="lg" hover="none" className="border border-mtu-navy-200/20 dark:border-mtu-navy-500/10">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-700/30 dark:to-mtu-navy-800/20 border border-mtu-navy-200/50 dark:border-mtu-navy-700/30">
            <History className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-300" />
          </div>
          <h2
            id="recent-activity-heading"
            className="text-lg font-semibold text-mtu-navy-900 dark:text-white"
          >
            Son Yoklamalar
          </h2>
        </div>
        {activities.length > 0 && (
          <Badge variant="default" size="sm">
            {activities.length} kayıt
          </Badge>
        )}
      </div>

      {renderContent()}
    </GlassCard>
  );
}
