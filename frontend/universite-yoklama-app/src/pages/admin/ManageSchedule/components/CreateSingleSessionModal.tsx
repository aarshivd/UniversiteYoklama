'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, BookOpen, Check, User } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { TimePicker } from '@/components/atoms/TimePicker';
import { DatePicker } from '@/components/atoms/DatePicker';
import { coursesApi, scheduleApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { format, parse } from 'date-fns';

import type { SingleSessionFormData } from '../types';
import { singleSessionSchema } from '../types';
import type { CreateSingleSessionDto } from '@/types/course.types';

interface CreateSingleSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  courses: { id: number; courseCode: string; courseName: string; teacherId: number }[];
  classrooms: { id: number; name: string; buildingName: string }[];
  teachers: { id: number; fullName: string }[];
}

export default function CreateSingleSessionModal({
  isOpen,
  onClose,
  onSuccess,
  courses,
  classrooms,
  teachers,
}: CreateSingleSessionModalProps) {
  const queryClient = useQueryClient();
  const [isCheckingConflict, setIsCheckingConflict] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SingleSessionFormData>({
    resolver: zodResolver(singleSessionSchema),
    defaultValues: {
      courseId: undefined,
      classroomId: undefined,
      date: '',
      startTime: '09:00',
      endTime: '10:00',
      sessionType: 'Theoretical',
      teacherId: undefined,
    },
  });

  // Auto-fill teacher when course changes
  const watchedCourseId = watch('courseId');
  useEffect(() => {
    if (watchedCourseId) {
      const course = courses.find((c) => c.id === watchedCourseId);
      if (course) {
        setValue('teacherId', course.teacherId);
      }
    }
  }, [watchedCourseId, courses, setValue]);

  const createMutation = useMutation({
    mutationFn: async (data: SingleSessionFormData) => {
      const course = courses.find((c) => c.id === data.courseId);
      if (!course) throw new Error('Ders bulunamadı');

      // Önce çakışma kontrolü
      const effectiveTeacherId = data.teacherId || course.teacherId;
      setIsCheckingConflict(true);
      try {
        const conflictCheck = await scheduleApi.checkSingleSessionConflict({
          date: data.date,
          startTime: data.startTime,
          endTime: data.endTime,
          classroomId: data.classroomId,
          teacherId: effectiveTeacherId,
          courseId: data.courseId,
        });

        if (conflictCheck.hasConflict) {
          const messages = conflictCheck.conflictMessages || [];
          throw new Error(
            messages.length > 0
              ? `Çakışma tespit edildi: ${messages.join('; ')}`
              : 'Çakışma tespit edildi'
          );
        }
      } finally {
        setIsCheckingConflict(false);
      }

      // Tek seferlik oturum oluştur
      const createDto: CreateSingleSessionDto = {
        sessionType: data.sessionType,
        date: data.date,
        classroomId: data.classroomId,
        startTime: data.startTime,
        endTime: data.endTime,
        teacherId: data.teacherId !== course.teacherId ? data.teacherId : undefined,
      };

      return coursesApi.createSingleSession(data.courseId, createDto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-courses-schedule'] });
      toast.success('Tek seferlik oturum başarıyla oluşturuldu');
      reset();
      onSuccess();
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Oturum oluşturulurken bir hata oluştu');
    },
  });

  const onSubmit = (data: SingleSessionFormData) => {
    createMutation.mutate(data);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  // Course ve classroom options
  const courseOptions = courses.map((c) => ({
    value: c.id,
    label: `${c.courseCode} - ${c.courseName}`,
  }));

  const classroomOptions = classrooms.map((cl) => ({
    value: cl.id,
    label: cl.name,
  }));

  const teacherOptions = teachers.map((t) => ({
    value: t.id,
    label: t.fullName,
  }));

  const sessionTypeOptions = [
    { value: 'Theoretical', label: 'Teorik' },
    { value: 'Practical', label: 'Uygulama' },
  ];

  const isLoading = createMutation.isPending || isCheckingConflict;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Tek Seferlik Oturum Oluştur" size="xl">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Ders Seçimi */}
        <FormField label="Ders" error={errors.courseId?.message} required>
          <Controller
            name="courseId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={(val) => field.onChange(val)}
                options={courseOptions}
                placeholder="Ders seçin"
                icon={<BookOpen className="w-4 h-4" />}
                searchable
              />
            )}
          />
        </FormField>

        {/* Tarih */}
        <FormField label="Tarih" error={errors.date?.message} required>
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
                placeholder="Oturum tarihini seçin"
                minDate={new Date()}
              />
            )}
          />
        </FormField>

        {/* Saat Aralığı */}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Başlangıç Saati" error={errors.startTime?.message} required>
            <Controller
              name="startTime"
              control={control}
              render={({ field }) => (
                <TimePicker
                  value={field.value}
                  onChange={field.onChange}
                  variant="glass"
                  size="md"
                  icon={<Clock className="w-4 h-4" />}
                  placeholder="09:00"
                />
              )}
            />
          </FormField>

          <FormField label="Bitiş Saati" error={errors.endTime?.message} required>
            <Controller
              name="endTime"
              control={control}
              render={({ field }) => (
                <TimePicker
                  value={field.value}
                  onChange={field.onChange}
                  variant="glass"
                  size="md"
                  icon={<Clock className="w-4 h-4" />}
                  placeholder="10:00"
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
                placeholder="Derslik seçin"
                searchable
              />
            )}
          />
        </FormField>

        {/* Öğretmen */}
        {watchedCourseId && (
          <FormField label="Öğretmen">
            <Controller
              name="teacherId"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={(val) => field.onChange(val)}
                  options={teacherOptions}
                  placeholder="Öğretmen seçin"
                  icon={<User className="w-4 h-4" />}
                  searchable
                />
              )}
            />
          </FormField>
        )}

        {/* Oturum Tipi */}
        <FormField label="Oturum Tipi" error={errors.sessionType?.message} required>
          <Controller
            name="sessionType"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={(val) => field.onChange(val)}
                options={sessionTypeOptions}
                placeholder="Oturum tipi seçin"
              />
            )}
          />
        </FormField>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isLoading}>
            İptal
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                {isCheckingConflict ? 'Kontrol ediliyor...' : 'Oluşturuluyor...'}
              </>
            ) : (
              <>
                Oluştur
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
