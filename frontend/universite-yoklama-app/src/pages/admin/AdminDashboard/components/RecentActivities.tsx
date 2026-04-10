'use client';

import type { ElementType } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Plus,
  Edit,
  Trash2,
  LogIn,
  LogOut,
  CheckCircle,
  XCircle,
  Play,
  Square,
  Clock,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { EmptyState } from '@/components/molecules/EmptyState';
import { formatDistanceToNow, isValid, parseISO } from 'date-fns';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useTranslation } from '@/hooks/useTranslation';
import type { ActivityLog } from '../types';
import { activityTypeColors, activityTypeBgColors } from '../types';
import { getCurrentDateFnsLocale } from '@/utils/date';

// Subtle row background tints per activity type
const activityRowBg: Record<string, string> = {
  Create: 'bg-mtu-turquoise-50/15 dark:bg-mtu-turquoise-500/3',
  Update: 'bg-mtu-navy-50/15 dark:bg-mtu-navy-500/3',
  Delete: 'bg-mtu-orange-50/20 dark:bg-mtu-orange-500/3',
  Login: 'bg-mtu-turquoise-50/10 dark:bg-mtu-turquoise-500/2',
  Logout: '',
  Approve: 'bg-mtu-gold-50/15 dark:bg-mtu-gold-500/3',
  Reject: 'bg-mtu-orange-50/15 dark:bg-mtu-orange-500/3',
  Start: 'bg-mtu-turquoise-50/10 dark:bg-mtu-turquoise-500/2',
  End: 'bg-mtu-navy-50/10 dark:bg-mtu-navy-500/2',
};

interface RecentActivitiesProps {
  activities: ActivityLog[];
}

const activityIcons: Record<string, ElementType> = {
  Create: Plus,
  Update: Edit,
  Delete: Trash2,
  Login: LogIn,
  Logout: LogOut,
  Approve: CheckCircle,
  Reject: XCircle,
  Start: Play,
  End: Square,
};

// Safe timestamp formatting with validation
function safeFormatTimestamp(timestamp: string, t: ReturnType<typeof useTranslation>['t']): string {
  try {
    const date = parseISO(timestamp);
    if (!isValid(date)) return t('admin.unknownTime');
    return formatDistanceToNow(date, { addSuffix: true, locale: getCurrentDateFnsLocale() });
  } catch {
    return t('admin.unknownTime');
  }
}

export default function RecentActivities({ activities }: RecentActivitiesProps) {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const { t } = useTranslation();

  return (
    <GlassCard variant="default" padding="lg" shadow="lg" className="h-full">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
          <Activity className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">{t('admin.recentActivities')}</h3>
          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.recentActivitiesDesc')}</p>
        </div>
      </div>

      {activities.length === 0 ? (
        <EmptyState
          icon={Activity}
          title={t('admin.noActivities')}
          size="sm"
        />
      ) : (
        <div className="relative space-y-4 max-h-72 lg:max-h-96 overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-mtu-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full">
          {/* Timeline line */}
          <div
            className="absolute left-4 top-0 bottom-0 w-0.5 bg-linear-to-b from-mtu-turquoise-400/60 via-mtu-navy-200/40 to-transparent dark:from-mtu-turquoise-500/30 dark:via-mtu-navy-600/15 shadow-[0_0_8px_rgba(18,167,205,0.15)]"
            aria-hidden="true"
          />

          {activities.slice(0, 8).map((activity, index) => {
            const IconComponent = activityIcons[activity.activityType] || Activity;
            const colorClass =
              activityTypeColors[activity.activityType] || 'text-mtu-gray-400';

            return (
              <motion.div
                key={activity.id}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
                className={`relative flex items-start gap-3 p-3 rounded-xl glass-inner hover:shadow-[0_4px_20px_rgba(38,47,89,0.08)] hover:-translate-y-0.5 dark:hover:border-mtu-turquoise-500/15 transition-all duration-300 ${activityRowBg[activity.activityType] || ''}`}
              >
                <div
                  className={`relative z-10 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm border border-white/50 dark:border-white/10 ${
                    activityTypeBgColors[activity.activityType] || 'bg-mtu-gray-50/80 dark:bg-white/5'
                  }`}
                >
                  <IconComponent className={`w-4 h-4 ${colorClass}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">{activity.activity}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-xs font-medium text-mtu-navy-500 dark:text-mtu-gray-400">
                      {activity.entityName}
                    </span>
                    <span className="text-[10px] text-mtu-gray-300 dark:text-mtu-gray-600">|</span>
                    <span className="text-[11px] text-mtu-gray-400 dark:text-mtu-gray-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {safeFormatTimestamp(activity.timestamp, t)}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}
