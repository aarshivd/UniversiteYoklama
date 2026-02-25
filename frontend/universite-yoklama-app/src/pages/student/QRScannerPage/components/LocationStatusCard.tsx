'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Loader2,
  Navigation,
  Clock,
  Target,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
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

/**
 * Format coordinates with degree symbol and direction
 */
const formatCoordinate = (value: number, type: 'lat' | 'lng'): string => {
  const direction = type === 'lat'
    ? (value >= 0 ? 'N' : 'S')
    : (value >= 0 ? 'E' : 'W');
  return `${Math.abs(value).toFixed(6)}° ${direction}`;
};

/**
 * Format accuracy with appropriate unit
 */
const formatAccuracy = (meters: number): string => {
  if (meters < 1000) {
    return `±${Math.round(meters)} m`;
  }
  return `±${(meters / 1000).toFixed(1)} km`;
};

/**
 * Get relative time string
 */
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

/**
 * LocationStatusCard - Glass morphism card showing location status
 */
export default function LocationStatusCard({
  position,
  loading,
  isRefreshing,
  isValid: _isValid,
  hasPosition,
  error,
  lastUpdated,
  onManualRefresh,
}: LocationStatusCardProps) {
  // Derive hasPosition from position if not provided
  const locationAvailable = hasPosition ?? (position !== null && !error);
  // Animation variants
  const pulseVariants = {
    initial: { scale: 1, opacity: 1 },
    pulse: {
      scale: [1, 1.02, 1],
      opacity: [1, 0.85, 1],
      transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' as const },
    },
  };

  const badgeVariants = {
    initial: { scale: 0.8, opacity: 0, y: 10 },
    animate: {
      scale: 1,
      opacity: 1,
      y: 0,
      transition: { type: 'spring' as const, stiffness: 300, damping: 20 },
    },
    exit: {
      scale: 0.8,
      opacity: 0,
      y: -10,
      transition: { duration: 0.2 },
    },
  };

  const contentVariants = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  };

  // Determine status type - now based on locationAvailable, not just isValid
  const getStatusType = () => {
    if (loading) return 'loading';
    if (error) return 'error';
    if (isRefreshing) return 'refreshing';
    if (locationAvailable) return 'valid'; // Position available = can scan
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
          statusType === 'valid' && 'ring-2 ring-emerald-500/30 shadow-lg shadow-emerald-500/10',
          statusType === 'invalid' && 'ring-2 ring-amber-500/30 shadow-lg shadow-amber-500/10',
          statusType === 'error' && 'ring-2 ring-red-500/30 shadow-lg shadow-red-500/10',
          (statusType === 'loading' || statusType === 'refreshing') && 'ring-2 ring-mtu-turquoise-500/30'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center transition-colors',
                statusType === 'valid' && 'bg-emerald-500/20',
                statusType === 'invalid' && 'bg-amber-500/20',
                statusType === 'error' && 'bg-red-500/20',
                (statusType === 'loading' || statusType === 'refreshing') && 'bg-mtu-turquoise-500/20'
              )}
            >
              {loading ? (
                <Loader2 className="w-5 h-5 text-mtu-turquoise-400 animate-spin" />
              ) : (
                <MapPin
                  className={cn(
                    'w-5 h-5',
                    statusType === 'valid' && 'text-emerald-400',
                    statusType === 'invalid' && 'text-amber-400',
                    statusType === 'error' && 'text-red-400',
                    statusType === 'refreshing' && 'text-mtu-turquoise-400'
                  )}
                />
              )}
            </div>
            <div>
              <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Konum Durumu</h3>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                Otomatik yenileme: 4 saniyede bir
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onManualRefresh}
            disabled={loading}
            className="text-mtu-gray-600 hover:text-mtu-navy-900 hover:bg-mtu-gray-200 dark:text-white/70 dark:hover:text-white dark:hover:bg-white/10"
          >
            <RefreshCw
              className={cn(
                'w-4 h-4',
                (loading || isRefreshing) && 'animate-spin'
              )}
            />
          </Button>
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
              <Loader2 className="w-8 h-8 text-mtu-turquoise-400 animate-spin mx-auto mb-2" />
              <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">Konum alınıyor...</p>
            </motion.div>
          ) : error && !position ? (
            <motion.div
              key="error"
              variants={contentVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="text-center py-4"
            >
              <XCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
              <p className="text-red-400 text-sm mb-2">Konum alınamadı</p>
              <p className="text-mtu-gray-600 dark:text-mtu-gray-500 text-xs">{error}</p>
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
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-mtu-navy-50/50 dark:bg-white/5 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-mtu-gray-500 dark:text-mtu-gray-400 text-xs mb-1">
                    <Navigation className="w-3 h-3" />
                    Enlem
                  </div>
                  <p className="text-mtu-navy-900 dark:text-white font-mono text-sm">
                    {formatCoordinate(position.latitude, 'lat')}
                  </p>
                </div>
                <div className="bg-mtu-navy-50/50 dark:bg-white/5 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-mtu-gray-500 dark:text-mtu-gray-400 text-xs mb-1">
                    <Navigation className="w-3 h-3 rotate-90" />
                    Boylam
                  </div>
                  <p className="text-mtu-navy-900 dark:text-white font-mono text-sm">
                    {formatCoordinate(position.longitude, 'lng')}
                  </p>
                </div>
              </div>

              {/* Accuracy and Status */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-mtu-gray-500 dark:text-mtu-gray-400" />
                  <span className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">Hassasiyet:</span>
                  <span
                    className={cn(
                      'text-sm font-medium',
                      position.accuracy && position.accuracy <= 50 && 'text-emerald-400',
                      position.accuracy && position.accuracy > 50 && position.accuracy <= 100 && 'text-amber-400',
                      position.accuracy && position.accuracy > 100 && 'text-red-400'
                    )}
                  >
                    {position.accuracy ? formatAccuracy(position.accuracy) : 'Bilinmiyor'}
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={locationAvailable ? 'ready' : 'waiting'}
                    variants={badgeVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <Badge
                      variant={locationAvailable ? 'success' : 'warning'}
                      size="sm"
                      dot
                    >
                      {locationAvailable ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Taramaya Hazır
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3 mr-1" />
                          Konum Bekleniyor
                        </>
                      )}
                    </Badge>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Last Updated */}
              {lastUpdated && (
                <div className="flex items-center gap-2 text-mtu-gray-500 dark:text-mtu-gray-500 text-xs pt-2 border-t border-mtu-gray-200 dark:border-white/5">
                  <Clock className="w-3 h-3" />
                  <span>Son güncelleme: {getRelativeTime(lastUpdated)}</span>
                  {isRefreshing && (
                    <span className="flex items-center gap-1 text-mtu-turquoise-400">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Yenileniyor...
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Decorative gradient overlay when refreshing */}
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
