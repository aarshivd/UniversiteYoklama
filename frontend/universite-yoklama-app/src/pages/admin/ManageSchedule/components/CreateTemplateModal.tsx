'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, BookOpen, Check } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { TimePicker } from '@/components/atoms/TimePicker';
import { coursesApi, scheduleApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

import type { SessionTemplateFormData } from '../types';
import { sessionTemplateSchema, DAYS_OF_WEEK } from '../types';

interface CreateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  courses: { id: number; courseCode: string; courseName: string; teacherId: number }[];
  classrooms: { id: number; name: string; buildingName: string }[];
  defaultDayOfWeek?: number;
  defaultHour?: number;
}

export default function CreateTemplateModal({
  isOpen,
  onClose,
  onSuccess,
  courses,
  classrooms,
  defaultDayOfWeek = 1,
  defaultHour = 9,
}: CreateTemplateModalProps) {
  const queryClient = useQueryClient();
  const [isCheckingConflict, setIsCheckingConflict] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SessionTemplateFormData>({
    resolver: zodResolver(sessionTemplateSchema),
    defaultValues: {
      courseId: undefined,
      classroomId: undefined,
      dayOfWeek: defaultDayOfWeek,
      startTime: `${defaultHour.toString().padStart(2, '0')}:00`,
      endTime: `${(defaultHour + 1).toString().padStart(2, '0')}:00`,
      sessionType: 'Theoretical',
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: SessionTemplateFormData) => {
      // Önce dersi al
      const course = await coursesApi.getById(data.courseId);
      if (!course) throw new Error('Ders bulunamadı');

      // Yeni şablonu ekle
      const newTemplate = {
        sessionType: data.sessionType,
        dayOfWeek: data.dayOfWeek,
        classroomId: data.classroomId,
        startTime: data.startTime,
        endTime: data.endTime,
      };

      // Dersi güncelle (yeni şablonla birlikte)
      const updateDto = {
        courseCode: course.courseCode,
        courseName: course.courseName,
        teacherId: course.teacherId,
        sessionTemplates: [
          ...course.sessionTemplates.map((t) => ({
            sessionType: t.sessionType,
            dayOfWeek: t.dayOfWeek,
            classroomId: t.classroomId,
            startTime: t.startTime,
            endTime: t.endTime,
          })),
          newTemplate,
        ],
        absenceLimits: {
          theoreticalAbsenceLimit: course.theoreticalAbsenceLimit,
          practicalAbsenceLimit: course.practicalAbsenceLimit,
        },
      };

      return coursesApi.update(course.id, updateDto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-courses-schedule'] });
      toast.success('Oturum şablonu başarıyla oluşturuldu');
      handleClose();
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Oturum şablonu oluşturulamadı');
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = handleSubmit(async (data) => {
    // Çakışma kontrolü
    const course = courses.find(c => c.id === data.courseId);
    if (course) {
      setIsCheckingConflict(true);
      try {
        const result = await scheduleApi.checkTemplateConflict({
          dayOfWeek: data.dayOfWeek,
          startTime: data.startTime,
          endTime: data.endTime,
          classroomId: data.classroomId,
          sessionType: data.sessionType,
          teacherId: course.teacherId,
        });
        if (result.hasConflict) {
          toast.error(result.conflictMessages?.[0] || 'Oturum çakışması tespit edildi');
          setIsCheckingConflict(false);
          return;
        }
      } catch {
        // API hatası durumunda backend kontrolüne bırak
      }
      setIsCheckingConflict(false);
    }

    createMutation.mutate(data);
  });

  const courseOptions = [
    { value: '', label: 'Ders seçin...' },
    ...courses.map((c) => ({
      value: c.id.toString(),
      label: `${c.courseCode} - ${c.courseName}`,
    })),
  ];

  const classroomOptions = [
    { value: '', label: 'Derslik seçin...' },
    ...classrooms.map((c) => ({
      value: c.id.toString(),
      label: `${c.name} - ${c.buildingName}`,
    })),
  ];

  const dayOptions = DAYS_OF_WEEK.slice(0, 7).map((d) => ({
    value: d.value.toString(),
    label: d.label,
  }));

  const sessionTypeOptions = [
    { value: 'Theoretical', label: 'Teorik' },
    { value: 'Practical', label: 'Uygulama' },
  ];

  const isSubmitting = createMutation.isPending || isCheckingConflict;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Yeni Oturum Şablonu"
      size="lg"
    >
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Course Selection */}
        <GlassCard variant="light" padding="lg" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
              <BookOpen className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">Ders Bilgileri</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Ders"
              error={errors.courseId?.message}
              required
            >
              <Controller
                name="courseId"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value?.toString() || ''}
                    onChange={(val) => {
                      const strVal = typeof val === 'number' ? val.toString() : val;
                      field.onChange(strVal ? Number.parseInt(strVal, 10) : undefined);
                    }}
                    options={courseOptions}
                  />
                )}
              />
            </FormField>

            <FormField
              label="Oturum Tipi"
              error={errors.sessionType?.message}
              required
            >
              <Controller
                name="sessionType"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onChange={(val) => field.onChange(val)}
                    options={sessionTypeOptions}
                  />
                )}
              />
            </FormField>
          </div>
        </GlassCard>

        {/* Time & Location */}
        <GlassCard variant="light" padding="lg" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-xl bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10">
              <Clock className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-300" />
            </div>
            <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">Zaman ve Konum</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <FormField
              label="Gün"
              error={errors.dayOfWeek?.message}
              required
            >
              <Controller
                name="dayOfWeek"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value.toString()}
                    onChange={(val) => {
                      const strVal = typeof val === 'number' ? val.toString() : val;
                      field.onChange(Number.parseInt(strVal, 10));
                    }}
                    options={dayOptions}
                  />
                )}
              />
            </FormField>

            <FormField
              label="Başlangıç"
              error={errors.startTime?.message}
              required
            >
              <Controller
                name="startTime"
                control={control}
                render={({ field }) => (
                  <TimePicker
                    value={field.value}
                    onChange={(time) => field.onChange(time)}
                    variant="glass"
                    size="sm"
                    format="24h"
                    step={15}
                    placeholder="09:00"
                  />
                )}
              />
            </FormField>

            <FormField
              label="Bitiş"
              error={errors.endTime?.message}
              required
            >
              <Controller
                name="endTime"
                control={control}
                render={({ field }) => (
                  <TimePicker
                    value={field.value}
                    onChange={(time) => field.onChange(time)}
                    variant="glass"
                    size="sm"
                    format="24h"
                    step={15}
                    placeholder="10:00"
                  />
                )}
              />
            </FormField>
          </div>

          <FormField
            label="Derslik"
            error={errors.classroomId?.message}
            required
          >
            <Controller
              name="classroomId"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value?.toString() || ''}
                  onChange={(val) => {
                    const strVal = typeof val === 'number' ? val.toString() : val;
                    field.onChange(strVal ? Number.parseInt(strVal, 10) : undefined);
                  }}
                  options={classroomOptions}
                />
              )}
            />
          </FormField>
        </GlassCard>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Spinner size="sm" className="mr-2" />
                {isCheckingConflict ? 'Kontrol ediliyor...' : 'Oluşturuluyor...'}
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                Oluştur
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
