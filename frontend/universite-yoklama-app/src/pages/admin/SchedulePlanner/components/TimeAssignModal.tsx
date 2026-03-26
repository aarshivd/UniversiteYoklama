'use client';


import { useState, useEffect, useMemo } from 'react';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { FormField } from '@/components/molecules/FormField';
import { TimePicker } from '@/components/atoms/TimePicker';
import { Clock, MapPin, AlertTriangle, CheckCircle2, User } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { UnscheduledSession, ScheduledSession, LocalConflict } from '../types';
import { DND_DAYS } from '../types';

interface TimeAssignModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UnscheduledSession | ScheduledSession | null;
  dayOfWeek: number;
  timeSlot: string;
  onConfirm: (
    sessionTempId: string,
    dayOfWeek: number,
    startTime: string,
    endTime: string,
    classroomId: number,
    classroomName: string,
    buildingName: string
  ) => void;
  checkConflicts: (
    teacherId: number,
    classroomId: number,
    dayOfWeek: number,
    startTime: string,
    endTime: string,
    excludeSessionId?: string
  ) => LocalConflict[];
  getDefaultClassroom?: (
    courseTempId: string,
    sessionType: string
  ) => {
   classroomId: number; classroomName: string; buildingName: string } | null;
  isMove?: boolean;
}

