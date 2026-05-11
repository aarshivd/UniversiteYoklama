'use client';

import { forwardRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Users, Clock, MapPin, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/utils/cn';

import { GlassCard } from '../GlassCard';
import { Button } from '../../atoms/Button';
import { Icon } from '../../atoms/Icon';
import { Badge } from '../../atoms/Badge';

export interface CourseCardProps {
  id: string;
  title: string;
  code?: string;
  description?: string;
  instructor?: string;
  studentCount?: number;
  schedule?: string;
  location?: string;
  status?: 'active' | 'upcoming' | 'completed' | 'cancelled';
  onClick?: () => void;
  onAction?: (action: string) => void;
  className?: string;
}

export const CourseCard = forwardRef<HTMLDivElement, CourseCardProps>(
  (
    {
      title,
      code,
      description,
      instructor,
      studentCount,
      schedule,
      location,
      status = 'active',
      onClick,
      onAction,
      className,
      ...props
    },
    ref
  ) => {
    const { t } = useTranslation();

    const statusConfig = useMemo(() => ({
      active: { label: t('common.active'), variant: 'success' as const },
      upcoming: { label: t('attendance.statusUpcoming'), variant: 'info' as const },
      completed: { label: t('common.success'), variant: 'default' as const },
      cancelled: { label: t('components.courseCard.cancelled'), variant: 'error' as const },
    }), [t]);

    const statusInfo = statusConfig[status];

    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        whileHover={{ scale: 1.02, y: -4 }}
        whileTap={{ scale: 0.98 }}
        className={cn('w-full', className)}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
        {...props}
      >
        <GlassCard
          variant="default"
          padding="md"
          hover="lift"
          className={cn(
            'h-full cursor-pointer transition-all',
            onClick && 'focus:outline-none focus:ring-2 focus:ring-turquoise-500'
          )}
        >
          <div className="flex items-start justify-between gap-4 mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Icon icon={BookOpen} size="sm" className="text-turquoise-500 flex-shrink-0" />
                {code && (
                  <Badge variant="outline" size="sm" className="text-xs">
                    {code}
                  </Badge>
                )}
                <Badge
                  variant={statusInfo.variant}
                  size="sm"
                >
                  {statusInfo.label}
                </Badge>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1 truncate">
                {title}
              </h3>
              {description && (
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                  {description}
                </p>
              )}
            </div>
            {onClick && (
              <Icon
                icon={ChevronRight}
                size="sm"
                className="text-gray-400 flex-shrink-0"
              />
            )}
          </div>

          <div className="space-y-2 mb-4">
            {instructor && (
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Icon icon={Users} size="xs" />
                <span className="truncate">{instructor}</span>
              </div>
            )}

            {studentCount !== undefined && (
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Icon icon={Users} size="xs" />
                <span>{studentCount} students</span>
              </div>
            )}

            {schedule && (
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Icon icon={Clock} size="xs" />
                <span>{schedule}</span>
              </div>
            )}

            {location && (
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Icon icon={MapPin} size="xs" />
                <span className="truncate">{location}</span>
              </div>
            )}
          </div>

          {onAction && (
            <div className="flex items-center gap-2 pt-3 border-t border-white/10">
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onAction('view');
                }}
                className="flex-1"
              >
                View Details
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onAction('attend');
                }}
                className="flex-1"
              >
                Attend
              </Button>
            </div>
          )}
        </GlassCard>
      </motion.div>
    );
  }
);

CourseCard.displayName = 'CourseCard';

export default CourseCard;

