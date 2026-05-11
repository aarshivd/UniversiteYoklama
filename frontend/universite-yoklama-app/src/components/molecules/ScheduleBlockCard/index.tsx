'use client';

import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { Lock, User, Clock, MapPin, Timer } from 'lucide-react';
import { cn } from '@/utils/cn';
import {
  blockGradient,
  blockRing,
  blockTypeBadge,
  blockTypeLabel,
  SCHEDULE_BLOCK_HEIGHT_PX,
  type ScheduleBlockType,
} from '@/utils/scheduleBlockTheme';

export interface ScheduleBlockCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onClick'> {

  courseCode: string;

  courseName: string;

  teacherName: string;

  classroom: string;

  timeRange: string;

  examDurationMinutes?: number;

  type: ScheduleBlockType;

  isLocked?: boolean;

  isDragging?: boolean;

  isCancelled?: boolean;

  extraBadges?: ReactNode;

  draggableHandleProps?: Record<string, unknown>;

  onClick?: () => void;

  className?: string;

  style?: CSSProperties;
}


export const ScheduleBlockCard = forwardRef<HTMLDivElement, ScheduleBlockCardProps>(
  function ScheduleBlockCard(
    {
      courseCode,
      courseName,
      teacherName,
      classroom,
      timeRange,
      examDurationMinutes,
      type,
      isLocked = false,
      isDragging = false,
      isCancelled = false,
      extraBadges,
      draggableHandleProps,
      onClick,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const isExam = type.startsWith('exam-');
    const tooltip = `${courseCode} · ${courseName}\n${teacherName}\n${timeRange} · ${classroom}${
      examDurationMinutes ? ` · ${examDurationMinutes} dk` : ''
    }${isCancelled ? '\n[İPTAL]' : ''}`;

    return (
      <div
        ref={ref}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={(e) => {
          if (onClick && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onClick();
          }
        }}
        title={tooltip}
        className={cn(
          'group relative flex flex-col justify-between overflow-hidden text-white',
          'rounded-lg px-2.5 py-2',
          'backdrop-blur-xl ring-1 ring-inset',
          'shadow-[0_4px_12px_rgba(0,0,0,0.10)]',
          'transition-all duration-200 ease-out',
          blockGradient[type],
          blockRing[type],
          isLocked && 'opacity-90 ring-amber-300/60',
          isCancelled && 'opacity-50 ring-mtu-orange-400/50',
          isDragging && 'opacity-60 cursor-grabbing scale-[1.02] shadow-[0_8px_24px_rgba(0,0,0,0.20)]',
          !isDragging && onClick && 'cursor-pointer hover:brightness-110 hover:shadow-[0_6px_16px_rgba(0,0,0,0.15)]',
          !isDragging && draggableHandleProps && 'cursor-grab',
          className,
        )}
        style={{ height: `${SCHEDULE_BLOCK_HEIGHT_PX}px`, ...style }}
        {...draggableHandleProps}
        {...rest}
      >
        {}
        <div className="flex items-center justify-between gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={cn(
              'inline-flex items-center px-1.5 py-0.5 rounded bg-white/20 text-[10px] font-semibold tracking-wide leading-none',
              isCancelled && 'line-through',
            )}>
              {courseCode}
            </span>
            <span
              className="inline-flex items-center justify-center w-4 h-4 rounded bg-white/25 text-[10px] font-bold leading-none"
              title={blockTypeLabel[type]}
              aria-label={blockTypeLabel[type]}
            >
              {blockTypeBadge[type]}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {extraBadges}
            {isLocked && (
              <Lock className="w-3 h-3 text-amber-200 shrink-0" aria-label="Kilitli" />
            )}
          </div>
        </div>

        {}
        <p className={cn(
          'text-[13px] font-semibold leading-tight truncate -mt-0.5',
          isCancelled && 'line-through',
        )}>
          {courseName}
        </p>

        {}
        <div className="flex items-center gap-1 min-w-0 text-[11px] text-white/85">
          <User className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{teacherName}</span>
        </div>

        {}
        <div className="flex items-center gap-2 min-w-0 text-[10px] text-white/80 leading-none">
          <span className="inline-flex items-center gap-0.5 min-w-0 shrink truncate">
            <Clock className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{timeRange}</span>
          </span>
          <span className="inline-flex items-center gap-0.5 min-w-0 shrink truncate">
            <MapPin className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{classroom}</span>
          </span>
          {isExam && examDurationMinutes != null && examDurationMinutes > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-white/20 font-semibold shrink-0">
              <Timer className="w-2.5 h-2.5" aria-hidden="true" />
              {examDurationMinutes} dk
            </span>
          )}
        </div>
      </div>
    );
  },
);

export default ScheduleBlockCard;

