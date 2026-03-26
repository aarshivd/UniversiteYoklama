'use client';

import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format, parse } from 'date-fns';

import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { TimePicker } from '@/components/atoms/TimePicker';
import { DatePicker } from '@/components/atoms/DatePicker';
import { Textarea } from '@/components/atoms/Textarea';
import { AlertTriangle } from 'lucide-react';
import { examApi } from '@/services/api';

import type { ExamDateRange } from '../types';
import type { ExamSession, UpdateExamSessionDto } from '@/types/exam.types';
import type { Teacher } from '@/types/user.types';
import type { Classroom } from '@/types/classroom.types';

// =========================================================================
// SCHEMA
// =========================================================================

const editExamSchema = z
  .object({
    classroomId: z
      .number({ required_error: 'Derslik secimi gereklidir' })
      .min(1, 'Derslik secimi gereklidir'),
    teacherId: z.number().optional(),
    date: z.string().min(1, 'Tarih gereklidir'),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Gecerli bir saat giriniz'),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Gecerli bir saat giriniz'),
    notes: z.string().optional(),
  })
  .refine(
    (data) => {
      const [startH = 0, startM = 0] = data.startTime.split(':').map(Number);
      const [endH = 0, endM = 0] = data.endTime.split(':').map(Number);
      return endH * 60 + endM > startH * 60 + startM;
    },
    {
      message: 'Bitis zamani baslangic zamanindan sonra olmalidir',
      path: ['endTime'],
    }
  )
  .refine(
    (data) => {
      const [startH = 0, startM = 0] = data.startTime.split(':').map(Number);
      const [endH = 0, endM = 0] = data.endTime.split(':').map(Number);
      const duration = endH * 60 + endM - (startH * 60 + startM);
      return duration >= 30 && duration <= 300;
    },
    {
      message: 'Sinav suresi 30-300 dakika arasinda olmalidir',
      path: ['endTime'],
    }
  );

type EditExamFormData = z.infer<typeof editExamSchema>;

// =========================================================================
// TYPES
// =========================================================================

interface EditExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  exam: ExamSession;
  examDateRange: ExamDateRange;
  teachers: Teacher[];
  classrooms: Classroom[];
  onSubmit: (dto: UpdateExamSessionDto) => Promise<any>;
  isLoading: boolean;
}

// =========================================================================
// COMPONENT
// =========================================================================

