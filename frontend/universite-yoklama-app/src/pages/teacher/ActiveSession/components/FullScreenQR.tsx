import { getNow } from '@/utils/timeUtils';
'use client';


import { useEffect, useState, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, Clock, Users, RefreshCw, Zap } from 'lucide-react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useScrollLock } from '@/hooks/useScrollLock';
import { cn } from '@/utils/cn';
import { useTranslation } from '@/hooks/useTranslation';
import type { FullScreenQRProps } from '../types';

const AUTO_REFRESH_INTERVAL_MS = 5000;

export default function FullScreenQR({
  isOpen,
  onClose,
  qrCodeData,
  sessionCode,
  courseName,
  courseCode,
  expiryTime,
  presentCount,
  totalStudents,
  onRefreshQR,
  isRefreshing,
  autoRefreshEnabled,
  lastRefreshAt,
}: FullScreenQRProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [nextRefreshIn, setNextRefreshIn] = useState(5);

  useEffect(() => {
    if (!autoRefreshEnabled || !isOpen) {
      setNextRefreshIn(5);
      return;
    }
    const update = () => {
      const elapsed = Date.now() - lastRefreshAt;
      const remaining = Math.max(0, Math.ceil((AUTO_REFRESH_INTERVAL_MS - elapsed) / 1000));
      setNextRefreshIn(remaining);
    };
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [autoRefreshEnabled, lastRefreshAt, isOpen]);
  const titleId = useId();
  const descId = useId();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
  
    const generateQR = async () => {
  
      if (!canvasRef.current || !qrCodeData || !isOpen) return;

      try {
        const QRCode = (await import('qrcode')).default;
        await QRCode.toCanvas(canvasRef.current, qrCodeData, {
          width: 1000,
          margin: 1,
          errorCorrectionLevel: 'H',
          color: {
            dark: '#000000',
            light: '#ffffff',
          },
        });
      } catch (error) {
        console.error('QR code generation failed:', error);
      }
    };

    generateQR();
  }, [qrCodeData, isOpen]);

  const focusTrapRef = useFocusTrap<HTMLDivElement>({
    enabled: isOpen,
    initialFocus: 'first',
    returnFocus: true,
    onEscape: onClose,
  });

  useScrollLock(isOpen);

  useEffect(() => {
  
    if (!isOpen) return;

    const updateTimer = () => {
  
      const now = getNow().getTime();
      const expiry = new Date(expiryTime).getTime();
      const remaining = Math.max(0, Math.floor((expiry - now) / 1000));
      setRemainingSeconds(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [expiryTime, isOpen]);

  const formatTime = (seconds: number) => {
  
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const attendanceRate = totalStudents > 0
    ? Math.round((presentCount / totalStudents) * 100)
    : 0;

  const modalVariants = prefersReducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };

  return typeof document !== 'undefined'
    ? createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={focusTrapRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descId}
          initial={modalVariants.initial}
          animate={modalVariants.animate}
          exit={modalVariants.exit}
          className="fixed inset-0 z-100 flex flex-col items-center justify-center
            bg-white dark:bg-mtu-navy-950"
        >
          {}
          <div className="w-full flex-none h-1 bg-gradient-to-r from-mtu-turquoise-500 via-mtu-gold-400 to-mtu-turquoise-500" />

          {}
          <div className="w-full flex-none flex items-center justify-between px-6 sm:px-10 pt-4 pb-2 mt-1">
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400 tracking-wide">{courseCode}</span>
              <span className="text-mtu-navy-300 dark:text-mtu-navy-600">|</span>
              <h1 id={titleId} className="text-lg font-semibold text-mtu-navy-800 dark:text-white truncate max-w-[300px] sm:max-w-none">{courseName}</h1>
            </div>
            <div className="flex items-center gap-2">
              {}
              {autoRefreshEnabled && (
                <div
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-mtu-turquoise-500 text-white text-sm font-semibold shadow-md"
                  aria-label={t('attendance.autoRefresh.badge')}
                >
                  <Zap className={`w-4 h-4 ${prefersReducedMotion ? '' : 'animate-pulse'}`} aria-hidden="true" />
                  <span>{t('attendance.autoRefresh.badge')}</span>
                  <span className="font-mono">·{nextRefreshIn}s</span>
                </div>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-2.5 rounded-xl bg-mtu-navy-100/50 hover:bg-mtu-navy-200/70 text-mtu-navy-500
                  dark:bg-white/5 dark:hover:bg-white/10 dark:text-mtu-gray-400
                  transition-colors"
                aria-label={t('attendance.closeFullscreenAria')}
              >
                <X className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>
          </div>

          {}
          <div className="flex flex-col items-center justify-center flex-1 w-full px-4 min-h-0">
            <div
              id={descId}
              className="p-4 sm:p-5 bg-white rounded-2xl sm:rounded-3xl
                border border-mtu-turquoise-200/40 dark:border-mtu-navy-700
                shadow-[0_8px_40px_rgba(18,167,205,0.06)]
                dark:shadow-none dark:bg-mtu-navy-900"
              aria-label={t('attendance.qrCodeAria', { code: sessionCode })}
            >
              <canvas
                ref={canvasRef}
                width={800}
                height={800}
                className="block !w-[min(calc(100vh-140px),95vw)] !max-w-[1200px] !h-auto"
                aria-label={t('attendance.qrCodeAria', { code: sessionCode })}
              />
            </div>

            {}
            <div className="mt-4 sm:mt-6 text-center" aria-label={t('attendance.sessionCodeAria', { code: sessionCode })}>
              <p className="text-xs text-mtu-gray-400 dark:text-mtu-gray-500 uppercase tracking-[0.2em] font-medium mb-1">{t('attendance.sessionCode')}</p>
              <p className="text-3xl sm:text-5xl font-mono font-bold text-mtu-navy-900 dark:text-white tracking-[0.15em] sm:tracking-[0.25em]">
                {sessionCode}
              </p>
            </div>
          </div>

          {}
          <div className="w-full flex-none mt-auto border-t border-mtu-turquoise-100/50 dark:border-mtu-navy-800
            bg-white/80 dark:bg-mtu-navy-950/80 backdrop-blur-sm px-6 sm:px-10 py-3 sm:py-4">
            <div className="flex items-center justify-between max-w-5xl mx-auto">
              {}
              <div className="flex items-center gap-4 sm:gap-8" aria-label={t('attendance.sessionStats')}>
                {}
                <div className="flex items-center gap-2" aria-label={t('attendance.remainingTimeAria2', { time: formatTime(remainingSeconds) })}>
                  <Clock
                    className={cn(
                      'w-5 h-5',
                      remainingSeconds < 60 ? 'text-red-500' : 'text-mtu-turquoise-500'
                    )}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[10px] text-mtu-gray-400 dark:text-mtu-gray-500 uppercase tracking-wider leading-none mb-0.5">{t('attendance.duration')}</p>
                    <p className={cn(
                      'text-lg sm:text-xl font-bold leading-none tabular-nums',
                      remainingSeconds < 60 ? 'text-red-500' : 'text-mtu-navy-900 dark:text-white'
                    )}>
                      {formatTime(remainingSeconds)}
                    </p>
                  </div>
                </div>

                {}
                <div className="flex items-center gap-2" aria-label={t('attendance.attendanceFractionAria', { present: String(presentCount), total: String(totalStudents) })}>
                  <Users className="w-5 h-5 text-mtu-turquoise-500" aria-hidden="true" />
                  <div>
                    <p className="text-[10px] text-mtu-gray-400 dark:text-mtu-gray-500 uppercase tracking-wider leading-none mb-0.5">{t('attendance.attendance')}</p>
                    <p className="text-lg sm:text-xl font-bold text-mtu-navy-900 dark:text-white leading-none tabular-nums">
                      {presentCount}<span className="text-mtu-gray-300 dark:text-mtu-gray-600 mx-0.5">/</span>{totalStudents}
                    </p>
                  </div>
                </div>

                {}
                <div className="hidden sm:flex items-center gap-2" aria-label={t('attendance.attendanceRateAria', { rate: String(attendanceRate) })}>
                  <div className={cn(
                    'w-2.5 h-2.5 rounded-full',
                    attendanceRate >= 80 ? 'bg-emerald-500' :
                    attendanceRate >= 50 ? 'bg-amber-500' : 'bg-red-500'
                  )} aria-hidden="true" />
                  <div>
                    <p className="text-[10px] text-mtu-gray-400 dark:text-mtu-gray-500 uppercase tracking-wider leading-none mb-0.5">{t('attendance.rate')}</p>
                    <p className="text-lg sm:text-xl font-bold text-mtu-navy-900 dark:text-white leading-none tabular-nums">
                      %{attendanceRate}
                    </p>
                  </div>
                </div>
              </div>

              {}
              <div className="flex items-center gap-3">
                {}
                <output className="flex items-center gap-1.5 mr-2" aria-live="polite">
                  <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                    <span className={`${prefersReducedMotion ? '' : 'animate-ping'} absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75`}></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 text-sm font-semibold">{t('attendance.liveLabel')}</span>
                </output>

                <button
                  type="button"
                  onClick={onRefreshQR}
                  disabled={isRefreshing}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium
                    bg-mtu-turquoise-50 text-mtu-turquoise-700 border border-mtu-turquoise-200/50
                    hover:bg-mtu-turquoise-100 hover:border-mtu-turquoise-300
                    dark:bg-mtu-turquoise-500/10 dark:text-mtu-turquoise-400 dark:border-mtu-turquoise-500/20
                    dark:hover:bg-mtu-turquoise-500/20
                    disabled:opacity-50 transition-colors"
                  aria-label={isRefreshing ? t('attendance.refreshingQR') : t('attendance.refreshQR')}
                  aria-busy={isRefreshing}
                >
                  <RefreshCw
                    className={cn('w-4 h-4', isRefreshing && !prefersReducedMotion && 'animate-spin')}
                    aria-hidden="true"
                  />
                  {t('common.refresh')}
                </button>
              </div>
            </div>
          </div>

          {}
          <p className="absolute bottom-14 sm:bottom-16 right-6 sm:right-10 text-mtu-gray-300 dark:text-mtu-gray-600 text-xs hidden sm:block">
            {t('attendance.escToClose')}
          </p>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
  : null;
}

