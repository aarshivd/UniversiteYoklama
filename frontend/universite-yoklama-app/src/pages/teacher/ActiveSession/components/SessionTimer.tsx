'use client';


import { useState, useEffect } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Clock, AlertTriangle } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

interface SessionTimerProps {
  expiryTime: string;
  validityDuration: number; // in minutes
}

export default function SessionTimer({
  expiryTime,
  validityDuration,
}: SessionTimerProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
  
    const updateTimer = () => {
  
      const now = new Date().getTime();
      const expiry = new Date(expiryTime).getTime();
      const remaining = Math.max(0, Math.floor((expiry - now) / 1000));
      setRemainingSeconds(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [expiryTime]);

  // Calculate percentage
  const totalSeconds = validityDuration * 60;
  const percentage = Math.min(100, (remainingSeconds / totalSeconds) * 100);

  // Determine status
  const isWarning = percentage <= 25 && percentage > 10;
  const isCritical = percentage <= 10;

  // Format time
  const formatTime = (seconds: number) => {
  
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get color based on status
  const getColor = () => {
  
    if (isCritical) return 'text-red-400';
    if (isWarning) return 'text-amber-400';
    return 'text-mtu-turquoise-400';
  };

  const getStrokeColor = () => {
  
    if (isCritical) return '#f87171';
    if (isWarning) return '#fbbf24';
    return '#12A7CD';
  };

  const getBgColor = () => {
  
    if (isCritical) return 'bg-red-500/10';
    if (isWarning) return 'bg-amber-500/10';
    return 'bg-mtu-turquoise-500/10';
  };

  // SVG parameters
  const size = 120;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - percentage / 100);

  return (
    <section
      className={`p-4 rounded-xl ${getBgColor()} border border-mtu-navy-200/20 dark:border-white/10`}
      aria-label={t('attendance.sessionTimer')}
    >
      <div className="flex items-center justify-between">
        {/* Circular Timer */}
        <div
          className="relative"
          style={{ width: size, height: size }}
          role="timer"
          aria-label={t('attendance.remainingTimeAria2', { time: formatTime(remainingSeconds) })}
        >
          {/* Background circle */}
          <svg width={size} height={size} className="transform -rotate-90" aria-hidden="true">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              className="stroke-mtu-navy-200/30 dark:stroke-white/10"
              strokeWidth={strokeWidth}
            />
            {/* Progress circle */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={getStrokeColor()}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className={prefersReducedMotion ? '' : 'transition-all duration-1000 ease-linear'}
            />
          </svg>

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Clock className={`w-5 h-5 ${getColor()} mb-1`} aria-hidden="true" />
            <output className={`text-xl font-bold ${getColor()}`} aria-live="polite">
              {formatTime(remainingSeconds)}
            </output>
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 ml-4">
          <h4 className="text-sm font-medium text-mtu-gray-600 dark:text-mtu-gray-300">{t('attendance.timeRemaining')}</h4>
          <p className="text-xs text-mtu-gray-500 mt-1">
            {t('attendance.sessionDurationMin', { mins: String(validityDuration) })}
          </p>

          {isCritical && (
            <div className="flex items-center gap-2 mt-2 text-red-400" role="alert" aria-live="assertive">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span className="text-xs font-medium">{t('attendance.sessionAlmostOver')}</span>
            </div>
          )}

          {isWarning && !isCritical && (
            <div className="flex items-center gap-2 mt-2 text-amber-400" role="status" aria-live="polite">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span className="text-xs font-medium">{t('attendance.lowTimeWarning')}</span>
            </div>
          )}

          {!isWarning && !isCritical && remainingSeconds > 0 && (
            <p className="text-xs text-emerald-400 mt-2" role="status">
              <span aria-hidden="true">✓</span> {t('attendance.sessionActive')}
            </p>
          )}

          {remainingSeconds === 0 && (
            <p className="text-xs text-red-400 mt-2" role="alert" aria-live="assertive">
              <span aria-hidden="true">⚠</span> {t('attendance.timeExpired')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