export default function TimeAssignModal({
  isOpen,
  onClose,
  session,
  dayOfWeek,
  timeSlot,
  onConfirm,
  checkConflicts,
  getDefaultClassroom,
  isMove = false,
}: TimeAssignModalProps) {
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Pre-fill from drop target
  useEffect(() => {
  
    if (isOpen && session) {
      setStartTime(timeSlot || '09:00');

      // Bitiş: start + 90 dakika
      const [h, m] = (timeSlot || '09:00').split(':').map(Number);
      const endMinutes = (h || 0) * 60 + (m || 0) + 90;
      const endH = Math.min(Math.floor(endMinutes / 60), 20);
      const endM = endMinutes % 60;
      setEndTime(`${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`);

      setErrors({});
    }
  }, [isOpen, session, timeSlot]);

  const getDayLabel = (day: number) =>
    DND_DAYS.find((d) => d.value === day)?.label || `Gün ${day}`;

  // Auto-resolve classroom from course
  const resolvedClassroom = useMemo(() => {
  
    if (!session) return null;
    if (isMove && 'classroomId' in session) {
      return { classroomId: session.classroomId, classroomName: (session as ScheduledSession).classroomName, buildingName: (session as ScheduledSession).buildingName };
    }
    return getDefaultClassroom?.(session.courseTempId, session.sessionType) ?? null;
  }, [session, isMove, getDefaultClassroom]);

  // Gerçek zamanlı çakışma kontrolü
  const previewConflicts = useMemo(() => {
  
    if (!session || !startTime || !endTime) return [];
    const cId = resolvedClassroom?.classroomId ?? 0;
    return checkConflicts(
      session.teacherId,
      cId,
      dayOfWeek,
      startTime,
      endTime,
      isMove ? session.tempId : undefined
    );
  }, [session, resolvedClassroom, dayOfWeek, startTime, endTime, checkConflicts, isMove]);

  const validate = (): boolean => {
  
    const newErrors: Record<string, string> = {};

    const [sH, sM] = startTime.split(':').map(Number);
    const [eH, eM] = endTime.split(':').map(Number);
    const startMinutes = (sH || 0) * 60 + (sM || 0);
    const endMinutes = (eH || 0) * 60 + (eM || 0);

    if (endMinutes <= startMinutes) {
      newErrors.endTime = 'Bitiş, başlangıçtan sonra olmalı';
    } else if (endMinutes - startMinutes < 30) {
      newErrors.endTime = 'En az 30 dakika olmalı';
    } else if (endMinutes - startMinutes > 240) {
      newErrors.endTime = 'En fazla 4 saat olabilir';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirm = () => {
  
    if (!validate() || !session) return;

    onConfirm(
      session.tempId,
      dayOfWeek,
      startTime,
      endTime,
      resolvedClassroom?.classroomId ?? 0,
      resolvedClassroom?.classroomName ?? '',
      resolvedClassroom?.buildingName ?? ''
    );
    onClose();
  };

  if (!session) return null;

  const isTheoretical = session.sessionType === 'Theoretical';
  const durationMinutes = (() => {
  
    const [sH, sM] = startTime.split(':').map(Number);
    const [eH, eM] = endTime.split(':').map(Number);
    return (eH || 0) * 60 + (eM || 0) - ((sH || 0) * 60 + (sM || 0));
  })();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isMove ? 'Oturum Taşı' : 'Oturum Yerleştir'}
      size="md"
    >
      <div className="space-y-5">
        {/* Oturum Bilgisi */}
        <div
          className={cn(
            'p-4 rounded-xl border',
            isTheoretical
              ? 'bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20'
              : 'bg-mtu-orange-50/50 dark:bg-mtu-orange-500/10 border-mtu-orange-200/50 dark:border-mtu-orange-500/20'
          )}
        >
          <div className="flex items-center gap-3">
            <Badge
              variant={isTheoretical ? 'primary' : 'warning'}
              size="sm"
            >
              {isTheoretical ? 'Teorik' : 'Uygulama'} {session.sessionIndex}
            </Badge>
            <div>
              <p className="text-sm font-bold text-mtu-navy-900 dark:text-white">
                {session.courseCode} — {session.courseName}
              </p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                {session.teacherName} · {getDayLabel(dayOfWeek)}
              </p>
            </div>
          </div>
        </div>

        {/* Zaman Ayarı */}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Başlangıç" error={errors.startTime}>
            <TimePicker
              value={startTime}
              onChange={setStartTime}
              variant="glass-light"
              size="md"
            />
          </FormField>
          <FormField label="Bitiş" error={errors.endTime}>
            <TimePicker
              value={endTime}
              onChange={setEndTime}
              variant="glass-light"
              size="md"
            />
          </FormField>
        </div>

        {durationMinutes > 0 && durationMinutes <= 240 && (
          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Süre: {durationMinutes} dakika
          </p>
        )}

        {/* Derslik Bilgisi */}
        {resolvedClassroom && resolvedClassroom.classroomId > 0 && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-mtu-navy-50/50 dark:bg-white/5 border border-mtu-navy-200/30 dark:border-white/10">
            <MapPin className="w-4 h-4 text-mtu-gray-500 shrink-0" />
            <span className="text-sm text-mtu-navy-700 dark:text-mtu-gray-300">
              {resolvedClassroom.buildingName ? `${resolvedClassroom.buildingName} - ` : ''}{resolvedClassroom.classroomName}
            </span>
          </div>
        )}

        {/* Çakışma Uyarıları */}
        {previewConflicts.length > 0 && (
          <div className="p-3.5 rounded-xl border-l-4 border-l-red-400 bg-red-50/50 dark:bg-red-500/10 border border-red-200/50 dark:border-red-500/20">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <span className="text-sm font-semibold text-red-700 dark:text-red-400">
                {previewConflicts.length} Çakışma
              </span>
            </div>
            <ul className="space-y-1.5">
              {previewConflicts.map((c, i) => (
                <li
                  key={i}
                  className="text-xs text-red-700/80 dark:text-red-400/80 flex items-start gap-1.5"
                >
                  <span className="shrink-0 mt-0.5">
                    {c.type === 'teacher' ? (
                      <User className="w-3 h-3 text-mtu-turquoise-500" />
                    ) : (
                      <MapPin className="w-3 h-3 text-mtu-navy-500" />
                    )}
                  </span>
                  {c.message}
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-mtu-gray-500 dark:text-mtu-gray-400 mt-2">
              Çakışma olsa da yerleştirmeye devam edebilirsiniz.
            </p>
          </div>
        )}

        {previewConflicts.length === 0 && startTime && endTime && (
          <div className="p-3 rounded-xl border-l-4 border-l-emerald-400 bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-200/50 dark:border-emerald-500/20 flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            Çakışma yok — güvenle yerleştirebilirsiniz
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
        <Button variant="outline" onClick={onClose}>
          İptal
        </Button>
        <Button variant="primary" onClick={handleConfirm}>
          <MapPin className="w-4 h-4" />
          {isMove ? 'Taşı' : 'Yerleştir'}
        </Button>
      </div>
    </Modal>
  );
}
