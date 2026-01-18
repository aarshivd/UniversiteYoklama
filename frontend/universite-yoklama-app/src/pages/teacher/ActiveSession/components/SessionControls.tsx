'use client';

import { RefreshCw, StopCircle, Download, Share2 } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';

interface SessionControlsProps {
  sessionCode: string;
  isRefreshing: boolean;
  isEnding: boolean;
  onRefreshQR: () => void;
  onEndSession: () => void;
}

export default function SessionControls({
  sessionCode,
  isRefreshing,
  isEnding,
  onRefreshQR,
  onEndSession,
}: SessionControlsProps) {
  // Copy session code to clipboard
  const copySessionCode = async () => {
    try {
      await navigator.clipboard.writeText(sessionCode);
      toast.success('Oturum kodu kopyalandı!');
    } catch (err) {
      toast.error('Kopyalanamadı');
    }
  };

  return (
    <div className="space-y-3">
      {/* Primary actions */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          size="lg"
          onClick={onRefreshQR}
          disabled={isRefreshing}
          className="border-white/20 text-white hover:bg-white/10"
        >
          <RefreshCw className={`w-5 h-5 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
          QR Yenile
        </Button>

        <Button
          variant="outline"
          size="lg"
          onClick={copySessionCode}
          className="border-white/20 text-white hover:bg-white/10"
        >
          <Share2 className="w-5 h-5 mr-2" />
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
      >
        {isEnding ? (
          <>
            <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
            Sonlandırılıyor...
          </>
        ) : (
          <>
            <StopCircle className="w-5 h-5 mr-2" />
            Oturumu Sonlandır
          </>
        )}
      </Button>

      {/* Info */}
      <p className="text-xs text-mtu-gray-500 text-center">
        Oturumu sonlandırdığınızda katılmayan öğrenciler devamsız olarak işaretlenebilir
      </p>
    </div>
  );
}
