'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { useEffect, useRef, useState } from 'react';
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
import { AlertTriangle } from 'lucide-react';
import { examApi } from '@/services/api';

import { EXAM_TYPE_CONFIG } from '../types';
import type { ExamType, ExamDateRange } from '../types';
import type {
  CreateExamSessionDto,
  CourseExamStatus,
} from '@/types/exam.types';
import type { Teacher } from '@/types/user.types';
import type { Classroom } from '@/types/classroom.types';

// =========================================================================
// SCHEMA
// =========================================================================

const createExamSchema = z
  .object({
    courseId: z.number().min(1, 'Ders secimi gereklidir'),
    classroomId: z
      .number()
      .min(1, 'Derslik secimi gereklidir'),
    teacherId: z.number().min(1, 'Gözetmen seçimi zorunludur'),
    date: z.string().min(1, 'Tarih gereklidir'),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Gecerli bir saat giriniz'),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Gecerli bir saat giriniz'),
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

type CreateExamFormData = z.infer<typeof createExamSchema>;

// =========================================================================
// TYPES
// =========================================================================

interface CreateExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  semesterId: number;
  examType: ExamType;
  examDateRange: ExamDateRange;
  teachers: Teacher[];
  classrooms: Classroom[];
  courseStatuses: CourseExamStatus[];
  onSubmit: (dto: CreateExamSessionDto) => Promise<any>;
  isLoading: boolean;
}

// =========================================================================
// COMPONENT
// =========================================================================

export default function CreateExamModal({
  isOpen,
  onClose,
  semesterId,
  examType,
  examDateRange,
  teachers,
  classrooms,
  courseStatuses,
  onSubmit,
  isLoading,
}: CreateExamModalProps) {
  const { t } = useTranslation();
  const typeConfig = EXAM_TYPE_CONFIG[examType];
  const [conflictMessages, setConflictMessages] = useState<string[]>([]);
  const [isCheckingConflict, setIsCheckingConflict] = useState(false);
  const endTimePickerRef = useRef<HTMLButtonElement>(null);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateExamFormData>({
    resolver: zodResolver(createExamSchema),
    mode: 'onBlur',
    defaultValues: {
      courseId: undefined,
      classroomId: undefined,
      teacherId: undefined,
      date: '',
      startTime: '09:00',
      endTime: '11:00',
    },
  });

  // -----------------------------------------------------------------------
  // Filter courses that don't already have this exam type
  // -----------------------------------------------------------------------

  const examTypeKey = examType === 'Midterm' ? 'midtermExam' : examType === 'Final' ? 'finalExam' : 'makeupExam';

  const availableCourses = courseStatuses.filter(
    (cs) => !cs[examTypeKey]
  );

  const courseOptions = availableCourses.map((cs) => ({
    value: cs.courseId,
    label: `${cs.courseCode} - ${cs.courseName}`,
  }));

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
  // Auto-fill teacher when course changes
  // -----------------------------------------------------------------------

  const watchedCourseId = watch('courseId');

  useEffect(() => {
  
    if (watchedCourseId) {
      const courseStatus = courseStatuses.find((cs) => cs.courseId === watchedCourseId);
      if (courseStatus?.teacherName) {
        const matchedTeacher = teachers.find((t) => t.fullName === courseStatus.teacherName);
        if (matchedTeacher) {
          setValue('teacherId', matchedTeacher.id);
        }
      }
    }
  }, [watchedCourseId, courseStatuses, teachers, setValue]);

  // -----------------------------------------------------------------------
  // Date constraints from examDateRange
  // -----------------------------------------------------------------------

  const minDate = examDateRange.startDate ? new Date(examDateRange.startDate) : undefined;
  const maxDate = examDateRange.endDate ? new Date(examDateRange.endDate) : undefined;

  // -----------------------------------------------------------------------
  // Handlers
  // -----------------------------------------------------------------------

  const handleFormSubmit = async (data: CreateExamFormData) => {
  
    const startDateTime = `${data.date}T${data.startTime}:00`;
    const endDateTime = `${data.date}T${data.endTime}:00`;

    // Conflict check
    setIsCheckingConflict(true);
    setConflictMessages([]);
    try {
      const conflict = await examApi.checkConflict({
        teacherId: data.teacherId,
        classroomId: data.classroomId,
        startDateTime,
        endDateTime,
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

    const dto: CreateExamSessionDto = {
      courseId: data.courseId,
      classroomId: data.classroomId,
      semesterId,
      examType,
      startDateTime,
      endDateTime,
      teacherId: data.teacherId,
    };

    try {
      await onSubmit(dto);
      reset();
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
      title={`${typeConfig.label} ${t('admin.examScheduler.addExam')}`}
      size="xl"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        {/* Ders Secimi */}
        <FormField label={t('common.course')} error={errors.courseId?.message} required>
          <Controller
            name="courseId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={(val) => field.onChange(val)}
                options={courseOptions}
                placeholder={t('admin.examScheduler.selectCourse')}
                searchable
              />
            )}
          />
        </FormField>

        {/* Tarih */}
        <FormField label={t('admin.examScheduler.date')} error={errors.date?.message} required>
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
                placeholder={t('admin.examScheduler.selectDate')}
                minDate={minDate}
                maxDate={maxDate}
              />
            )}
          />
        </FormField>

        {/* Saat Araligi */}
        <div className="grid grid-cols-2 gap-4">
          <FormField label={t('admin.examScheduler.startTime')} error={errors.startTime?.message} required>
            <Controller
              name="startTime"
              control={control}
              render={({ field }) => (
                <TimePicker
                  value={field.value}
                  onChange={field.onChange}
                  onTabOut={() => endTimePickerRef.current?.click()}
                  variant="glass"
                  size="md"
                  placeholder="09:00"
                />
              )}
            />
          </FormField>

          <FormField label={t('admin.examScheduler.endTime')} error={errors.endTime?.message} required>
            <Controller
              name="endTime"
              control={control}
              render={({ field }) => (
                <TimePicker
                  ref={endTimePickerRef}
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
        <FormField label={t('admin.examScheduler.classroom')} error={errors.classroomId?.message} required>
          <Controller
            name="classroomId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={(val) => field.onChange(val)}
                options={classroomOptions}
                placeholder={t('admin.examScheduler.selectClassroom')}
                searchable
              />
            )}
          />
        </FormField>

        {/* Ogretmen */}
        <FormField label={t('admin.examScheduler.invigilator')} required error={errors.teacherId?.message}>
          <Controller
            name="teacherId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={(val) => field.onChange(val)}
                options={teacherOptions}
                placeholder={t('admin.examScheduler.selectTeacher')}
                searchable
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
                <p className="text-sm font-medium text-red-700 dark:text-red-300 mb-1">{t('admin.examScheduler.conflictDetected')}</p>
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
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading || isCheckingConflict}>
            {isCheckingConflict ? (
              <>
                <Spinner size="sm" className="mr-2" />
                {t('admin.examScheduler.checking')}
              </>
            ) : isLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                {t('admin.examScheduler.creating')}
              </>
            ) : (
              t('admin.examScheduler.create')
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
