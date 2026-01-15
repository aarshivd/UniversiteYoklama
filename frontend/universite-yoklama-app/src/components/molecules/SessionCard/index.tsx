'use client';

import React, { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Clock, MapPin, Users, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';
import { format } from 'date-fns';

import { GlassCard } from '../GlassCard';
import { Button } from '../../atoms/Button';
import { Icon } from '../../atoms/Icon';
import { Badge } from '../../atoms/Badge';

export interface SessionCardProps {
  id: string;
  title: string;
  date: Date;
  startTime: string;
  endTime: string;
  location?: string;
  instructor?: string;
  attendanceStatus?: 'present' | 'absent' | 'excused' | 'pending';
  attendanceCount?: number;
  totalStudents?: number;
  onAttend?: () => void;
  onView?: () => void;
  className?: string;
}

const attendanceConfig = {
  present: { label: 'Present', icon: CheckCircle2, color: 'text-green-500' },
  absent: { label: 'Absent', icon: XCircle, color: 'text-red-500' },
  excused: { label: 'Excused', icon: AlertCircle, color: 'text-yellow-500' },
  pending: { label: 'Pending', icon: Clock, color: 'text-gray-500' },
};

export const SessionCard = forwardRef<HTMLDivElement, SessionCardProps>(
  (
    {
      title,
      date,
      startTime,
      endTime,
      location,
      instructor,
      attendanceStatus,
      attendanceCount,
      totalStudents,
      onAttend,
      onView,
      className,
      ...props
    },
    ref
  ) => {
    const statusInfo = attendanceStatus
      ? attendanceConfig[attendanceStatus]
      : null;

    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        whileHover={{ scale: 1.02, y: -4 }}
        className={cn('w-full', className)}
        {...props}
      >
        <GlassCard variant="default" padding="md" hover="lift" className="h-full">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {title}
              </h3>
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-1">
                <Icon icon={Clock} size="xs" />
                <span>{format(date, 'MMM dd, yyyy')}</span>
                <span className="mx-1">•</span>
                <span>
                  {startTime} - {endTime}
                </span>
              </div>
            </div>
            {statusInfo && (
              <Badge
                variant="outline"
                size="sm"
                className={cn('flex items-center gap-1', statusInfo.color)}
              >
                <Icon icon={statusInfo.icon} size="xs" />
                <span>{statusInfo.label}</span>
              </Badge>
            )}
          </div>

          <div className="space-y-2 mb-4">
            {location && (
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Icon icon={MapPin} size="xs" />
                <span className="truncate">{location}</span>
              </div>
            )}

            {instructor && (
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Icon icon={Users} size="xs" />
                <span className="truncate">{instructor}</span>
              </div>
            )}

            {attendanceCount !== undefined && totalStudents !== undefined && (
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Icon icon={Users} size="xs" />
                <span>
                  {attendanceCount} / {totalStudents} students
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-3 border-t border-white/10">
            {onAttend && (
              <Button
                variant="primary"
                size="sm"
                onClick={onAttend}
                className="flex-1"
              >
                Mark Attendance
              </Button>
            )}
            {onView && (
              <Button
                variant="outline"
                size="sm"
                onClick={onView}
                className="flex-1"
              >
                View Details
              </Button>
            )}
          </div>
        </GlassCard>
      </motion.div>
    );
  }
);

SessionCard.displayName = 'SessionCard';

export default SessionCard;