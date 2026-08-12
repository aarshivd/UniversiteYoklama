'use client';


import { useState, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { RefreshCw, Maximize2, Clock, Zap } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { useTranslation } from '@/hooks/useTranslation';
import type { QRCodeDisplayProps } from '../types';

const AUTO_REFRESH_INTERVAL_MS = 5000;

let _qrcodeLib: typeof import('qrcode') | null = null;
async function getQRLib() {
  if (!_qrcodeLib) _qrcodeLib = await import('qrcode');
  return _qrcodeLib;
}

export default function QRCodeDisplay({
  qrCodeData,
  sessionCode,
  expiryTime,
  isRefreshing,
  onRefresh,
  onFullScreen,
  autoRefreshEnabled,
  onToggleAutoRefresh,
  lastRefreshAt,
}: QRCodeDisplayProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [nextRefreshIn, setNextRefreshIn] = useState(5);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
  
    const generateQR = async () => {
  
      if (!canvasRef.current || !qrCodeData) return;

      try {
        const QRCode = (await getQRLib() as any).default || await getQRLib();
        await QRCode.toCanvas(canvasRef.current, qrCodeData, {
          width: 420,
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
  }, [qrCodeData]);

  useEffect(() => {

    const updateTimer = () => {

      const now = Date.now();
      const expiry = new Date(expiryTime).getTime();
      const remaining = Math.max(0, Math.floor((expiry - now) / 1000));
      setRemainingSeconds(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [expiryTime]);

  useEffect(() => {
    if (!autoRefreshEnabled) {
      setNextRefreshIn(5);
      return;
    }
    const updateCountdown = () => {
      const elapsed = Date.now() - lastRefreshAt;
      const remaining = Math.max(0, Math.ceil((AUTO_REFRESH_INTERVAL_MS - elapsed) / 1000));
      setNextRefreshIn(remaining);
    };
    updateCountdown();
    const id = setInterval(updateCountdown, 1000);
    return () => clearInterval(id);
  }, [autoRefreshEnabled, lastRefreshAt]);

  const isExpiring = remainingSeconds < 30;

  const formatTime = (seconds: number) => {
  
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <section
      className="flex flex-col items-center"
      aria-label={t('attendance.qrCodeSection')}
    >
      {}
      <div
        className="relative p-3 sm:p-6 bg-white rounded-2xl shadow-lg w-full max-w-[420px] mx-auto"
        aria-label={t('attendance.qrCodeAria', { code: sessionCode })}
      >
        <canvas
          ref={canvasRef}
          width={420}
          height={420}
          className="block !w-full !h-auto"
          aria-label={t('attendance.qrCodeAria', { code: sessionCode })}
        />

        {}
        {isExpiring && (
          <div
            className="absolute inset-0 bg-white/80 rounded-2xl flex items-center justify-center"
            role="alert"
            aria-live="polite"
          >
            <div className="text-center">
              <RefreshCw
                className={`w-8 h-8 text-amber-500 mx-auto mb-2 ${prefersReducedMotion ? '' : 'animate-spin'}`}
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-amber-600">{t('attendance.qrExpiring')}</p>
            </div>
          </div>
        )}
      </div>

      {}
      <div className="mt-4 text-center">
        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1" id="session-code-label">
          {t('attendance.sessionCode')}
        </p>
        <p
          className="text-2xl font-mono font-bold text-mtu-navy-900 dark:text-white tracking-widest"
          aria-labelledby="session-code-label"
        >
          {sessionCode}
        </p>
      </div>

      {}
      <div className="mt-3 flex items-center gap-2" aria-live="polite">
        <Badge
          variant={isExpiring ? 'warning' : 'info'}
          size="sm"
        >
          <Clock className="w-3 h-3 mr-1" aria-hidden="true" />
          <span aria-label={t('attendance.qrValidityAria', { time: formatTime(remainingSeconds) })}>
            {t('attendance.qrValidity')} {formatTime(remainingSeconds)}
          </span>
        </Badge>
      </div>

      {}
      <div className="mt-4 flex gap-2" aria-label={t('attendance.qrActions')}>
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="border-mtu-navy-200/30 text-mtu-navy-700 hover:bg-mtu-navy-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
          aria-label={isRefreshing ? t('attendance.refreshingQR') : t('attendance.refreshQR')}
          aria-busy={isRefreshing}
        >
          <RefreshCw
            className={`w-4 h-4 mr-2 ${isRefreshing && !prefersReducedMotion ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {t('common.refresh')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onFullScreen}
          className="border-mtu-navy-200/30 text-mtu-navy-700 hover:bg-mtu-navy-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
          aria-label={t('attendance.fullscreenAria')}
        >
          <Maximize2 className="w-4 h-4 mr-2" aria-hidden="true" />
          {t('attendance.fullscreen')}
        </Button>
      </div>

      {}
      <div className="mt-4 w-full max-w-sm">
        <button
          type="button"
          onClick={onToggleAutoRefresh}
          className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border transition-all ${
            autoRefreshEnabled
              ? 'bg-mtu-turquoise-50/60 border-mtu-turquoise-300/60 dark:bg-mtu-turquoise-500/10 dark:border-mtu-turquoise-500/40'
              : 'bg-mtu-navy-50/40 border-mtu-navy-200/30 dark:bg-white/5 dark:border-white/10 hover:bg-mtu-navy-50/70 dark:hover:bg-white/10'
          }`}
          aria-pressed={autoRefreshEnabled}
          aria-label={t('attendance.autoRefresh.label')}
        >
          <div className="flex items-center gap-2 min-w-0 text-left">
            <Zap className={`w-4 h-4 shrink-0 ${autoRefreshEnabled ? 'text-mtu-turquoise-500' : 'text-mtu-gray-400'}`} aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-mtu-navy-900 dark:text-white">
                {t('attendance.autoRefresh.label')}
              </p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                {autoRefreshEnabled
                  ? t('attendance.autoRefresh.next', { seconds: String(nextRefreshIn) })
                  : t('attendance.autoRefresh.description')}
              </p>
            </div>
          </div>
          {}
          <span
            className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 transition-colors ${
              autoRefreshEnabled
                ? 'bg-mtu-turquoise-500 border-mtu-turquoise-500'
                : 'bg-mtu-gray-200 border-mtu-gray-300 dark:bg-white/10 dark:border-white/20'
            }`}
            aria-hidden="true"
          >
            <span
              className={`absolute top-0.5 inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                autoRefreshEnabled ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </span>
        </button>
      </div>

      {}
      <p className="mt-4 text-xs text-mtu-gray-600 dark:text-mtu-gray-500 text-center max-w-xs">
        {t('attendance.qrInstruction')}
      </p>
    </section>
  );
}

