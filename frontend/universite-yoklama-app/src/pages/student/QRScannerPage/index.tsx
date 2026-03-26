'use client';


import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import type { IDetectedBarcode } from '@yudiel/react-qr-scanner';

const Scanner = lazy(() =>
  import('@yudiel/react-qr-scanner').then(m => ({ default: m.Scanner }))
);
import {
  Camera,
  CameraOff,
  Loader2,
  QrCode,
  CheckCircle2,
  XCircle,
  Scan,
  Shield,
  Wifi,
  MapPin,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { cn } from '@/utils/cn';

import ScannerOverlay from './components/ScannerOverlay';
import LocationStatusCard from './components/LocationStatusCard';
import AttendanceResult from './components/AttendanceResult';

import { useQRScanner } from './hooks/useQRScanner';

type CameraPermission = 'granted' | 'denied' | 'prompt';

export default function QRScannerPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [cameraPermission, setCameraPermission] = useState<CameraPermission>('prompt');

  const {
    scanState,
    result,
    startScanning,
    resetScanner,
    stopScanning,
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

  const onScan = useCallback((detectedCodes: IDetectedBarcode[]) => {
  
    if (scanState !== 'scanning' || detectedCodes.length === 0) return;
    const firstCode = detectedCodes[0];
    if (!firstCode) return;
    const code = firstCode.rawValue;
    if (code) {
      handleScan(code);
    }
  }, [scanState, handleScan]);

  const getLocationBadge = () => {
  
    if (locationLoading) {
      return (
        <Badge variant="secondary" size="sm" className="bg-mtu-turquoise-500/20 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 border-mtu-turquoise-500/30">
          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
          {t('attendance.locationGetting')}
        </Badge>
      );
    }
    if (locationError) {
      return (
        <Badge variant="error" size="sm">
          <XCircle className="w-3 h-3 mr-1" />
          {t('attendance.locationError')}
        </Badge>
      );
    }
    if (locationHasPosition) {
      return (
        <Badge variant={locationIsValid ? 'success' : 'warning'} size="sm">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          {locationIsValid ? t('attendance.locationReady') : t('attendance.lowAccuracy')}
        </Badge>
      );
    }
    return (
      <Badge variant="warning" size="sm">
        <MapPin className="w-3 h-3 mr-1" />
        {t('attendance.locationWaiting')}
      </Badge>
    );
  };

  /* ─── Camera Denied ─── */
  if (cameraPermission === 'denied') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-mtu-navy-50 via-white to-mtu-turquoise-50 dark:from-mtu-navy-900 dark:via-mtu-navy-950 dark:to-mtu-navy-900 flex items-center justify-center p-4">
        {/* Background blobs */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-1/4 -right-1/4 w-1/2 h-1/2 rounded-full bg-mtu-orange-500/10 blur-3xl" />
          <div className="absolute -bottom-1/4 -left-1/4 w-1/2 h-1/2 rounded-full bg-mtu-navy-400/10 blur-3xl" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 max-w-md w-full"
        >
          <GlassCard variant="gradient" padding="lg" className="text-center ring-2 ring-mtu-orange-500/20">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-mtu-orange-500/15 dark:bg-mtu-orange-500/20 flex items-center justify-center ring-2 ring-mtu-orange-500/20"
            >
              <CameraOff className="w-10 h-10 text-mtu-orange-500 dark:text-mtu-orange-400" />
            </motion.div>
            <h2 className="text-2xl font-bold text-mtu-navy-900 dark:text-white mb-3">{t('attendance.cameraPermissionTitle')}</h2>
            <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-6 text-sm leading-relaxed">
              {t('attendance.cameraPermissionDesc')}
            </p>
            <div className="flex flex-col gap-3">
              <Button variant="turquoise" size="lg" onClick={() => globalThis.location.reload()} className="w-full">
                <Camera className="w-5 h-5 mr-2" />
                {t('attendance.retryCamera')}
              </Button>
              <Button variant="ghost" size="md" onClick={() => navigate('/student/dashboard')} className="text-mtu-gray-500 hover:text-mtu-navy-700 dark:hover:text-white">
                {t('attendance.goHome')}
              </Button>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    );
  }

  /* ─── Main Layout ─── */
  return (
    <div className="min-h-screen bg-gradient-to-br from-mtu-navy-50 via-white to-mtu-turquoise-50/80 dark:from-mtu-navy-900 dark:via-mtu-navy-950 dark:to-mtu-navy-900">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute -top-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-mtu-turquoise-500/12 dark:bg-mtu-turquoise-500/6 blur-[80px]"
          animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -bottom-1/4 -left-1/4 w-[55%] h-[55%] rounded-full bg-mtu-gold-500/10 dark:bg-mtu-gold-500/5 blur-[80px]"
          animate={{ x: [0, -20, 0], y: [0, 25, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="absolute top-1/3 left-1/4 w-[30%] h-[30%] rounded-full bg-mtu-navy-400/8 dark:bg-mtu-navy-400/4 blur-[60px]" />
        {/* Dot pattern */}
        <div
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.02]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="sticky top-0 z-30 bg-white/70 dark:bg-mtu-navy-900/70 backdrop-blur-xl border-b border-mtu-gray-200/60 dark:border-white/5"
      >
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-mtu-turquoise-500 to-mtu-turquoise-600 flex items-center justify-center shadow-lg shadow-mtu-turquoise-500/25">
                <Scan className="w-4.5 h-4.5 text-white" />
              </div>
              <div>
                <h1 className="text-base font-bold text-mtu-navy-900 dark:text-white leading-tight">
                  {t('attendance.scanQRTitle')}
                </h1>
                <p className="text-[11px] text-mtu-gray-500 dark:text-mtu-gray-400 leading-tight">
                  {t('attendance.scanQRSubtitle')}
                </p>
              </div>
            </div>

            {getLocationBadge()}
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="relative z-10 max-w-2xl mx-auto px-4 py-5 space-y-5">
        {/* Location Status Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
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
          transition={{ delay: 0.2 }}
        >
          <div className={cn(
            'relative overflow-hidden rounded-2xl max-w-md mx-auto transition-all duration-500',
            'ring-1 ring-mtu-gray-200/60 dark:ring-white/10',
            scanState === 'scanning' && 'ring-2 ring-mtu-turquoise-500/40 shadow-xl shadow-mtu-turquoise-500/10',
            scanState === 'processing' && 'ring-2 ring-mtu-gold-500/40 shadow-xl shadow-mtu-gold-500/10',
          )}>
            {/* Aspect ratio container */}
            <div className="relative aspect-square bg-mtu-gray-100 dark:bg-mtu-navy-800/80">
              <AnimatePresence mode="wait">
                {/* ─── Scanning State ─── */}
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
                          <div className="text-center">
                            <Loader2 className="w-8 h-8 text-mtu-turquoise-500 animate-spin mx-auto mb-2" />
                            <p className="text-xs text-mtu-gray-500">{t('attendance.cameraStarting')}</p>
                          </div>
                        </div>
                      }
                    >
                      <Scanner
                        onScan={onScan}
                        onError={(error) => {
  
                          console.error('[Scanner Error]:', error);
                        }}
                        formats={['qr_code']}
                        scanDelay={50}
                        sound={false}
                        constraints={{ facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }}
                        components={{ finder: false }}
                        styles={{
                          container: { width: '100%', height: '100%' },
                          video: { objectFit: 'cover' },
                        }}
                      />
                    </Suspense>
                    <ScannerOverlay isScanning={true} />
                  </motion.div>
                )}

                {/* ─── Idle State ─── */}
                {scanState === 'idle' && (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex flex-col items-center justify-center p-8"
                  >
                    {/* Decorative background inside idle */}
                    <div className="absolute inset-0 bg-gradient-to-br from-mtu-turquoise-50/80 via-white/50 to-mtu-gold-50/60 dark:from-mtu-navy-800/90 dark:via-mtu-navy-900/60 dark:to-mtu-turquoise-900/20" />
                    <div className="absolute inset-0 overflow-hidden">
                      <div className="absolute top-1/4 -right-8 w-32 h-32 rounded-full bg-mtu-turquoise-400/10 blur-2xl" />
                      <div className="absolute bottom-1/4 -left-8 w-28 h-28 rounded-full bg-mtu-gold-400/10 blur-2xl" />
                    </div>

                    <div className="relative z-10 flex flex-col items-center">
                      {/* Animated QR icon */}
                      <motion.div
                        className={cn(
                          'w-28 h-28 rounded-3xl flex items-center justify-center mb-6 transition-all duration-500',
                          canStartScanning
                            ? 'bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-200/60 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-600/10 ring-2 ring-mtu-turquoise-500/20'
                            : 'bg-mtu-gray-200/80 dark:bg-mtu-gray-600/20 ring-2 ring-mtu-gray-300/30 dark:ring-mtu-gray-600/20'
                        )}
                        animate={canStartScanning ? {
                          scale: [1, 1.04, 1],
                          boxShadow: [
                            '0 0 0 0 rgba(18, 167, 205, 0)',
                            '0 0 20px 8px rgba(18, 167, 205, 0.12)',
                            '0 0 0 0 rgba(18, 167, 205, 0)',
                          ],
                        } : {}}
                        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                      >
                        <QrCode
                          className={cn(
                            'w-14 h-14 transition-colors duration-500',
                            canStartScanning
                              ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
                              : 'text-mtu-gray-400 dark:text-mtu-gray-500'
                          )}
                        />
                      </motion.div>

                      <h3 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2 text-center">
                        {canStartScanning
                          ? t('attendance.readyToScan')
                          : locationLoading
                            ? t('attendance.gettingLocation')
                            : t('attendance.locationRequired')
                        }
                      </h3>
                      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 text-center max-w-[260px] leading-relaxed">
                        {canStartScanning
                          ? t('attendance.readyToScanDesc')
                          : locationLoading
                            ? t('attendance.gettingLocationDesc')
                            : t('attendance.locationRequiredDesc')
                        }
                      </p>

                      {/* Feature pills */}
                      {canStartScanning && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3 }}
                          className="flex items-center gap-2 mt-5"
                        >
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/10 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 text-xs font-medium">
                            <MapPin className="w-3 h-3" />
                            GPS
                          </span>
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-mtu-navy-100/60 dark:bg-mtu-navy-500/10 text-mtu-navy-600 dark:text-mtu-navy-300 text-xs font-medium">
                            <Camera className="w-3 h-3" />
                            {t('attendance.camera')}
                          </span>
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-mtu-gold-100/60 dark:bg-mtu-gold-500/10 text-mtu-gold-600 dark:text-mtu-gold-400 text-xs font-medium">
                            <Shield className="w-3 h-3" />
                            {t('attendance.safe')}
                          </span>
                        </motion.div>
                      )}

                      {!canStartScanning && !locationLoading && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-5 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/60 dark:border-mtu-orange-500/20"
                        >
                          <XCircle className="w-4 h-4 text-mtu-orange-500 shrink-0" />
                          <span className="text-mtu-orange-700 dark:text-mtu-orange-300 text-xs">
                            {t('attendance.locationDenied')}
                          </span>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* ─── Processing State ─── */}
                {scanState === 'processing' && (
                  <motion.div
                    key="processing"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 dark:bg-mtu-navy-900/90 backdrop-blur-md"
                  >
                    {/* Pulsing ring */}
                    <div className="relative mb-6">
                      <motion.div
                        className="absolute inset-0 rounded-full bg-mtu-turquoise-500/20"
                        animate={{ scale: [1, 1.6, 1.6], opacity: [0.6, 0, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                        style={{ width: 64, height: 64, top: -8, left: -8 }}
                      />
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
                      >
                        <Loader2 className="w-12 h-12 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                      </motion.div>
                    </div>
                    <p className="text-mtu-navy-900 dark:text-white font-semibold text-lg">{t('attendance.recordingAttendance')}</p>
                    <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm mt-1">{t('attendance.pleaseWait')}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* Bottom Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <AnimatePresence mode="wait">
            {/* ─── Idle Controls ─── */}
            {scanState === 'idle' && (
              <motion.div
                key="idle-controls"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <button
                  onClick={startScanning}
                  disabled={!canStartScanning}
                  className={cn(
                    'relative w-full py-4 rounded-2xl font-semibold text-base transition-all duration-300 overflow-hidden',
                    canStartScanning
                      ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-xl shadow-mtu-turquoise-500/30 hover:shadow-2xl hover:shadow-mtu-turquoise-500/40 hover:scale-[1.01] active:scale-[0.99]'
                      : 'bg-mtu-gray-200 dark:bg-mtu-navy-700/50 text-mtu-gray-400 dark:text-mtu-gray-500 cursor-not-allowed'
                  )}
                >
                  {/* Shimmer effect */}
                  {canStartScanning && (
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                      animate={{ x: ['-100%', '200%'] }}
                      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', repeatDelay: 2 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <Camera className="w-5 h-5" />
                    {t('attendance.startScan')}
                  </span>
                </button>

                {!canStartScanning && (
                  <p className="text-center text-mtu-gray-400 dark:text-mtu-gray-500 text-xs">
                    {locationLoading
                      ? t('attendance.locationGettingShort')
                      : t('attendance.locationValidating')
                    }
                  </p>
                )}
              </motion.div>
            )}

            {/* ─── Scanning Controls ─── */}
            {scanState === 'scanning' && (
              <motion.div
                key="scanning-controls"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <GlassCard variant="gradient" padding="md" className="ring-1 ring-mtu-turquoise-500/20">
                  <div className="flex items-center justify-center gap-2.5 mb-3">
                    <motion.div
                      className="w-2.5 h-2.5 rounded-full bg-mtu-turquoise-500"
                      animate={{ opacity: [1, 0.3, 1], scale: [1, 0.8, 1] }}
                      transition={{ duration: 1.2, repeat: Infinity }}
                    />
                    <span className="text-sm font-semibold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                      {t('attendance.activeScan')}
                    </span>
                    <motion.div
                      className="flex gap-0.5"
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <Wifi className="w-3.5 h-3.5 text-mtu-turquoise-500/60" />
                    </motion.div>
                  </div>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 text-center mb-4">
                    {t('attendance.alignQR')}
                  </p>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={stopScanning}
                    className="w-full border-mtu-gray-300 dark:border-white/15 text-mtu-navy-700 dark:text-white/80 hover:bg-mtu-navy-50/50 dark:hover:bg-white/8"
                  >
                    {t('common.cancel')}
                  </Button>
                </GlassCard>
              </motion.div>
            )}

            {/* ─── Processing Controls ─── */}
            {scanState === 'processing' && (
              <motion.div
                key="processing-controls"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                role="status"
                aria-live="polite"
              >
                <GlassCard variant="gradient" padding="md" className="ring-1 ring-mtu-gold-500/20">
                  <div className="flex items-center justify-center gap-3 py-2">
                    <Loader2 className="w-5 h-5 text-mtu-turquoise-500 animate-spin" />
                    <div>
                      <p className="text-mtu-navy-900 dark:text-white font-medium text-sm">{t('attendance.recordingAttendance')}...</p>
                      <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-xs">{t('attendance.recordingAttendanceDesc')}</p>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Info Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex items-center justify-center gap-4 text-[11px] text-mtu-gray-400 dark:text-mtu-gray-500 pb-6"
        >
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {t('attendance.locationAutoSent')}
          </span>
          <span className="w-1 h-1 rounded-full bg-mtu-gray-300 dark:bg-mtu-gray-600" />
          <span className="flex items-center gap-1">
            <Shield className="w-3 h-3" />
            {t('attendance.secureConnection')}
          </span>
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
