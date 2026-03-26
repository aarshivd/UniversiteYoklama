'use client';


import { useState, useEffect, useMemo } from 'react';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { FormField } from '@/components/molecules/FormField';
import { TimePicker } from '@/components/atoms/TimePicker';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { MapPin, AlertTriangle, CheckCircle2, User } from 'lucide-react';
import { cn } from '@/utils/cn';
import { EXAM_TYPE_CONFIG } from '../types';
import type { DraftExam, ScheduledExam, ExamLocalConflict, ExamType } from '../types';
import type { Classroom } from '@/types/classroom.types';
import type { Teacher } from '@/types/user.types';

interface ExamTimeAssignModalProps {
  isOpen: boolean;
  onClose: () => void;
  exam: DraftExam | ScheduledExam | null;
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:MM
  examType: ExamType;
  classrooms: Classroom[];
  teachers: Teacher[];
  onConfirm: (
    examTempId: string,
    date: string,
    startTime: string,
    endTime: string,
    classroomId: number,
    classroomName: string,
    buildingName: string,
    teacherId: number,
    teacherName: string
  ) => void;
  checkConflicts: (
    teacherId: number | undefined,
    classroomId: number,
    startDateTime: string,
    endDateTime: string,
    excludeExamId?: string
  ) => ExamLocalConflict[];
  isMove?: boolean;
}

