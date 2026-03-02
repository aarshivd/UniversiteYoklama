'use client';

import { useState, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { RefreshCw, Maximize2, Clock } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { QRCodeDisplayProps } from '../types';

export default function QRCodeDisplay({
  qrCodeData,
  sessionCode,
  expiryTime,
  isRefreshing,
  onRefresh,
  onFullScreen,
}: QRCodeDisplayProps) {
  const prefersReducedMotion = useReducedMotion();
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Generate QR code with qrcode library
  useEffect(() => {
    const generateQR = async () => {
      if (!canvasRef.current || !qrCodeData) return;

      try {
        const QRCode = (await import('qrcode')).default;
        await QRCode.toCanvas(canvasRef.current, qrCodeData, {
          width: 280,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: {
            dark: '#1e293b',
            light: '#ffffff',
          },
        });
      } catch (error) {
        console.error('QR code generation failed:', error);
      }
    };

    generateQR();
  }, [qrCodeData]);

  // Update remaining time every second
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

  const isExpiring = remainingSeconds < 30;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <section
      className="flex flex-col items-center"
      aria-label="QR Kod Alanı"
    >
      {/* QR Code Container */}
      <div
        className="relative p-6 bg-white rounded-2xl shadow-lg"
        aria-label={`Yoklama QR kodu. Oturum kodu: ${sessionCode}`}
      >
        <canvas
          ref={canvasRef}
          width={280}
          height={280}
          className="block"
          aria-label={`Yoklama QR kodu. Oturum kodu: ${sessionCode}`}
        />

        {/* Expiring overlay */}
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
              <p className="text-sm font-medium text-amber-600">QR Süresi Doluyor</p>
            </div>
          </div>
        )}
      </div>

      {/* Session Code */}
      <div className="mt-4 text-center">
        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1" id="session-code-label">
          Oturum Kodu
        </p>
        <p
          className="text-2xl font-mono font-bold text-mtu-navy-900 dark:text-white tracking-widest"
          aria-labelledby="session-code-label"
        >
          {sessionCode}
        </p>
      </div>

      {/* QR Expiry Timer */}
      <div className="mt-3 flex items-center gap-2" aria-live="polite">
        <Badge
          variant={isExpiring ? 'warning' : 'info'}
          size="sm"
        >
          <Clock className="w-3 h-3 mr-1" aria-hidden="true" />
          <span aria-label={`QR geçerlilik süresi: ${formatTime(remainingSeconds)}`}>
            QR Geçerlilik: {formatTime(remainingSeconds)}
          </span>
        </Badge>
      </div>

      {/* Actions */}
      <div className="mt-4 flex gap-2" aria-label="QR kod işlemleri">
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="border-mtu-navy-200/30 text-mtu-navy-700 hover:bg-mtu-navy-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
          aria-label={isRefreshing ? 'QR kod yenileniyor' : 'QR kodu yenile'}
          aria-busy={isRefreshing}
        >
          <RefreshCw
            className={`w-4 h-4 mr-2 ${isRefreshing && !prefersReducedMotion ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Yenile
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onFullScreen}
          className="border-mtu-navy-200/30 text-mtu-navy-700 hover:bg-mtu-navy-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
          aria-label="QR kodu tam ekran görüntüle"
        >
          <Maximize2 className="w-4 h-4 mr-2" aria-hidden="true" />
          Tam Ekran
        </Button>
      </div>

      {/* Instruction */}
      <p className="mt-4 text-xs text-mtu-gray-600 dark:text-mtu-gray-500 text-center max-w-xs">
        Öğrenciler bu QR kodu tarayarak veya oturum kodunu girerek katılım yapabilir
      </p>
    </section>
  );
}
