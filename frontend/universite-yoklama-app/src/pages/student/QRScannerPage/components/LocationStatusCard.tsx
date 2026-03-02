'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  CheckCircle2,
  XCircle,
  Loader2,
  Navigation,
  Clock,
  Target,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { LocationData } from '@/hooks/useGeolocation';

interface LocationStatusCardProps {
  position: LocationData | null;
  loading: boolean;
  isRefreshing: boolean;
  isValid: boolean;
  hasPosition?: boolean;
  error: string | null;
  lastUpdated: Date | null;
  onManualRefresh: () => void;
}

const formatCoordinate = (value: number, type: 'lat' | 'lng'): string => {
  const direction = type === 'lat'
    ? (value >= 0 ? 'N' : 'S')
    : (value >= 0 ? 'E' : 'W');
  return `${Math.abs(value).toFixed(6)}° ${direction}`;
};

const formatAccuracy = (meters: number): string => {
  if (meters < 1000) return `±${Math.round(meters)} m`;
  return `±${(meters / 1000).toFixed(1)} km`;
};

const getRelativeTime = (date: Date): string => {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 5) return 'Şimdi';
  if (diffSec < 60) return `${diffSec} sn önce`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} dk önce`;
  return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
};

/** Accuracy color coding (visual feedback only, no classroom label) */
const getAccuracyColor = (accuracy?: number): string => {
  if (!accuracy) return 'text-mtu-gray-500 dark:text-mtu-gray-400';
  if (accuracy <= 50) return 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400';
  if (accuracy <= 100) return 'text-mtu-gold-600 dark:text-mtu-gold-400';
  return 'text-mtu-orange-600 dark:text-mtu-orange-400';
};

const getAccuracyRing = (accuracy?: number): string => {
  if (!accuracy) return 'ring-2 ring-mtu-navy-300/30';
  if (accuracy <= 50) return 'ring-2 ring-mtu-turquoise-500/40 shadow-lg shadow-mtu-turquoise-500/10';
  if (accuracy <= 100) return 'ring-2 ring-mtu-gold-500/40 shadow-lg shadow-mtu-gold-500/10';
  return 'ring-2 ring-mtu-orange-500/40 shadow-lg shadow-mtu-orange-500/10';
};

export default function LocationStatusCard({
  position,
  loading,
  isRefreshing,
  hasPosition,
  error,
  lastUpdated,
}: Readonly<LocationStatusCardProps>) {
  const locationAvailable = hasPosition ?? (position !== null && !error);

  const pulseVariants = {
    initial: { scale: 1, opacity: 1 },
    pulse: {
      scale: [1, 1.02, 1],
      opacity: [1, 0.85, 1],
      transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' as const },
    },
  };

  const contentVariants = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  };

  const getStatusType = () => {
    if (loading) return 'loading';
    if (error) return 'error';
    if (isRefreshing) return 'refreshing';
    if (locationAvailable) return 'valid';
    return 'invalid';
  };
  const statusType = getStatusType();

  return (
    <motion.div
      variants={pulseVariants}
      initial="initial"
      animate={isRefreshing ? 'pulse' : 'initial'}
    >
      <GlassCard
        variant="gradient"
        padding="md"
        className={cn(
          'relative overflow-hidden transition-all duration-300',
          statusType === 'valid' && getAccuracyRing(position?.accuracy),
          statusType === 'invalid' && 'ring-2 ring-mtu-orange-500/30 shadow-lg shadow-mtu-orange-500/10',
          statusType === 'error' && 'ring-2 ring-mtu-orange-500/30 shadow-lg shadow-mtu-orange-500/10',
          (statusType === 'loading' || statusType === 'refreshing') && 'ring-2 ring-mtu-turquoise-500/30'
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0',
            loading || statusType === 'loading' || statusType === 'refreshing'
              ? 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20'
              : statusType === 'error' || statusType === 'invalid'
                ? 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20'
                : 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20'
          )}>
            {loading ? (
              <Loader2 className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 animate-spin" />
            ) : (
              <MapPin className={cn(
                'w-5 h-5',
                statusType === 'error' || statusType === 'invalid'
                  ? 'text-mtu-orange-500 dark:text-mtu-orange-400'
                  : 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
              )} />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold text-sm">
              {'Konum Durumu'}
            </h3>
            <p className={cn(
              'text-xs font-medium',
              loading ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400' :
              statusType === 'error' ? 'text-mtu-orange-600 dark:text-mtu-orange-400' :
              locationAvailable ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400' :
              'text-mtu-gray-500 dark:text-mtu-gray-400'
            )}>
              {loading ? 'GPS sinyali aranıyor...' : statusType === 'error' ? 'Konum alınamadı' : locationAvailable ? 'Konum alındı' : 'GPS sinyali aranıyor'}
            </p>
          </div>
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          {loading && !position ? (
            <motion.div
              key="loading"
              variants={contentVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="text-center py-4"
            >
              <div className="flex items-center justify-center gap-3">
                <Loader2 className="w-6 h-6 text-mtu-turquoise-400 animate-spin" />
                <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">{'Konum alınıyor...'}</p>
              </div>
            </motion.div>
          ) : error && !position ? (
            <motion.div
              key="error"
              variants={contentVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="p-4 rounded-xl bg-mtu-orange-50/60 dark:bg-mtu-orange-500/10 border border-mtu-orange-200 dark:border-mtu-orange-500/30"
            >
              <div className="flex items-center gap-3">
                <XCircle className="w-5 h-5 text-mtu-orange-500 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-mtu-orange-700 dark:text-mtu-orange-300">{'Konum alınamadı'}</p>
                  <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-500 mt-0.5">{error}</p>
                </div>
              </div>
            </motion.div>
          ) : position ? (
            <motion.div
              key="position"
              variants={contentVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-3"
            >
              {/* Coordinates */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/10 rounded-lg p-3 border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
                  <div className="flex items-center gap-1.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 text-xs mb-1 font-medium">
                    <Navigation className="w-3 h-3" />
                    {'Enlem'}
                  </div>
                  <p className="text-mtu-navy-900 dark:text-white font-mono text-sm font-semibold">
                    {formatCoordinate(position.latitude, 'lat')}
                  </p>
                </div>
                <div className="bg-mtu-gold-50/40 dark:bg-mtu-gold-500/10 rounded-lg p-3 border border-mtu-gold-200/30 dark:border-mtu-gold-500/20">
                  <div className="flex items-center gap-1.5 text-mtu-gold-600 dark:text-mtu-gold-400 text-xs mb-1 font-medium">
                    <Navigation className="w-3 h-3 rotate-90" />
                    {'Boylam'}
                  </div>
                  <p className="text-mtu-navy-900 dark:text-white font-mono text-sm font-semibold">
                    {formatCoordinate(position.longitude, 'lng')}
                  </p>
                </div>
              </div>

              {/* Accuracy + Status Badge */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-mtu-gray-500 dark:text-mtu-gray-400 shrink-0" />
                  <span className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">{'Hassasiyet:'}</span>
                  <span className={cn('text-sm font-semibold', getAccuracyColor(position.accuracy))}>
                    {position.accuracy ? formatAccuracy(position.accuracy) : 'Bilinmiyor'}
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={locationAvailable ? 'ready' : 'waiting'}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  >
                    <Badge
                      variant={locationAvailable ? 'success' : 'warning'}
                      size="sm"
                      dot
                    >
                      {locationAvailable ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          {'Taramaya Hazır'}
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3 mr-1" />
                          {'Konum Bekleniyor'}
                        </>
                      )}
                    </Badge>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Last Updated */}
              {lastUpdated && (
                <div className="flex items-center gap-2 text-mtu-gray-500 dark:text-mtu-gray-500 text-xs pt-2 border-t border-mtu-gray-200/50 dark:border-white/5">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{'Son güncelleme: '}{getRelativeTime(lastUpdated)}</span>
                  {isRefreshing && (
                    <span className="flex items-center gap-1 text-mtu-turquoise-500 dark:text-mtu-turquoise-400">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      {'Yenileniyor...'}
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Decorative gradient overlay */}
        {isRefreshing && (
          <motion.div
            className="absolute inset-0 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-mtu-turquoise-500/5 via-transparent to-mtu-turquoise-500/5 animate-pulse" />
          </motion.div>
        )}
      </GlassCard>
    </motion.div>
  );
}
