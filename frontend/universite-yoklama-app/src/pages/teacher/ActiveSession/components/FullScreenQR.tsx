'use client';

import { useEffect, useState, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, Clock, Users, RefreshCw, Minimize2 } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useScrollLock } from '@/hooks/useScrollLock';
import { cn } from '@/utils/cn';
import type { FullScreenQRProps } from '../types';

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
}: FullScreenQRProps) {
  const prefersReducedMotion = useReducedMotion();
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const titleId = useId();
  const descId = useId();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Generate QR code with theme-aware colors
  useEffect(() => {
    const generateQR = async () => {
      if (!canvasRef.current || !qrCodeData || !isOpen) return;

      try {
        const isDark = document.documentElement.classList.contains('dark');
        const QRCode = (await import('qrcode')).default;
        await QRCode.toCanvas(canvasRef.current, qrCodeData, {
          width: 350,
          margin: 2,
          color: {
            dark: isDark ? '#c5ecf5' : '#262F59',
            light: isDark ? '#161b35' : '#ffffff',
          },
        });
      } catch (error) {
        console.error('QR code generation failed:', error);
      }
    };

    generateQR();
  }, [qrCodeData, isOpen]);

  // Focus trap and scroll lock using shared hooks
  const focusTrapRef = useFocusTrap<HTMLDivElement>({
    enabled: isOpen,
    initialFocus: 'first',
    returnFocus: true,
    onEscape: onClose,
  });

  useScrollLock(isOpen);

  // Update timer
  useEffect(() => {
    if (!isOpen) return;

    const updateTimer = () => {
      const now = new Date().getTime();
      const expiry = new Date(expiryTime).getTime();
      const remaining = Math.max(0, Math.floor((expiry - now) / 1000));
      setRemainingSeconds(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [expiryTime, isOpen]);

  // Format time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const attendanceRate = totalStudents > 0
    ? Math.round((presentCount / totalStudents) * 100)
    : 0;

  // Determine rate indicator color
  const getRateColor = () => {
    if (attendanceRate >= 80) return 'bg-emerald-500 ring-emerald-200 dark:ring-emerald-500/30';
    if (attendanceRate >= 50) return 'bg-amber-500 ring-amber-200 dark:ring-amber-500/30';
    return 'bg-red-500 ring-red-200 dark:ring-red-500/30';
  };

  // Motion variants
  const modalVariants = prefersReducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };

  // Portal to document.body to escape Framer Motion transform containing blocks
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
          className="fixed inset-0 z-100 flex flex-col items-center justify-center p-6 sm:p-8
            bg-gradient-to-br from-white via-mtu-navy-50/80 to-mtu-turquoise-50/40
            dark:from-mtu-navy-900 dark:via-mtu-navy-900 dark:to-mtu-navy-800"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-6 right-6 p-3 rounded-full
              bg-mtu-navy-100/60 hover:bg-mtu-navy-200/80 text-mtu-navy-600
              dark:bg-white/10 dark:hover:bg-white/20 dark:text-white
              transition-colors backdrop-blur-sm"
            aria-label="Tam ekran modunu kapat"
          >
            <X className="w-8 h-8" aria-hidden="true" />
          </button>

          {/* Course info */}
          <div className="text-center mb-6 sm:mb-8">
            <p className="text-2xl font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">{courseCode}</p>
            <h1 id={titleId} className="text-3xl sm:text-4xl font-bold text-mtu-navy-900 dark:text-white mt-2">{courseName}</h1>
          </div>

          {/* QR Code - Large */}
          <div
            id={descId}
            className="p-6 sm:p-8 bg-white dark:bg-mtu-navy-800/50 rounded-3xl shadow-2xl mb-6 sm:mb-8
              border-2 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20
              shadow-[0_20px_60px_rgba(38,47,89,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.3)]"
            aria-label={`Yoklama QR kodu. Oturum kodu: ${sessionCode}`}
          >
            <canvas
              ref={canvasRef}
              width={350}
              height={350}
              className="block max-w-[280px] sm:max-w-[350px] h-auto"
              aria-label={`Yoklama QR kodu. Oturum kodu: ${sessionCode}`}
            />
          </div>

          {/* Session code - Large */}
          <div className="text-center mb-6 sm:mb-8" aria-label={`Oturum kodu: ${sessionCode}`}>
            <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-base sm:text-lg mb-2">Oturum Kodu</p>
            <p className="text-4xl sm:text-6xl font-mono font-bold text-mtu-navy-900 dark:text-white tracking-[0.2em] sm:tracking-[0.3em]">
              {sessionCode}
            </p>
          </div>

          {/* Stats bar */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6" aria-label="Oturum istatistikleri">
            {/* Timer */}
            <div
              className="flex items-center gap-3 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl
                bg-white/70 backdrop-blur-sm border border-mtu-navy-200/30
                dark:bg-white/10 dark:border-white/10"
              aria-label={`Kalan süre: ${formatTime(remainingSeconds)}`}
            >
              <Clock
                className={cn(
                  'w-5 sm:w-6 h-5 sm:h-6',
                  remainingSeconds < 60
                    ? 'text-red-500 dark:text-red-400'
                    : 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
                )}
                aria-hidden="true"
              />
              <div>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Kalan Süre</p>
                <p className={cn(
                  'text-xl sm:text-2xl font-bold',
                  remainingSeconds < 60
                    ? 'text-red-500 dark:text-red-400'
                    : 'text-mtu-navy-900 dark:text-white'
                )}>
                  {formatTime(remainingSeconds)}
                </p>
              </div>
            </div>

            {/* Attendance */}
            <div
              className="flex items-center gap-3 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl
                bg-white/70 backdrop-blur-sm border border-mtu-navy-200/30
                dark:bg-white/10 dark:border-white/10"
              aria-label={`Katılım: ${presentCount} / ${totalStudents}`}
            >
              <Users className="w-5 sm:w-6 h-5 sm:h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
              <div>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Katılım</p>
                <p className="text-xl sm:text-2xl font-bold text-mtu-navy-900 dark:text-white">
                  {presentCount} / {totalStudents}
                </p>
              </div>
            </div>

            {/* Rate */}
            <div
              className="flex items-center gap-3 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl
                bg-white/70 backdrop-blur-sm border border-mtu-navy-200/30
                dark:bg-white/10 dark:border-white/10"
              aria-label={`Katılım oranı: %${attendanceRate}`}
            >
              <div
                className={cn(
                  'w-4 h-4 rounded-full ring-2 ring-offset-2 ring-offset-white dark:ring-offset-mtu-navy-900',
                  getRateColor()
                )}
                aria-hidden="true"
              />
              <div>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Oran</p>
                <p className="text-xl sm:text-2xl font-bold text-mtu-navy-900 dark:text-white">%{attendanceRate}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 sm:gap-4 mt-6 sm:mt-8" aria-label="QR kod işlemleri">
            <Button
              variant="outline"
              size="lg"
              onClick={onRefreshQR}
              disabled={isRefreshing}
              className="border-mtu-navy-200 dark:border-white/20 text-mtu-navy-700 dark:text-white
                hover:bg-mtu-turquoise-50 dark:hover:bg-white/10 hover:border-mtu-turquoise-300 dark:hover:border-white/30"
              aria-label={isRefreshing ? 'QR kod yenileniyor' : 'QR kodu yenile'}
              aria-busy={isRefreshing}
            >
              <RefreshCw
                className={cn('w-5 h-5 mr-2', isRefreshing && !prefersReducedMotion && 'animate-spin')}
                aria-hidden="true"
              />
              QR Yenile
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={onClose}
              className="border-mtu-navy-200 dark:border-white/20 text-mtu-navy-700 dark:text-white
                hover:bg-mtu-navy-50 dark:hover:bg-white/10 hover:border-mtu-navy-300 dark:hover:border-white/30"
              aria-label="Tam ekran modundan çık"
            >
              <Minimize2 className="w-5 h-5 mr-2" aria-hidden="true" />
              Küçült
            </Button>
          </div>

          {/* Live indicator */}
          <output
            className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2"
            aria-live="polite"
          >
            <span className="relative flex h-3 w-3" aria-hidden="true">
              <span className={`${prefersReducedMotion ? '' : 'animate-ping'} absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75`}></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Canlı</span>
          </output>

          {/* ESC hint */}
          <p className="absolute bottom-6 right-6 text-mtu-gray-400 dark:text-mtu-gray-500 text-sm hidden sm:block">
            ESC tuşu ile çıkış yapabilirsiniz
          </p>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
  : null;
}
