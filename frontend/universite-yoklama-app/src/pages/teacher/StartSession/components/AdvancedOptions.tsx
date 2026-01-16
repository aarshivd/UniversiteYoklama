'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, MapPin, RefreshCw, ChevronDown, ChevronUp, Info } from 'lucide-react';

interface AdvancedOptionsProps {
  locationRequired: boolean;
  onLocationRequiredChange: (value: boolean) => void;
  maxDistance: number;
  onMaxDistanceChange: (value: number) => void;
  qrRefreshInterval: number;
  onQrRefreshIntervalChange: (value: number) => void;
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
}: AdvancedOptionsProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-xl border border-white/10 overflow-hidden">
      {/* Toggle button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Settings className="w-5 h-5 text-mtu-gray-400" />
          <span className="font-medium text-white">Gelişmiş Ayarlar</span>
        </div>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-mtu-gray-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-mtu-gray-400" />
        )}
      </button>

      {/* Expandable content */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-4 pt-0 space-y-6 border-t border-white/10">
              {/* Location required toggle */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-mtu-gray-400" />
                    <span className="text-sm font-medium text-mtu-gray-300">
                      Konum Doğrulama
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLocationRequiredChange(!locationRequired)}
                    className={`
                      relative w-12 h-6 rounded-full transition-colors
                      ${locationRequired ? 'bg-mtu-turquoise-500' : 'bg-white/20'}
                    `}
                  >
                    <div
                      className={`
                        absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform
                        ${locationRequired ? 'left-7' : 'left-1'}
                      `}
                    />
                  </button>
                </div>
                <p className="text-xs text-mtu-gray-500">
                  Öğrencilerin derslik yakınında olması zorunluluğu
                </p>
              </div>

              {/* Max distance (only if location required) */}
              <AnimatePresence>
                {locationRequired && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-mtu-gray-300">
                        Maksimum Mesafe
                      </span>
                      <span className="text-sm font-bold text-mtu-turquoise-400">
                        {maxDistance}m
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {distancePresets.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => onMaxDistanceChange(preset.value)}
                          className={`
                            px-3 py-1.5 rounded-lg text-sm font-medium transition-all
                            ${maxDistance === preset.value
                              ? 'bg-mtu-turquoise-500 text-white'
                              : 'bg-white/5 text-mtu-gray-400 hover:bg-white/10 border border-white/10'
                            }
                          `}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                      <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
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
                    <RefreshCw className="w-4 h-4 text-mtu-gray-400" />
                    <span className="text-sm font-medium text-mtu-gray-300">
                      QR Yenileme Sıklığı
                    </span>
                  </div>
                  <span className="text-sm font-bold text-mtu-turquoise-400">
                    {qrRefreshInterval}sn
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {refreshPresets.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => onQrRefreshIntervalChange(preset.value)}
                      className={`
                        px-3 py-1.5 rounded-lg text-sm font-medium transition-all
                        ${qrRefreshInterval === preset.value
                          ? 'bg-mtu-turquoise-500 text-white'
                          : 'bg-white/5 text-mtu-gray-400 hover:bg-white/10 border border-white/10'
                        }
                      `}
                    >
                      {preset.label}
                    </button>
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
