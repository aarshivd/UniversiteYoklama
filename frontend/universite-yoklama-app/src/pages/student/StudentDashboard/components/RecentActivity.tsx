'use client';


import { motion } from 'framer-motion';
import { CheckCircle, XCircle, History } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { StudentRecentAttendance } from '@/types/dashboard.types';
import { getCurrentDateFnsLocale } from '@/utils/date';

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
        iconColor: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
        iconBg: 'bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/20',
        rowBg: 'bg-mtu-turquoise-50/70 dark:bg-mtu-turquoise-500/15 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/25 hover:bg-mtu-turquoise-50/90 dark:hover:bg-mtu-turquoise-500/20',
        codeBadgeClass: 'bg-mtu-turquoise-100 text-mtu-turquoise-700 border-mtu-turquoise-200 dark:bg-mtu-turquoise-500/20 dark:text-mtu-turquoise-300 dark:border-mtu-turquoise-500/30',
        statusVariant: 'success' as const,
      };
    default: // 'Katılmadı' (and remapped 'Sınıf Dışında')
      return {
        icon: XCircle,
        label: 'Katılmadı',
        iconColor: 'text-mtu-orange-600 dark:text-mtu-orange-400',
        iconBg: 'bg-mtu-orange-100/80 dark:bg-mtu-orange-500/20',
        rowBg: 'bg-mtu-orange-50/60 dark:bg-mtu-orange-500/15 border-mtu-orange-200/50 dark:border-mtu-orange-500/25 hover:bg-mtu-orange-50/80 dark:hover:bg-mtu-orange-500/20',
        codeBadgeClass: 'bg-mtu-orange-100 text-mtu-orange-700 border-mtu-orange-200 dark:bg-mtu-orange-500/20 dark:text-mtu-orange-300 dark:border-mtu-orange-500/30',
        statusVariant: 'error' as const,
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
        className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-turquoise-100/60 dark:bg-mtu-navy-700/50 flex items-center justify-center"
        aria-hidden="true"
      >
        <History className="w-8 h-8 text-mtu-turquoise-400 dark:text-mtu-turquoise-400" />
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
            formattedDate = format(parsedDate, 'd MMM, EEEE', { locale: getCurrentDateFnsLocale() });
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
                config.rowBg
              )}
              aria-label={`${activity.courseName}, ${formattedDate}, ${config.label}`}
            >
              <div
                className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
                  config.iconBg
                )}
                aria-hidden="true"
              >
                <StatusIcon className={cn('w-5 h-5', config.iconColor)} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={cn(
                      'inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold border',
                      config.codeBadgeClass
                    )}
                  >
                    {activity.courseCode}
                  </span>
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

              <Badge variant={config.statusVariant} size="xs" className="shrink-0">
                {config.label}
              </Badge>
            </motion.article>
          );
        })}
      </div>
    );
  };

  return (
    <GlassCard variant="default" padding="none" hover="none" className="border border-mtu-turquoise-200/20 dark:border-mtu-turquoise-500/15 overflow-hidden">
      {/* Colored header strip */}
      <div className="px-6 py-4 bg-gradient-to-r from-mtu-turquoise-500/15 via-mtu-navy-500/10 to-transparent dark:from-mtu-turquoise-500/25 dark:via-mtu-navy-600/20 dark:to-transparent border-b border-mtu-turquoise-200/20 dark:border-mtu-turquoise-500/15">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-mtu-turquoise-400/30 to-mtu-navy-500/20 dark:from-mtu-turquoise-500/30 dark:to-mtu-navy-600/20 border border-mtu-turquoise-300/30 dark:border-mtu-turquoise-500/20">
              <History className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <h2
              id="recent-activity-heading"
              className="text-lg font-semibold text-mtu-navy-900 dark:text-white"
            >
              Son Yoklamalar
            </h2>
          </div>
          {activities.length > 0 && (
            <Badge
              variant="glass"
              size="sm"
              className="bg-mtu-turquoise-100/60 text-mtu-turquoise-700 border-mtu-turquoise-200/50 dark:bg-mtu-turquoise-500/20 dark:text-mtu-turquoise-300 dark:border-mtu-turquoise-500/30"
            >
              {activities.length} kayıt
            </Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {renderContent()}
      </div>
    </GlassCard>
  );
}
