'use client';

import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import type { IDetectedBarcode } from '@yudiel/react-qr-scanner';

// Lazy load Scanner component for better initial page load
const Scanner = lazy(() =>
  import('@yudiel/react-qr-scanner').then(m => ({ default: m.Scanner }))
);
import {
  Camera,
  CameraOff,
  Flashlight,
  FlashlightOff,
  Loader2,
  QrCode,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { cn } from '@/utils/cn';

// Local components
import ScannerOverlay from './components/ScannerOverlay';
import LocationStatusCard from './components/LocationStatusCard';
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
    stopScanning,
    toggleTorch,
    handleScan,
    position,
    locationLoading,
    locationError,
    locationIsValid,
    locationHasPosition,
    locationRefreshing,
    locationLastUpdated,
    canStartScanning,
    getCurrentPosition,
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

  // Get header location badge
  const getLocationBadge = () => {
    if (locationLoading) {
      return (
        <Badge variant="secondary" size="sm" className="bg-mtu-turquoise-500/20 text-mtu-turquoise-500 dark:text-mtu-turquoise-400">
          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
          Konum alınıyor
        </Badge>
      );
    }
    if (locationError) {
      return (
        <Badge variant="error" size="sm">
          <XCircle className="w-3 h-3 mr-1" />
          Konum hatası
        </Badge>
      );
    }
    if (locationHasPosition) {
      // Location is available - show success badge
      // Accuracy info is shown separately in LocationStatusCard
      return (
        <Badge variant={locationIsValid ? 'success' : 'warning'} size="sm">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          {locationIsValid ? 'Konum hazır' : 'Düşük hassasiyet'}
        </Badge>
      );
    }
    return (
      <Badge variant="warning" size="sm">
        <AlertTriangle className="w-3 h-3 mr-1" />
        Konum bekleniyor
      </Badge>
    );
  };

  // Camera permission denied view
  if (cameraPermission === 'denied') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-mtu-gray-50 to-mtu-gray-100 dark:from-mtu-navy-900 dark:to-mtu-navy-950 flex items-center justify-center p-4">
        <GlassCard variant="light" padding="lg" className="max-w-md w-full text-center dark:bg-mtu-navy-800/60">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center"
          >
            <CameraOff className="w-10 h-10 text-red-500" />
          </motion.div>
          <h2 className="text-2xl font-bold text-mtu-navy-900 dark:text-white mb-3">Kamera İzni Gerekli</h2>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-6">
            QR kod taramak için kamera erişimine izin vermeniz gerekmektedir.
            Tarayıcı ayarlarından kamera iznini açın.
          </p>
          <div className="flex flex-col gap-3">
            <Button variant="turquoise" onClick={() => globalThis.location.reload()}>
              Tekrar Dene
            </Button>
            <Button variant="ghost" onClick={() => navigate('/student/dashboard')}>
              Ana Sayfaya Dön
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-mtu-gray-50 via-white to-mtu-gray-100 dark:from-mtu-navy-900 dark:via-mtu-navy-950 dark:to-mtu-navy-900">
      {/* Static Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 -right-1/4 w-1/2 h-1/2 rounded-full bg-mtu-turquoise-500/10 dark:bg-mtu-turquoise-500/5 blur-3xl" />
        <div className="absolute -bottom-1/4 -left-1/4 w-1/2 h-1/2 rounded-full bg-mtu-gold-500/10 dark:bg-mtu-gold-500/5 blur-3xl" />
      </div>

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="sticky top-0 z-30 bg-white/80 dark:bg-mtu-navy-900/80 backdrop-blur-lg border-b border-mtu-gray-200 dark:border-white/5"
      >
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Page Title in Header */}
            <h1 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
              QR Yoklama
            </h1>

            {getLocationBadge()}

            {/* Flash Button - Always usable */}
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleTorch}
              aria-label={torchEnabled ? 'Flaşı kapat' : 'Flaşı aç'}
              className={cn(
                'text-mtu-navy-700 dark:text-white hover:bg-mtu-navy-50/50 dark:hover:bg-white/8',
                torchEnabled && 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
              )}
            >
              {torchEnabled ? (
                <FlashlightOff className="w-5 h-5" />
              ) : (
                <Flashlight className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="relative z-10 max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Page Title */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-center"
        >
          <h2 className="text-2xl font-bold text-mtu-navy-900 dark:text-white mb-1">QR Kod Yoklama</h2>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400 text-sm">
            Öğretmenin gösterdiği QR kodu tarayarak yoklamanızı alın
          </p>
        </motion.div>

        {/* Location Status Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <LocationStatusCard
            position={position}
            loading={locationLoading}
            isRefreshing={locationRefreshing}
            isValid={locationIsValid}
            hasPosition={locationHasPosition}
            error={locationError}
            lastUpdated={locationLastUpdated}
            onManualRefresh={getCurrentPosition}
          />
        </motion.div>

        {/* Scanner Area */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <GlassCard
            variant="light"
            padding="none"
            className="relative overflow-hidden aspect-square max-w-md mx-auto dark:bg-mtu-navy-800/80"
          >
            {/* Camera View */}
            <AnimatePresence mode="wait">
              {scanState === 'scanning' && (
                <motion.div
                  key="scanner"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0"
                >
                  <Suspense
                    fallback={
                      <div className="flex items-center justify-center h-full bg-mtu-gray-100 dark:bg-mtu-navy-800">
                        <Loader2 className="w-8 h-8 text-mtu-turquoise-500 animate-spin" />
                      </div>
                    }
                  >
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
                  </Suspense>
                  <ScannerOverlay isScanning={true} />
                </motion.div>
              )}

              {scanState === 'idle' && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-mtu-gray-50 dark:bg-transparent"
                >
                  <motion.div
                    className={cn(
                      'w-24 h-24 rounded-2xl flex items-center justify-center mb-6 transition-colors',
                      canStartScanning
                        ? 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20'
                        : 'bg-mtu-gray-200 dark:bg-mtu-gray-500/20'
                    )}
                    animate={canStartScanning ? {
                      scale: [1, 1.05, 1],
                      boxShadow: [
                        '0 0 0 0 rgba(18, 167, 205, 0)',
                        '0 0 0 10px rgba(18, 167, 205, 0.1)',
                        '0 0 0 0 rgba(18, 167, 205, 0)',
                      ],
                    } : {}}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <QrCode
                      className={cn(
                        'w-12 h-12 transition-colors',
                        canStartScanning
                          ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
                          : 'text-mtu-gray-400 dark:text-mtu-gray-500'
                      )}
                    />
                  </motion.div>

                  <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2 text-center">
                    {canStartScanning
                      ? 'Taramaya Hazır'
                      : locationLoading
                        ? 'Konum Alınıyor...'
                        : 'Konum Gerekli'
                    }
                  </h3>
                  <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 text-center max-w-xs">
                    {canStartScanning
                      ? 'Aşağıdaki butona tıklayarak QR kod taramasını başlatın'
                      : locationLoading
                        ? 'Konum bilgisi alınıyor, lütfen bekleyin...'
                        : 'QR tarama için konum erişimi gereklidir'
                    }
                  </p>

                  {!canStartScanning && !locationLoading && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 flex items-center gap-2 text-red-500 dark:text-red-400 text-sm"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Konum alınamadı. Tarayıcı ayarlarını kontrol edin.</span>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {scanState === 'processing' && (
                <motion.div
                  key="processing"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 dark:bg-mtu-navy-900/80 backdrop-blur-sm"
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  >
                    <Loader2 className="w-12 h-12 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                  </motion.div>
                  <p className="text-mtu-navy-900 dark:text-white mt-4 font-medium">Yoklama kaydediliyor...</p>
                  <p className="text-mtu-gray-600 dark:text-mtu-gray-400 text-sm mt-1">Lütfen bekleyin</p>
                </motion.div>
              )}
            </AnimatePresence>
          </GlassCard>
        </motion.div>

        {/* Bottom Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <GlassCard variant="light" padding="lg" className="dark:bg-mtu-navy-800/60">
            <AnimatePresence mode="wait">
              {scanState === 'idle' && (
                <motion.div
                  key="idle-controls"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <Button
                    variant="turquoise"
                    size="lg"
                    onClick={startScanning}
                    disabled={!canStartScanning}
                    className="w-full"
                  >
                    <Camera className="w-5 h-5 mr-2" />
                    Taramayı Başlat
                  </Button>

                  {!canStartScanning && (
                    <p className="text-center text-mtu-gray-500 dark:text-mtu-gray-500 text-sm">
                      {locationLoading
                        ? 'Konum alınıyor...'
                        : 'Konum doğrulandığında tarama aktif olacak'
                      }
                    </p>
                  )}
                </motion.div>
              )}

              {scanState === 'scanning' && (
                <motion.div
                  key="scanning-controls"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-center"
                >
                  <div className="flex items-center justify-center gap-2 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 mb-3">
                    <motion.div
                      className="w-2 h-2 rounded-full bg-mtu-turquoise-500 dark:bg-mtu-turquoise-400"
                      animate={{ opacity: [1, 0.3, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                    <span className="text-sm font-medium">Taranıyor...</span>
                  </div>
                  <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 mb-4">
                    QR kodu çerçevenin içine hizalayın
                  </p>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={stopScanning}
                    className="w-full border-mtu-gray-300 dark:border-white/20 text-mtu-navy-700 dark:text-white/80 hover:bg-mtu-navy-50/50 dark:hover:bg-white/8"
                  >
                    İptal
                  </Button>
                </motion.div>
              )}

              {scanState === 'processing' && (
                <motion.div
                  key="processing-controls"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-center py-2"
                  role="status"
                  aria-live="polite"
                >
                  <Loader2 className="w-8 h-8 text-mtu-turquoise-500 animate-spin mx-auto mb-3" />
                  <p className="text-mtu-navy-900 dark:text-white font-medium">Yoklama kaydediliyor...</p>
                  <p className="text-mtu-gray-600 dark:text-mtu-gray-400 text-sm mt-1">
                    Bu işlem birkaç saniye sürebilir
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </GlassCard>
        </motion.div>

        {/* Info Text */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center text-xs text-mtu-gray-500 pb-6"
        >
          <p>Konum bilginiz yoklama kaydı için otomatik olarak gönderilir.</p>
          <p className="mt-1">Sınıf dışındaysanız yoklamanız geçersiz sayılabilir.</p>
        </motion.div>
      </main>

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
