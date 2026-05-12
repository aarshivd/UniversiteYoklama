import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, Clock, MapPin, X, Play } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { cn } from '@/utils/cn';
import type { UpcomingSession } from '@/types/attendance.types';

interface Props {
  open: boolean;
  selectedSessions: UpcomingSession[];
  isLoading?: boolean;
  onConfirm: (durationMinutes: number) => void;
  onClose: () => void;
}

export default function BlockSelectionModal({
  open,
  selectedSessions,
  isLoading,
  onConfirm,
  onClose,
}: Props) {
  const sorted = useMemo(
    () => [...selectedSessions].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [selectedSessions]
  );

  const totalMinutes = useMemo(() => {
    return sorted.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
  }, [sorted]);

  const [duration, setDuration] = useState(totalMinutes || 90);

  useEffect(() => {
    setDuration(totalMinutes || 90);
  }, [totalMinutes]);

  const firstSession = sorted[0];
  const lastSession = sorted[sorted.length - 1];

  const hasGap = useMemo(() => {
    for (let i = 0; i < sorted.length - 1; i++) {
      if (sorted[i]!.endTime !== sorted[i + 1]!.startTime) return true;
    }
    return false;
  }, [sorted]);

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-lg"
          onClick={(e) => e.stopPropagation()}
        >
          <GlassCard variant="light" padding="lg" className="relative">
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-lg hover:bg-mtu-navy-50 dark:hover:bg-white/10 transition-colors"
              aria-label="Kapat"
            >
              <X className="w-5 h-5 text-mtu-gray-500 dark:text-mtu-gray-400" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 shadow-lg shadow-mtu-turquoise-500/20">
                <Layers className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-mtu-navy-900 dark:text-white">
                  Blok Yoklama Başlat
                </h2>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                  {sorted.length} oturum birleştirilecek
                </p>
              </div>
            </div>

            {firstSession && (
              <div className="mb-4 p-3 rounded-xl bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-100 dark:border-mtu-turquoise-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline" size="xs">{firstSession.courseCode}</Badge>
                  <span className="text-sm font-semibold text-mtu-navy-900 dark:text-white truncate">
                    {firstSession.courseName}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" />
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                      {firstSession.startTime} – {lastSession?.endTime}
                    </span>
                  </span>
                  {firstSession.classroomName && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                      <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                        {firstSession.classroomName}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2 mb-5">
              {sorted.map((s, idx) => (
                <div
                  key={s.sessionTemplateId}
                  className="flex items-center gap-3 p-2.5 rounded-lg bg-white/40 dark:bg-white/5 border border-mtu-navy-100/50 dark:border-white/10"
                >
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white text-xs font-bold">
                    {idx + 1}
                  </div>
                  <div className="flex-1 text-sm text-mtu-navy-800 dark:text-mtu-gray-200">
                    {s.startTime} – {s.endTime}
                  </div>
                  <Badge variant="outline" size="xs">
                    {s.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                  </Badge>
                </div>
              ))}
            </div>

            {hasGap && (
              <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40">
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  ⚠️ Seçilen oturumlar arasında boşluk var. Backend bu durumu reddedebilir.
                </p>
              </div>
            )}

            <div className="mb-5">
              <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-300 mb-2">
                Yoklama Süresi (dakika)
              </label>
              <input
                type="number"
                min={5}
                max={480}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-mtu-navy-200 dark:border-mtu-navy-700 bg-white/60 dark:bg-mtu-navy-900/40 text-mtu-navy-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500"
              />
              <p className="mt-1.5 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                Önerilen: {totalMinutes} dakika ({Math.round((totalMinutes / 60) * 10) / 10} saat)
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button variant="ghost" size="md" onClick={onClose} disabled={isLoading}>
                İptal
              </Button>
              <Button
                variant="turquoise"
                size="md"
                glow
                disabled={isLoading || duration < 5 || duration > 480}
                onClick={() => onConfirm(duration)}
              >
                <Play className={cn('w-4 h-4', isLoading && 'animate-pulse')} />
                {isLoading ? 'Başlatılıyor...' : `${sorted.length} Oturum İçin Başlat`}
              </Button>
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

