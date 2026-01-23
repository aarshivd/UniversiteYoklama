'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { Scanner, type IDetectedBarcode } from '@yudiel/react-qr-scanner';
import {
  Camera,
  CameraOff,
  ArrowLeft,
  Flashlight,
  FlashlightOff,
  Loader2,
  QrCode,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { GlassCard } from '@/components/molecules/GlassCard';

// Local components
import ScannerOverlay from './components/ScannerOverlay';
import LocationStatus from './components/LocationStatus';
import AttendanceResult from './components/AttendanceResult';

// Local hook
import { useQRScanner } from './hooks/useQRScanner';

type CameraPermission = 'granted' | 'denied' | 'prompt';

export default function QRScannerPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [cameraPermission, setCameraPermission] = useState<CameraPermission>('prompt');

  const {
    scanState,
    torchEnabled,
    result,
    startScanning,
    resetScanner,
    toggleTorch,
    handleScan,
    position,
    locationLoading,
    locationError,
  } = useQRScanner();

  // Check camera permission on mount
  useEffect(() => {
    const checkPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach(track => track.stop());
        setCameraPermission('granted');
      } catch {
        setCameraPermission('denied');
      }
    };
    checkPermission();
  }, []);

  // Handle QR code detection
  const onScan = useCallback((detectedCodes: IDetectedBarcode[]) => {
    if (scanState !== 'scanning' || detectedCodes.length === 0) return;
    const firstCode = detectedCodes[0];
    if (!firstCode) return;
    const code = firstCode.rawValue;
    if (code) {
      handleScan(code);
    }
  }, [scanState, handleScan]);

  // Camera permission denied view
  if (cameraPermission === 'denied') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-mtu-navy-900 to-mtu-navy-950 flex items-center justify-center p-4">
        <GlassCard variant="default" padding="lg" className="max-w-md w-full text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
            <CameraOff className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">Kamera \u0130zni Gerekli</h2>
          <p className="text-mtu-gray-400 mb-6">
            QR kod taramak i\u00e7in kamera eri\u015fimine izin vermeniz gerekmektedir.
            Taray\u0131c\u0131 ayarlar\u0131ndan kamera iznini a\u00e7\u0131n.
          </p>
          <div className="flex flex-col gap-3">
            <Button variant="turquoise" onClick={() => window.location.reload()}>
              Tekrar Dene
            </Button>
            <Button variant="ghost" onClick={() => navigate(-1)}>
              Geri D\u00f6n
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="absolute top-0 left-0 right-0 z-20 p-4 safe-area-inset-top"
      >
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            aria-label="Geri dön"
            className="text-white bg-black/30 backdrop-blur-sm rounded-full px-4"
          >
            <ArrowLeft className="w-5 h-5 mr-1" />
            Geri
          </Button>

          <LocationStatus
            position={position}
            loading={locationLoading}
            error={locationError}
          />

          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTorch}
            aria-label={torchEnabled ? 'Flaşı kapat' : 'Flaşı aç'}
            className="text-white bg-black/30 backdrop-blur-sm rounded-full px-4"
            disabled={scanState !== 'scanning'}
          >
            {torchEnabled ? (
              <FlashlightOff className="w-5 h-5" />
            ) : (
              <Flashlight className="w-5 h-5" />
            )}
          </Button>
        </div>
      </motion.div>

      {/* Camera View */}
      {scanState === 'scanning' && (
        <div className="absolute inset-0">
          <Scanner
            onScan={onScan}
            sound={false}
            constraints={{
              facingMode: 'environment',
            }}
            components={{
              finder: false,
            }}
            styles={{
              container: {
                width: '100%',
                height: '100%',
              },
              video: {
                objectFit: 'cover',
              },
            }}
          />
        </div>
      )}

      {/* Scanner Overlay */}
      <ScannerOverlay isScanning={scanState === 'scanning'} />

      {/* Idle state background */}
      {scanState === 'idle' && (
        <div className="absolute inset-0 bg-gradient-to-br from-mtu-navy-900 to-mtu-navy-950" />
      )}

      {/* Bottom Controls */}
      <div className="absolute bottom-0 left-0 right-0 z-20 p-6 safe-area-inset-bottom">
        <GlassCard variant="default" padding="lg" className="max-w-md mx-auto">
          {scanState === 'idle' && (
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center">
                <QrCode className="w-8 h-8 text-mtu-turquoise-500" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Yoklama Taramas\u0131</h3>
              <p className="text-sm text-mtu-gray-400 mb-4">
                \u00d6\u011fretmenin g\u00f6sterdi\u011fi QR kodu taray\u0131n
              </p>
              <Button
                variant="turquoise"
                size="lg"
                onClick={startScanning}
                className="w-full"
              >
                <Camera className="w-5 h-5 mr-2" />
                Taramay\u0131 Ba\u015flat
              </Button>
            </div>
          )}

          {scanState === 'scanning' && (
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 text-mtu-turquoise-400 mb-2">
                <div className="w-2 h-2 rounded-full bg-mtu-turquoise-400 animate-pulse" />
                <span className="text-sm font-medium">Taran\u0131yor...</span>
              </div>
              <p className="text-xs text-mtu-gray-400 mb-4">
                QR kodu \u00e7er\u00e7eveye hizalay\u0131n
              </p>
              <Button
                variant="outline"
                size="md"
                onClick={() => navigate(-1)}
                className="w-full border-white/20 text-white/80"
              >
                \u0130ptal
              </Button>
            </div>
          )}

          {scanState === 'processing' && (
            <div role="status" aria-live="polite" className="text-center py-4">
              <Loader2 className="w-8 h-8 text-mtu-turquoise-500 animate-spin mx-auto mb-3" />
              <p className="text-white">Yoklama kaydediliyor...</p>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Result Modal */}
      <AnimatePresence>
        {(scanState === 'success' || scanState === 'error') && result && (
          <AttendanceResult
            result={result}
            onClose={resetScanner}
            onGoToDashboard={() => navigate((location.state as { returnTo?: string })?.returnTo || '/student/dashboard')}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
