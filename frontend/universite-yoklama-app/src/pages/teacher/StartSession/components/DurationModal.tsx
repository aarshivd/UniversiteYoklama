'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Loader2, Zap, SlidersHorizontal, MapPin, Timer } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { UpcomingSession } from '@/types/attendance.types';
import { sessionTypeConfig } from '../types';

interface DurationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (durationMinutes: number) => void;
  session: UpcomingSession | null;
  isStarting: boolean;
}

type DurationType = 'lesson' | 'preset' | 'custom';

const PRESET_DURATIONS = [5, 10, 15, 20, 30, 45, 60];

export default function DurationModal({
  isOpen,
  onClose,
  onConfirm,
  session,
  isStarting,
}: DurationModalProps) {
  const { t } = useTranslation();
  const [durationType, setDurationType] = useState<DurationType>('lesson');
  const [presetDuration, setPresetDuration] = useState<number>(15);
  const [customDuration, setCustomDuration] = useState<string>('15');

  // Reset state when modal opens
  useEffect(() => {
  
    if (isOpen && session) {
      const dur = session.durationMinutes ?? 0;
      setDurationType(dur >= 5 && dur <= 120 ? 'lesson' : 'preset');
      setPresetDuration(15);
      setCustomDuration(String(Math.min(Math.max(dur, 5), 120) || 15));
    }
  }, [isOpen, session]);

  if (!session) return null;

  const lessonDuration = session.durationMinutes ?? 0;
  const isTheoretical = session.sessionType === 'Theoretical';
  const typeConfig = sessionTypeConfig[session.sessionType as keyof typeof sessionTypeConfig] || sessionTypeConfig.Theoretical;
  const customDurationNum = parseInt(customDuration, 10) || 0;

  // Ders bitiş saatine kalan süreyi hesapla
  const parseTimeToMinutes = (time: string) => {
  
    const [h, m] = time.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const sessionEndMinutes = session.endTime ? parseTimeToMinutes(session.endTime) : Infinity;
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const remainingSessionMinutes = Math.max(1, sessionEndMinutes - nowMinutes);

  const rawDuration =
    durationType === 'lesson' ? lessonDuration :
    durationType === 'preset' ? presetDuration :
    customDurationNum;

  // Seçilen süreyi ders bitiş saatine göre sınırla
  const effectiveDuration = Math.min(rawDuration, remainingSessionMinutes);
  const isDurationCapped = effectiveDuration < rawDuration;

  const isValid = effectiveDuration >= 1 && effectiveDuration <= 120;

  const handleConfirm = () => {
  
    if (isValid) {
      onConfirm(effectiveDuration);
    }
  };

  const tabs: { key: DurationType; icon: typeof Timer; label: string; disabled?: boolean }[] = [
    { key: 'lesson', icon: Timer, label: lessonDuration > 0 ? `${lessonDuration} ${t('attendance.minutesAbbr')}` : t('attendance.durationTabLesson'), disabled: lessonDuration < 5 || lessonDuration > 120 },
    { key: 'preset', icon: Zap, label: t('attendance.durationTabPreset') },
    { key: 'custom', icon: SlidersHorizontal, label: t('attendance.durationTabCustom') },
  ];

  const progressPercent = Math.min(100, Math.max(0, ((customDurationNum - 5) / (120 - 5)) * 100));

  return (
    <Modal
      isOpen={isOpen}
      onClose={isStarting ? () => {
  } : onClose}
      title={t('attendance.startSessionTitle')}
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          {/* Duration indicator pill */}
          <div className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-lg border',
            isValid
              ? 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20'
              : 'bg-red-50/60 dark:bg-red-500/10 border-red-200/50 dark:border-red-500/20'
          )}>
            <Clock className={cn(
              'w-4 h-4 shrink-0',
              isValid ? 'text-mtu-turquoise-500' : 'text-red-500'
            )} aria-hidden="true" />
            {isValid ? (
              <>
                <span className="text-sm font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">{effectiveDuration} {t('attendance.minutesAbbr')}</span>
                <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('attendance.opensFor')}</span>
              </>
            ) : (
              <span className="text-xs text-red-500 dark:text-red-400 font-medium">{t('attendance.durationRange')}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={isStarting}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="turquoise"
              size="md"
              glow
              onClick={handleConfirm}
              disabled={!isValid || isStarting}
            >
              {isStarting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" aria-hidden="true" />
                  {t('attendance.starting')}
                </>
              ) : (
                <>
                  {t('attendance.startBtn')}
                </>
              )}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Session Info Banner - colored border per type */}
        <div className={cn(
          'flex items-center gap-3 p-3.5 rounded-xl glass-inner border-l-4',
          isTheoretical
            ? 'bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 border-l-mtu-turquoise-500'
            : 'bg-mtu-orange-50/40 dark:bg-mtu-orange-500/10 border-mtu-orange-200/50 dark:border-mtu-orange-500/20 border-l-mtu-orange-500'
        )}>
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge variant={typeConfig.badgeVariant} size="sm">
              {typeConfig.label}
            </Badge>
            {lessonDuration > 0 && (
              <Badge variant="warning" size="sm">
                <Timer className="w-3 h-3 mr-0.5" aria-hidden="true" />
                {lessonDuration} {t('attendance.minutesAbbr')}
              </Badge>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-mtu-navy-900 dark:text-white text-sm truncate">
              {session.courseCode} - {session.courseName}
            </p>
            <div className="flex items-center gap-3 text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-mtu-gold-500" aria-hidden="true" />
                {session.startTime} - {session.endTime}
              </span>
              {session.classroomName && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-mtu-turquoise-500" aria-hidden="true" />
                  {session.classroomName}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Duration Type Tabs - pill style with gradient active */}
        <div className="flex gap-1.5 p-1 rounded-xl bg-mtu-navy-100/50 dark:bg-white/5 border border-mtu-navy-200/30 dark:border-white/10">
          {tabs.map((tab) => {
  
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => !tab.disabled && setDurationType(tab.key)}
                disabled={tab.disabled}
                className={cn(
                  'flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                  durationType === tab.key
                    ? 'bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600 text-white shadow-lg shadow-mtu-turquoise-500/25'
                    : tab.disabled
                      ? 'text-mtu-gray-400 dark:text-mtu-gray-600 cursor-not-allowed'
                      : 'text-mtu-navy-500 dark:text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/10'
                )}
              >
                <Icon className={cn('h-4 w-4', durationType === tab.key ? 'w-[18px] h-[18px]' : '')} aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content with animation */}
        <AnimatePresence mode="wait">
          {/* Lesson Duration */}
          {durationType === 'lesson' && (
            <motion.div
              key="lesson"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="flex items-center justify-center gap-4 py-8"
            >
              <div className="relative px-8 py-5 rounded-2xl bg-gradient-to-br from-mtu-turquoise-50 to-mtu-turquoise-100/50 dark:from-mtu-turquoise-500/10 dark:to-mtu-turquoise-500/5 border-2 border-mtu-turquoise-200 dark:border-mtu-turquoise-500/30 shadow-lg shadow-mtu-turquoise-500/10">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-6xl font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400 tabular-nums">{lessonDuration}</span>
                  <span className="text-xl text-mtu-turquoise-400 dark:text-mtu-turquoise-500">{t('attendance.minutesAbbr')}</span>
                </div>
              </div>
              <div className="text-sm text-left leading-relaxed">
                <p className="font-semibold text-mtu-navy-700 dark:text-white">{t('attendance.lessonDurationLabel')}</p>
                <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">
                  {t('attendance.lessonDurationDesc')}
                </p>
              </div>
            </motion.div>
          )}

          {/* Preset Durations */}
          {durationType === 'preset' && (
            <motion.div
              key="preset"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="py-4"
            >
              <div className="flex flex-wrap justify-center gap-2.5">
                {PRESET_DURATIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setPresetDuration(d)}
                    className={cn(
                      'min-w-16 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all border',
                      presetDuration === d
                        ? 'bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600 text-white border-transparent shadow-lg shadow-mtu-turquoise-500/30 scale-105 ring-2 ring-mtu-turquoise-300/50 dark:ring-mtu-turquoise-500/30'
                        : 'bg-white/60 dark:bg-white/5 text-mtu-navy-600 dark:text-mtu-gray-300 border-mtu-navy-200/40 dark:border-white/10 hover:border-mtu-turquoise-300 dark:hover:border-mtu-turquoise-500/30 hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10 hover:scale-[1.02]'
                    )}
                  >
                    {d} <span className="text-xs font-normal opacity-70">{t('attendance.minutesAbbr')}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Custom Duration */}
          {durationType === 'custom' && (
            <motion.div
              key="custom"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="py-4"
            >
              <div className="flex items-center justify-center gap-3">
                <div className="relative">
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={customDuration}
                    onChange={(e) => setCustomDuration(e.target.value)}
                    onBlur={() => {
  
                      const v = parseInt(customDuration, 10);
                      if (isNaN(v)) setCustomDuration('15');
                      else setCustomDuration(String(Math.min(Math.max(v, 5), 120)));
                    }}
                    className={cn(
                      'w-28 h-20 text-center text-4xl font-bold tabular-nums rounded-2xl border-2 outline-none transition-all',
                      'bg-white/60 dark:bg-white/5',
                      'focus:border-mtu-turquoise-500 focus:ring-4 focus:ring-mtu-turquoise-500/20',
                      isValid
                        ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400 border-mtu-turquoise-200 dark:border-mtu-turquoise-500/30'
                        : 'text-red-500 dark:text-red-400 border-red-300 dark:border-red-500/30'
                    )}
                  />
                  <span className="absolute right-3.5 bottom-2.5 text-sm text-mtu-gray-400 dark:text-mtu-gray-500">{t('attendance.minutesAbbr')}</span>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomDuration(String(Math.min(customDurationNum + 5, 120)))}
                    className="w-10 h-10 rounded-xl bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 text-mtu-turquoise-700 dark:text-mtu-turquoise-400 hover:from-mtu-turquoise-200 hover:to-mtu-turquoise-100 dark:hover:from-mtu-turquoise-500/30 dark:hover:to-mtu-turquoise-400/20 transition-all flex items-center justify-center text-xl font-bold border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomDuration(String(Math.max(customDurationNum - 5, 5)))}
                    className="w-10 h-10 rounded-xl bg-gradient-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10 text-mtu-orange-700 dark:text-mtu-orange-400 hover:from-mtu-orange-200 hover:to-mtu-orange-100 dark:hover:from-mtu-orange-500/30 dark:hover:to-mtu-orange-400/20 transition-all flex items-center justify-center text-xl font-bold border border-mtu-orange-200/50 dark:border-mtu-orange-500/20"
                  >
                    −
                  </button>
                </div>
              </div>
              {/* Visual progress bar */}
              <div className="w-full max-w-xs mx-auto mt-4">
                <div className="h-2 rounded-full bg-mtu-navy-100 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-mtu-gray-400 dark:text-mtu-gray-500 mt-1.5">
                  <span>5 {t('attendance.minutesAbbr')}</span>
                  <span>120 {t('attendance.minutesAbbr')}</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Süre kısıtlama uyarısı */}
        {isDurationCapped && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/60 dark:border-amber-500/20">
            <Clock className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
            <p className="text-xs text-amber-700 dark:text-amber-400">
              {t('attendance.durationCapped', { mins: String(remainingSessionMinutes) })}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