export default function EditExamModal({
  isOpen,
  onClose,
  exam,
  examDateRange,
  teachers,
  classrooms,
  onSubmit,
  isLoading,
}: EditExamModalProps) {
  const [conflictMessages, setConflictMessages] = useState<string[]>([]);
  const [isCheckingConflict, setIsCheckingConflict] = useState(false);

  // -----------------------------------------------------------------------
  // Extract initial values from exam
  // -----------------------------------------------------------------------

  const initialDate = exam.date || exam.startDateTime?.split('T')[0] || '';
  const initialStartTime = exam.startTime?.slice(0, 5) || '09:00';
  const initialEndTime = exam.endTime?.slice(0, 5) || '11:00';

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditExamFormData>({
    resolver: zodResolver(editExamSchema),
    defaultValues: {
      classroomId: exam.classroomId,
      teacherId: exam.teacherId,
      date: initialDate,
      startTime: initialStartTime,
      endTime: initialEndTime,
      notes: exam.notes || '',
    },
  });

  // Reset form when exam changes
  useEffect(() => {
    reset({
      classroomId: exam.classroomId,
      teacherId: exam.teacherId,
      date: exam.date || exam.startDateTime?.split('T')[0] || '',
      startTime: exam.startTime?.slice(0, 5) || '09:00',
      endTime: exam.endTime?.slice(0, 5) || '11:00',
      notes: exam.notes || '',
    });
  }, [exam, reset]);

  // -----------------------------------------------------------------------
  // Options
  // -----------------------------------------------------------------------

  const classroomOptions = classrooms
    .filter((cl) => cl.isActive)
    .map((cl) => ({
      value: cl.id,
      label: `${cl.name} (${cl.buildingName})`,
    }));

  const teacherOptions = teachers.map((t) => ({
    value: t.id,
    label: t.fullName,
  }));

  // -----------------------------------------------------------------------
  // Date constraints from examDateRange
  // -----------------------------------------------------------------------

  const minDate = examDateRange.startDate ? new Date(examDateRange.startDate) : undefined;
  const maxDate = examDateRange.endDate ? new Date(examDateRange.endDate) : undefined;

  // -----------------------------------------------------------------------
  // Handlers
  // -----------------------------------------------------------------------

  const handleFormSubmit = async (data: EditExamFormData) => {
    const startDateTime = `${data.date}T${data.startTime}:00`;
    const endDateTime = `${data.date}T${data.endTime}:00`;

    // Conflict check (exclude current exam)
    setIsCheckingConflict(true);
    setConflictMessages([]);
    try {
      const conflict = await examApi.checkConflict({
        teacherId: data.teacherId,
        classroomId: data.classroomId,
        startDateTime,
        endDateTime,
        excludeId: exam.id,
      });
      if (conflict.hasConflict) {
        setConflictMessages(conflict.conflictMessages);
        setIsCheckingConflict(false);
        return;
      }
    } catch {
      // If conflict check fails, proceed anyway
    }
    setIsCheckingConflict(false);

    const dto: UpdateExamSessionDto = {
      classroomId: data.classroomId,
      startDateTime,
      endDateTime,
      teacherId: data.teacherId,
      notes: data.notes || undefined,
    };

    try {
      await onSubmit(dto);
      setConflictMessages([]);
      onClose();
    } catch {
      // Error handled by mutation
    }
  };

  const handleClose = () => {
    reset();
    setConflictMessages([]);
    onClose();
  };

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Sinavi Duzenle"
      description={`${exam.courseCode} - ${exam.courseName}`}
      size="xl"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        {/* Tarih */}
        <FormField label="Sinav Tarihi" error={errors.date?.message} required>
          <Controller
            name="date"
            control={control}
            render={({ field }) => (
              <DatePicker
                value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                variant="glass"
                size="md"
                clearable
                floatingLabel={false}
                placeholder="Sinav tarihini secin"
                minDate={minDate}
                maxDate={maxDate}
              />
            )}
          />
        </FormField>

        {/* Saat Araligi */}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Baslangic Saati" error={errors.startTime?.message} required>
            <Controller
              name="startTime"
              control={control}
              render={({ field }) => (
                <TimePicker
                  value={field.value}
                  onChange={field.onChange}
                  variant="glass"
                  size="md"
                  placeholder="09:00"
                />
              )}
            />
          </FormField>

          <FormField label="Bitis Saati" error={errors.endTime?.message} required>
            <Controller
              name="endTime"
              control={control}
              render={({ field }) => (
                <TimePicker
                  value={field.value}
                  onChange={field.onChange}
                  variant="glass"
                  size="md"
                  placeholder="11:00"
                />
              )}
            />
          </FormField>
        </div>

        {/* Derslik */}
        <FormField label="Derslik" error={errors.classroomId?.message} required>
          <Controller
            name="classroomId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={(val) => field.onChange(val)}
                options={classroomOptions}
                placeholder="Derslik secin"
                searchable
              />
            )}
          />
        </FormField>

        {/* Gozetmen */}
        <FormField label="Gozetmen">
          <Controller
            name="teacherId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={(val) => field.onChange(val)}
                options={teacherOptions}
                placeholder="Gozetmen secin (opsiyonel)"
                searchable
                clearable
              />
            )}
          />
        </FormField>

        {/* Notlar */}
        <FormField label="Notlar">
          <Controller
            name="notes"
            control={control}
            render={({ field }) => (
              <Textarea
                value={field.value || ''}
                onChange={field.onChange}
                placeholder="Sinav ile ilgili ek notlar (opsiyonel)"
                variant="glass"
                rows={2}
              />
            )}
          />
        </FormField>

        {/* Conflict Warning */}
        {conflictMessages.length > 0 && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200/50 dark:border-red-500/20">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-red-700 dark:text-red-300 mb-1">Cakisma Tespit Edildi</p>
                <ul className="text-xs text-red-600 dark:text-red-400 space-y-1">
                  {conflictMessages.map((msg, i) => (
                    <li key={i}>• {msg}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isLoading || isCheckingConflict}>
            Iptal
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading || isCheckingConflict}>
            {isCheckingConflict ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Kontrol ediliyor...
              </>
            ) : isLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Guncelleniyor...
              </>
            ) : (
              'Guncelle'
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
