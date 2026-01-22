'use client';

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Check } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { coursesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

import SessionTemplatesEditor from './SessionTemplatesEditor';
import type { Course, Teacher, Classroom, UpdateCourseFormData, UpdateCourseDto } from '../types';
import { updateCourseSchema } from '../types';

interface EditCourseModalProps {
  course: Course;
  onClose: () => void;
  onSuccess: () => void;
  teachers: Teacher[];
  classrooms: Classroom[];
}

export default function EditCourseModal({
  course,
  onClose,
  onSuccess,
  teachers,
  classrooms,
}: EditCourseModalProps) {
  const queryClient = useQueryClient();

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateCourseFormData>({
    resolver: zodResolver(updateCourseSchema),
    defaultValues: {
      courseCode: course.courseCode,
      courseName: course.courseName,
      teacherId: course.teacherId,
      sessionTemplates: course.sessionTemplates?.map((t) => ({
        sessionType: t.sessionType,
        dayOfWeek: t.dayOfWeek,
        classroomId: t.classroomId,
        startTime: t.startTime,
        endTime: t.endTime,
      })) || [],
      theoreticalAbsenceLimit: course.theoreticalAbsenceLimit,
      practicalAbsenceLimit: course.practicalAbsenceLimit,
    },
    mode: 'onChange',
  });

  useEffect(() => {
    reset({
      courseCode: course.courseCode,
      courseName: course.courseName,
      teacherId: course.teacherId,
      sessionTemplates: course.sessionTemplates?.map((t) => ({
        sessionType: t.sessionType,
        dayOfWeek: t.dayOfWeek,
        classroomId: t.classroomId,
        startTime: t.startTime,
        endTime: t.endTime,
      })) || [],
      theoreticalAbsenceLimit: course.theoreticalAbsenceLimit,
      practicalAbsenceLimit: course.practicalAbsenceLimit,
    });
  }, [course, reset]);

  const updateMutation = useMutation({
    mutationFn: (data: UpdateCourseFormData) => {
      const dto: UpdateCourseDto = {
        courseCode: data.courseCode,
        courseName: data.courseName,
        teacherId: data.teacherId,
        sessionTemplates: data.sessionTemplates,
        absenceLimits: {
          theoreticalAbsenceLimit: data.theoreticalAbsenceLimit ?? undefined,
          practicalAbsenceLimit: data.practicalAbsenceLimit ?? undefined,
        },
      };
      return coursesApi.update(course.id, dto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      toast.success('Ders başarıyla güncellendi');
      onClose();
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Ders güncellenemedi');
    },
  });

  const onSubmit = handleSubmit((data) => {
    updateMutation.mutate(data);
  });

  const teacherOptions = teachers.map((t) => ({
    value: t.id.toString(),
    label: `${t.firstName} ${t.lastName}`,
  }));

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Ders Düzenle"
      size="xl"
    >
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Basic Info */}
        <GlassCard variant="light" padding="lg">
          <div className="flex items-center gap-3 mb-6">
            <BookOpen className="w-5 h-5 text-mtu-turquoise-400" />
            <h3 className="text-lg font-semibold text-white">Temel Bilgiler</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Ders Kodu"
              error={errors.courseCode?.message}
              required
            >
              <Input {...register('courseCode')} placeholder="BIL101" />
            </FormField>

            <FormField
              label="Öğretmen"
              error={errors.teacherId?.message}
              required
            >
              <Controller
                name="teacherId"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value?.toString() || ''}
                    onChange={(val) => {
                      const strVal = typeof val === 'number' ? val.toString() : val;
                      const parsed = parseInt(strVal, 10);
                      if (!Number.isNaN(parsed)) {
                        field.onChange(parsed);
                      }
                    }}
                    options={[
                      { value: '', label: 'Öğretmen seçin...' },
                      ...teacherOptions,
                    ]}
                  />
                )}
              />
            </FormField>
          </div>

          <FormField
            label="Ders Adı"
            error={errors.courseName?.message}
            required
          >
            <Input {...register('courseName')} placeholder="Programlamaya Giriş" />
          </FormField>
        </GlassCard>

        {/* Session Templates */}
        <GlassCard variant="light" padding="lg">
          <SessionTemplatesEditor
            control={control}
            errors={errors}
            classrooms={classrooms}
          />
        </GlassCard>

        {/* Absence Limits */}
        <GlassCard variant="light" padding="lg">
          <h3 className="text-lg font-semibold text-white mb-4">
            Devamsızlık Limitleri
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Teorik Devamsızlık Limiti">
              <Controller
                name="theoreticalAbsenceLimit"
                control={control}
                render={({ field }) => (
                  <Input
                    type="number"
                    min={0}
                    max={20}
                    value={field.value || ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? parseInt(e.target.value, 10) : null
                      )
                    }
                    placeholder="4"
                  />
                )}
              />
            </FormField>

            <FormField label="Uygulama Devamsızlık Limiti">
              <Controller
                name="practicalAbsenceLimit"
                control={control}
                render={({ field }) => (
                  <Input
                    type="number"
                    min={0}
                    max={20}
                    value={field.value || ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? parseInt(e.target.value, 10) : null
                      )
                    }
                    placeholder="3"
                  />
                )}
              />
            </FormField>
          </div>
        </GlassCard>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="border-white/20"
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Güncelleniyor...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                Güncelle
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
