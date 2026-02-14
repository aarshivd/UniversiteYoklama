'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Play, Loader2, BookOpen, Zap, SlidersHorizontal, MapPin, Timer } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { UpcomingSession } from '@/types/attendance.types';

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
  const sessionTypeLabel = session.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama';
  const customDurationNum = parseInt(customDuration, 10) || 0;

  const effectiveDuration =
    durationType === 'lesson' ? lessonDuration :
    durationType === 'preset' ? presetDuration :
    customDurationNum;

  const isValid = effectiveDuration >= 5 && effectiveDuration <= 120;

  const handleConfirm = () => {
    if (isValid) {
      onConfirm(effectiveDuration);
    }
  };

  const tabs: { key: DurationType; icon: typeof BookOpen; label: string; disabled?: boolean }[] = [
    { key: 'lesson', icon: Timer, label: lessonDuration > 0 ? `${lessonDuration} dk` : 'Ders', disabled: lessonDuration < 5 || lessonDuration > 120 },
    { key: 'preset', icon: Zap, label: 'Hızlı' },
    { key: 'custom', icon: SlidersHorizontal, label: 'Özel' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={isStarting ? () => {} : onClose}
      title="Yoklama Başlat"
      size="md"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-1.5 text-xs text-mtu-gray-500">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {isValid ? (
              <span>
                <strong className="text-white">{effectiveDuration} dk</strong> süreyle açık kalacak
              </span>
            ) : (
              <span className="text-red-400">5–120 dk arası olmalı</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={isStarting}
            >
              İptal
            </Button>
            <Button
              variant="turquoise"
              size="sm"
              onClick={handleConfirm}
              disabled={!isValid || isStarting}
            >
              {isStarting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" aria-hidden="true" />
                  Başlatılıyor...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Başlat
                </>
              )}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Session Info — compact single line */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge variant="primary" size="sm">{sessionTypeLabel}</Badge>
            {lessonDuration > 0 && (
              <Badge variant="glass" size="sm">
                <Timer className="w-3 h-3 mr-0.5" aria-hidden="true" />
                {lessonDuration} dk
              </Badge>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-white text-sm truncate">
              {session.courseCode} - {session.courseName}
            </p>
            <div className="flex items-center gap-3 text-xs text-mtu-gray-400 mt-0.5">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" aria-hidden="true" />
                {session.startTime} - {session.endTime}
              </span>
              {session.classroomName && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" aria-hidden="true" />
                  {session.classroomName}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Duration Type Tabs — pill style */}
        <div className="flex gap-1 p-0.5 rounded-lg bg-white/5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => !tab.disabled && setDurationType(tab.key)}
                disabled={tab.disabled}
                className={cn(
                  'flex-1 flex items-center justify-center gap-1.5 px-2 py-2 rounded-md text-xs font-medium transition-all',
                  durationType === tab.key
                    ? 'bg-mtu-turquoise-500 text-white shadow-md shadow-mtu-turquoise-500/20'
                    : tab.disabled
                      ? 'text-mtu-gray-600 cursor-not-allowed'
                      : 'text-mtu-gray-400 hover:text-white hover:bg-white/10'
                )}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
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
              className="flex items-center justify-center gap-3 py-6"
            >
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-bold text-mtu-turquoise-400 tabular-nums">{lessonDuration}</span>
                <span className="text-lg text-mtu-gray-400">dk</span>
              </div>
              <div className="text-xs text-mtu-gray-500 text-left leading-relaxed">
                Ders süresinin<br />tamamı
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
              className="py-3"
            >
              <div className="flex flex-wrap justify-center gap-2">
                {PRESET_DURATIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setPresetDuration(d)}
                    className={cn(
                      'min-w-14 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all border',
                      presetDuration === d
                        ? 'bg-mtu-turquoise-500 text-white border-mtu-turquoise-500 shadow-lg shadow-mtu-turquoise-500/25 scale-105'
                        : 'bg-white/5 text-mtu-gray-300 border-white/10 hover:bg-white/10 hover:border-white/20 hover:scale-[1.02]'
                    )}
                  >
                    {d} <span className="text-xs font-normal opacity-70">dk</span>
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
              className="py-3"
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
                      'w-24 h-16 text-center text-3xl font-bold tabular-nums rounded-xl border-2 bg-white/5 outline-none transition-all',
                      'focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
                      isValid
                        ? 'text-mtu-turquoise-400 border-white/20'
                        : 'text-red-400 border-red-500/30'
                    )}
                  />
                  <span className="absolute right-3 bottom-2 text-xs text-mtu-gray-500">dk</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCustomDuration(String(Math.min(customDurationNum + 5, 120)))}
                    className="w-8 h-8 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors flex items-center justify-center text-lg font-medium"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomDuration(String(Math.max(customDurationNum - 5, 5)))}
                    className="w-8 h-8 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors flex items-center justify-center text-lg font-medium"
                  >
                    −
                  </button>
                </div>
              </div>
              <p className="text-xs text-mtu-gray-500 text-center mt-2">5 – 120 dakika arası</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  );
}
