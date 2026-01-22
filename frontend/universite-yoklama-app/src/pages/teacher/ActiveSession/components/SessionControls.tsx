'use client';

import { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { RefreshCw, StopCircle, Share2 } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';
import type { SessionControlsProps } from '../types';

export default function SessionControls({
  sessionCode,
  isRefreshing,
  isEnding,
  onRefreshQR,
  onEndSession,
}: SessionControlsProps) {
  const prefersReducedMotion = useReducedMotion();
  const [copyAnnouncement, setCopyAnnouncement] = useState('');

  // Copy session code to clipboard with screen reader announcement
  const copySessionCode = async () => {
    try {
      await navigator.clipboard.writeText(sessionCode);
      toast.success('Oturum kodu kopyalandı!');
      setCopyAnnouncement(`Oturum kodu ${sessionCode} panoya kopyalandı`);
    } catch {
      toast.error('Kopyalanamadı');
      setCopyAnnouncement('Kopyalama başarısız oldu');
    }
  };

  return (
    <section className="space-y-3" aria-label="Oturum kontrolleri">
      {/* Screen reader announcement for clipboard */}
      <output aria-live="polite" className="sr-only">
        {copyAnnouncement}
      </output>

      {/* Primary actions */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          size="lg"
          onClick={onRefreshQR}
          disabled={isRefreshing}
          className="border-white/20 text-white hover:bg-white/10"
          aria-label={isRefreshing ? 'QR kod yenileniyor' : 'QR kodu yenile'}
          aria-busy={isRefreshing}
        >
          <RefreshCw
            className={`w-5 h-5 mr-2 ${isRefreshing && !prefersReducedMotion ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          QR Yenile
        </Button>

        <Button
          variant="outline"
          size="lg"
          onClick={copySessionCode}
          className="border-white/20 text-white hover:bg-white/10"
          aria-label={`Oturum kodunu kopyala: ${sessionCode}`}
        >
          <Share2 className="w-5 h-5 mr-2" aria-hidden="true" />
          Kod Paylaş
        </Button>
      </div>

      {/* End session button */}
      <Button
        variant="ghost"
        size="lg"
        onClick={onEndSession}
        disabled={isEnding}
        className="w-full text-red-400 hover:bg-red-500/10 hover:text-red-300 border border-red-500/30"
        aria-label={isEnding ? 'Oturum sonlandırılıyor' : 'Oturumu sonlandır'}
        aria-busy={isEnding}
      >
        {isEnding ? (
          <>
            <RefreshCw
              className={`w-5 h-5 mr-2 ${prefersReducedMotion ? '' : 'animate-spin'}`}
              aria-hidden="true"
            />
            Sonlandırılıyor...
          </>
        ) : (
          <>
            <StopCircle className="w-5 h-5 mr-2" aria-hidden="true" />
            Oturumu Sonlandır
          </>
        )}
      </Button>

      {/* Info */}
      <p className="text-xs text-mtu-gray-500 text-center">
        Oturumu sonlandırdığınızda katılmayan öğrenciler devamsız olarak işaretlenebilir
      </p>
    </section>
  );
}
