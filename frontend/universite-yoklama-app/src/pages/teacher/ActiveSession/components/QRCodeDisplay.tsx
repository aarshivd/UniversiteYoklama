'use client';

import { QRCodeSVG } from 'qrcode.react';
import { RefreshCw, Maximize2, Clock } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';

interface QRCodeDisplayProps {
  qrCodeData: string;
  sessionCode: string;
  expiryTime: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onFullScreen: () => void;
}

export default function QRCodeDisplay({
  qrCodeData,
  sessionCode,
  expiryTime,
  isRefreshing,
  onRefresh,
  onFullScreen,
}: QRCodeDisplayProps) {
  // Calculate remaining time
  const now = new Date().getTime();
  const expiry = new Date(expiryTime).getTime();
  const remainingSeconds = Math.max(0, Math.floor((expiry - now) / 1000));
  const isExpiring = remainingSeconds < 30;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center">
      {/* QR Code Container */}
      <div className="relative p-6 bg-white rounded-2xl shadow-lg">
        <QRCodeSVG
          value={qrCodeData}
          size={200}
          level="H"
          includeMargin={false}
          className="w-full h-auto"
        />

        {/* Expiring overlay */}
        {isExpiring && (
          <div className="absolute inset-0 bg-white/80 rounded-2xl flex items-center justify-center">
            <div className="text-center">
              <RefreshCw className="w-8 h-8 text-amber-500 mx-auto mb-2 animate-spin" />
              <p className="text-sm font-medium text-amber-600">QR Süresi Doluyor</p>
            </div>
          </div>
        )}
      </div>

      {/* Session Code */}
      <div className="mt-4 text-center">
        <p className="text-xs text-mtu-gray-400 mb-1">Oturum Kodu</p>
        <p className="text-2xl font-mono font-bold text-white tracking-widest">
          {sessionCode}
        </p>
      </div>

      {/* QR Expiry Timer */}
      <div className="mt-3 flex items-center gap-2">
        <Badge
          variant={isExpiring ? 'warning' : 'info'}
          size="sm"
        >
          <Clock className="w-3 h-3 mr-1" />
          QR Geçerlilik: {formatTime(remainingSeconds)}
        </Badge>
      </div>

      {/* Actions */}
      <div className="mt-4 flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="border-white/20 text-white hover:bg-white/10"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
          Yenile
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onFullScreen}
          className="border-white/20 text-white hover:bg-white/10"
        >
          <Maximize2 className="w-4 h-4 mr-2" />
          Tam Ekran
        </Button>
      </div>

      {/* Instruction */}
      <p className="mt-4 text-xs text-mtu-gray-500 text-center max-w-xs">
        Öğrenciler bu QR kodu tarayarak veya oturum kodunu girerek katılım yapabilir
      </p>
    </div>
  );
}