export default function ExamTimeAssignModal({
  isOpen,
  onClose,
  exam,
  date,
  timeSlot,
  examType,
  classrooms,
  teachers,
  onConfirm,
  checkConflicts,
  isMove = false,
}: ExamTimeAssignModalProps) {
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [duration, setDuration] = useState('90');
  const [classroomId, setClassroomId] = useState<number>(0);
  const [teacherId, setTeacherId] = useState<number>(0);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Pre-fill from drop target
  useEffect(() => {
  
    if (isOpen && exam) {
      setStartTime(timeSlot || '09:00');

      // Calculate initial duration
      let initialDuration = 90;
      if (isMove && exam && 'startDateTime' in exam && exam.startDateTime && 'endDateTime' in exam && exam.endDateTime) {
        const startD = new Date(exam.startDateTime);
        const endD = new Date(exam.endDateTime);
        initialDuration = Math.round((endD.getTime() - startD.getTime()) / 60000);
      }
      setDuration(initialDuration.toString());

      // End
      const [h, m] = (timeSlot || '09:00').split(':').map(Number);
      const endMinutes = (h || 0) * 60 + (m || 0) + initialDuration;
      const endH = Math.min(Math.floor(endMinutes / 60), 23);
      const endM = endMinutes % 60;
      setEndTime(`${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`);

      // Pre-fill classroom from scheduled exam if moving
      if (isMove && 'classroomId' in exam && exam.classroomId) {
        setClassroomId(exam.classroomId);
      } else {
        setClassroomId(0);
      }

      // Pre-fill teacher if available
      if ('teacherId' in exam && exam.teacherId) {
        setTeacherId(exam.teacherId);
      } else {
        setTeacherId(0);
      }

      setErrors({});
    }
  }, [isOpen, exam, timeSlot, isMove]);

  const typeConfig = EXAM_TYPE_CONFIG[examType];

  // Classroom options
  const classroomOptions = useMemo(
    () =>
      classrooms.map((c) => ({
        value: c.id.toString(),
        label: c.buildingName ? `${c.buildingName} - ${c.name}` : c.name,
      })),
    [classrooms]
  );

  // Teacher options
  const teacherOptions = useMemo(
    () =>
      teachers.map((t) => ({
        value: t.id.toString(),
        label: `${t.firstName} ${t.lastName}`,
      })),
    [teachers]
  );

  // Selected classroom info
  const selectedClassroom = useMemo(() => {
  
    if (!classroomId) return null;
    const c = classrooms.find((cl) => cl.id === classroomId);
    if (!c) return null;
    return { classroomId: c.id, classroomName: c.name, buildingName: c.buildingName || '' };
  }, [classroomId, classrooms]);

  // Selected teacher info
  const selectedTeacher = useMemo(() => {
  
    if (!teacherId) return null;
    const t = teachers.find((th) => th.id === teacherId);
    if (!t) return null;
    return { teacherId: t.id, teacherName: `${t.firstName} ${t.lastName}` };
  }, [teacherId, teachers]);

  // Formatted date label
  const dateLabel = useMemo(() => {
  
    try {
      return new Date(date + 'T00:00:00').toLocaleDateString('tr-TR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return date;
    }
  }, [date]);

  // Live conflict preview
  const previewConflicts = useMemo(() => {
  
    if (!exam || !startTime || !endTime || !classroomId) return [];
    const startDateTime = `${date}T${startTime}:00`;
    const endDateTime = `${date}T${endTime}:00`;
    return checkConflicts(
      teacherId || undefined,
      classroomId,
      startDateTime,
      endDateTime,
      isMove ? exam.tempId : undefined
    );
  }, [exam, date, startTime, endTime, classroomId, teacherId, checkConflicts, isMove]);

  // Handlers for syncing Time and Duration
  const handleStartTimeChange = (newStartTime: string) => {
  
    setStartTime(newStartTime);
    const dur = parseInt(duration) || 0;
    if (dur > 0) {
      const [h, m] = newStartTime.split(':').map(Number);
      const endMinutes = (h || 0) * 60 + (m || 0) + dur;
      const endH = Math.min(Math.floor(endMinutes / 60), 23);
      const endM = endMinutes % 60;
      setEndTime(`${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`);
    }
  };

  const handleEndTimeChange = (newEndTime: string) => {
  
    setEndTime(newEndTime);
    const [sH, sM] = startTime.split(':').map(Number);
    const [eH, eM] = newEndTime.split(':').map(Number);
    const dur = ((eH || 0) * 60 + (eM || 0)) - ((sH || 0) * 60 + (sM || 0));
    setDuration(dur > 0 ? dur.toString() : '0');
  };

  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  
    const newDur = e.target.value;
    setDuration(newDur);
    const durNum = parseInt(newDur);
    if (!isNaN(durNum) && durNum > 0) {
      const [h, m] = startTime.split(':').map(Number);
      const endMinutes = (h || 0) * 60 + (m || 0) + durNum;
      const endH = Math.min(Math.floor(endMinutes / 60), 23);
      const endM = endMinutes % 60;
      setEndTime(`${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`);
    }
  };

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

    if (!classroomId) {
      newErrors.classroom = 'Derslik seçiniz';
    }

    if (!teacherId) {
      newErrors.teacher = 'Gözetmen/Öğretmen seçiniz';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirm = () => {
  
    if (!validate() || !exam) return;

    onConfirm(
      exam.tempId,
      date,
      startTime,
      endTime,
      selectedClassroom?.classroomId ?? 0,
      selectedClassroom?.classroomName ?? '',
      selectedClassroom?.buildingName ?? '',
      selectedTeacher?.teacherId ?? 0,
      selectedTeacher?.teacherName ?? ''
    );
    onClose();
  };

  if (!exam) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isMove ? 'Sınav Taşı' : 'Sınav Yerleştir'}
      size="lg"
    >
      <div className="space-y-5 overflow-visible">
        {/* Exam Info */}
        <div
          className={cn(
            'p-4 rounded-xl border',
            typeConfig.bgClass,
            typeConfig.borderClass
          )}
        >
          <div className="flex items-center gap-3">
            <Badge
              variant="default"
              size="sm"
              className={`${typeConfig.bgClass} ${typeConfig.borderClass}`}
            >
              {typeConfig.label}
            </Badge>
            <div>
              <p className="text-sm font-bold text-mtu-navy-900 dark:text-white">
                {exam.courseCode} — {exam.courseName}
              </p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                {exam.teacherName || 'Öğretmen atanmamış'} · {dateLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Time Settings */}
        <div className="grid grid-cols-3 gap-4">
          <FormField label="Başlangıç" error={errors.startTime}>
            <TimePicker
              value={startTime}
              onChange={handleStartTimeChange}
              variant="glass-light"
              size="md"
            />
          </FormField>
          <FormField label="Süre (dk)" error={errors.duration}>
            <Input
              type="number"
              value={duration}
              onChange={handleDurationChange}
              variant="glass-light"
              inputSize="md"
              min={30}
              max={240}
            />
          </FormField>
          <FormField label="Bitiş" error={errors.endTime}>
            <TimePicker
              value={endTime}
              onChange={handleEndTimeChange}
              variant="glass-light"
              size="md"
            />
          </FormField>
        </div>

        {/* Classroom Selection */}
        <FormField label="Derslik" error={errors.classroom}>
          <Select
            variant="glass-light"
            value={classroomId ? classroomId.toString() : ''}
            onChange={(val) => setClassroomId(parseInt(String(val)) || 0)}
            options={classroomOptions}
            className="w-full"
            placeholder="Derslik seçin..."
            searchable
          />
        </FormField>

        {/* Teacher Selection */}
        <FormField label="Gözetmen / Öğretmen" error={errors.teacher}>
          <Select
            variant="glass-light"
            value={teacherId ? teacherId.toString() : ''}
            onChange={(val) => setTeacherId(parseInt(String(val)) || 0)}
            options={teacherOptions}
            className="w-full"
            placeholder="Gözetmen/Öğretmen seçin..."
            searchable
          />
        </FormField>

        {/* Conflict Warnings */}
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

        {previewConflicts.length === 0 && startTime && endTime && classroomId > 0 && (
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
