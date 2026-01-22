'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, MapPin, RefreshCw, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { Switch } from '@/components/atoms/Switch';
import { Button } from '@/components/atoms/Button';

interface AdvancedOptionsProps {
  readonly locationRequired: boolean;
  readonly onLocationRequiredChange: (value: boolean) => void;
  readonly maxDistance: number;
  readonly onMaxDistanceChange: (value: number) => void;
  readonly qrRefreshInterval: number;
  readonly onQrRefreshIntervalChange: (value: number) => void;
  readonly reducedMotion?: boolean;
}

const distancePresets = [
  { label: '25m', value: 25 },
  { label: '50m', value: 50 },
  { label: '100m', value: 100 },
  { label: '200m', value: 200 },
  { label: '500m', value: 500 },
];

const refreshPresets = [
  { label: '30sn', value: 30 },
  { label: '60sn', value: 60 },
  { label: '120sn', value: 120 },
  { label: '180sn', value: 180 },
  { label: '300sn', value: 300 },
];

export default function AdvancedOptions({
  locationRequired,
  onLocationRequiredChange,
  maxDistance,
  onMaxDistanceChange,
  qrRefreshInterval,
  onQrRefreshIntervalChange,
  reducedMotion = false,
}: Readonly<AdvancedOptionsProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = 'advanced-options-content';

  // Handler for Switch component
  const handleLocationChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onLocationRequiredChange(e.target.checked);
    },
    [onLocationRequiredChange]
  );

  return (
    <div className="rounded-xl border border-white/10 overflow-hidden">
      {/* Toggle button */}
      <Button
        type="button"
        variant="ghost"
        fullWidth
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen ? 'true' : 'false'}
        aria-controls={contentId}
        leftIcon={Settings}
        rightIcon={isOpen ? ChevronUp : ChevronDown}
        className="justify-between p-4 rounded-none hover:bg-white/5 text-white dark:text-white dark:hover:bg-white/5"
      >
        Gelişmiş Ayarlar
      </Button>

      {/* Expandable content */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={contentId}
            initial={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reducedMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-4 pt-0 space-y-6 border-t border-white/10">
              {/* Location required toggle */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-mtu-gray-400" aria-hidden="true" />
                    <span className="text-sm font-medium text-mtu-gray-300">
                      Konum Doğrulama
                    </span>
                  </div>
                  <Switch
                    checked={locationRequired}
                    onChange={handleLocationChange}
                    variant="glass"
                    size="md"
                    animated={!reducedMotion}
                  />
                </div>
                <p className="text-xs text-mtu-gray-500">
                  Öğrencilerin derslik yakınında olması zorunluluğu
                </p>
              </div>

              {/* Max distance (only if location required) */}
              <AnimatePresence>
                {locationRequired && (
                  <motion.div
                    initial={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={reducedMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                    exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={reducedMotion ? { duration: 0 } : undefined}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-mtu-gray-300">
                        Maksimum Mesafe
                      </span>
                      <span className="text-sm font-bold text-mtu-turquoise-400" aria-live="polite">
                        {maxDistance}m
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2" role="group" aria-label="Mesafe seçenekleri">
                      {distancePresets.map((preset) => (
                        <Button
                          key={preset.value}
                          type="button"
                          variant={maxDistance === preset.value ? 'turquoise' : 'glass'}
                          size="xs"
                          onClick={() => onMaxDistanceChange(preset.value)}
                          aria-pressed={maxDistance === preset.value ? 'true' : 'false'}
                        >
                          {preset.label}
                        </Button>
                      ))}
                    </div>

                    <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                      <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="text-xs text-blue-300">
                        Öğrenciler derslikten {maxDistance} metre yarıçap içinde olmalıdır.
                        Geniş amfilerde veya spor salonlarında daha yüksek değer kullanabilirsiniz.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* QR Refresh interval */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-mtu-gray-400" aria-hidden="true" />
                    <span className="text-sm font-medium text-mtu-gray-300">
                      QR Yenileme Sıklığı
                    </span>
                  </div>
                  <span className="text-sm font-bold text-mtu-turquoise-400" aria-live="polite">
                    {qrRefreshInterval}sn
                  </span>
                </div>

                <div className="flex flex-wrap gap-2" role="group" aria-label="QR yenileme seçenekleri">
                  {refreshPresets.map((preset) => (
                    <Button
                      key={preset.value}
                      type="button"
                      variant={qrRefreshInterval === preset.value ? 'turquoise' : 'glass'}
                      size="xs"
                      onClick={() => onQrRefreshIntervalChange(preset.value)}
                      aria-pressed={qrRefreshInterval === preset.value ? 'true' : 'false'}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>

                <p className="text-xs text-mtu-gray-500">
                  QR kod belirtilen süre aralıklarında otomatik yenilenir. Daha kısa süre daha güvenli ancak daha hızlı tarama gerektirir.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
