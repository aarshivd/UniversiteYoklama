'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Settings } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { AbsenceLimitInput } from '@/components/molecules/AbsenceLimitInput';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { coursesApi, scheduleApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { useCurrentSemester } from '@/hooks/useSemesters';
import { calculateSemesterWeeks } from '@/utils/semester';

import SessionTemplatesEditor from './SessionTemplatesEditor';
import type { Course, Teacher, Classroom, UpdateCourseFormData, UpdateCourseDto } from '../types';
import { updateCourseSchema, DAYS_OF_WEEK } from '../types';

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
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { currentSemester } = useCurrentSemester();

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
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
      theoreticalAbsenceLimitPercentage: course.theoreticalAbsenceLimitPercentage,
      practicalAbsenceLimitPercentage: course.practicalAbsenceLimitPercentage,
    },
    mode: 'onChange',
  });

  const formValues = watch();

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
      theoreticalAbsenceLimitPercentage: course.theoreticalAbsenceLimitPercentage,
      practicalAbsenceLimitPercentage: course.practicalAbsenceLimitPercentage,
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
          theoreticalAbsenceLimitPercentage: data.theoreticalAbsenceLimitPercentage ?? undefined,
          practicalAbsenceLimitPercentage: data.practicalAbsenceLimitPercentage ?? undefined,
        },
      };
      return coursesApi.update(course.id, dto);
    },
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      toast.success(t('admin.courseUpdatedSuccess'));
      onClose();
      onSuccess();
    },
    onError: (error: any) => {

      toast.error(error.response?.data?.error || error.response?.data?.message || t('admin.courseUpdatedError'));
    },
  });

  const onSubmit = handleSubmit(async (data) => {
  
    if (data.sessionTemplates?.length && data.teacherId) {
      const templates = data.sessionTemplates;
      for (let i = 0; i < templates.length; i++) {
        for (let j = i + 1; j < templates.length; j++) {
          const a = templates[i]!;
          const b = templates[j]!;
          if (a.dayOfWeek === b.dayOfWeek && a.startTime < b.endTime && a.endTime > b.startTime) {
            const dayLabel = DAYS_OF_WEEK.find(d => d.value === a.dayOfWeek)?.label || '';
            toast.error(
              `Oturum ${i + 1} ve Oturum ${j + 1} çakışıyor: ${dayLabel} ${a.startTime}-${a.endTime} ile ${b.startTime}-${b.endTime}`
            );
            return;
          }
        }
      }

      try {
        for (const template of templates) {
          const result = await scheduleApi.checkTemplateConflict({
            dayOfWeek: template.dayOfWeek,
            startTime: template.startTime,
            endTime: template.endTime,
            classroomId: template.classroomId,
            sessionType: template.sessionType,
            teacherId: data.teacherId,
            courseId: course.id,
          });
          if (result.hasConflict) {
            toast.error(result.conflictMessages?.[0] || t('admin.courseConflictDetected'));
            return;
          }
        }
      } catch {
      }
    }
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
      title={t('admin.editCourseTitle')}
      size="5xl"
    >
      <form onSubmit={onSubmit} className="space-y-6">
        {}
        <GlassCard variant="default" padding="lg">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 shadow-sm">
                <BookOpen className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">Temel Bilgiler</h3>
            </div>
            {}
            {course.semesterName && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-mtu-navy-50/60 dark:bg-mtu-navy-700/40 border border-mtu-navy-200/30 dark:border-white/10">
                <span className="text-xs uppercase tracking-wider text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.semesterCurrent')}</span>
                <span className="text-sm font-semibold text-mtu-navy-800 dark:text-white">{course.semesterName}</span>
              </div>
            )}
          </div>
          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-4 -mt-3">
            {t('courses.semesterCannotChange')}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Ders Kodu"
              error={errors.courseCode?.message}
              required
            >
              <Input variant="glass-light" glow {...register('courseCode')} placeholder="BIL101" />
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
                    variant="glass-light"
                    searchable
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
            <Input variant="glass-light" glow {...register('courseName')} placeholder="Programlamaya Giriş" />
          </FormField>
        </GlassCard>

        {}
        <GlassCard variant="colored" padding="lg" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <SessionTemplatesEditor
            control={control as any}
            errors={errors as any}
            classrooms={classrooms}
            setValue={setValue as any}
            teacherId={course.teacherId}
            courseId={course.id}
          />
        </GlassCard>

        {}
        <GlassCard variant="default" padding="lg" className="border border-mtu-gold-200/30 dark:border-mtu-gold-500/20">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 shadow-sm">
              <Settings className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">
              Devamsızlık Limitleri
            </h3>
          </div>

          {}
          {(() => {
  
            const hasTheoretical = formValues.sessionTemplates?.some(
              st => st.sessionType === 'Theoretical'
            );
            const hasPractical = formValues.sessionTemplates?.some(
              st => st.sessionType === 'Practical'
            );

            const theoreticalCount = formValues.sessionTemplates?.filter(
              st => st.sessionType === 'Theoretical'
            ).length || 0;
            const practicalCount = formValues.sessionTemplates?.filter(
              st => st.sessionType === 'Practical'
            ).length || 0;
            const semesterWeeks = calculateSemesterWeeks(currentSemester);

            return (
              <div className="space-y-6">
                {}
                {hasTheoretical && (
                  <AbsenceLimitInput
                    label="Teorik Devamsızlık Limiti"
                    countFieldName="theoreticalAbsenceLimit"
                    percentageFieldName="theoreticalAbsenceLimitPercentage"
                    control={control}
                    setValue={setValue}
                    sessionCount={theoreticalCount}
                    weeksPerSemester={semesterWeeks}
                  />
                )}

                {}
                {hasPractical && (
                  <AbsenceLimitInput
                    label="Uygulama Devamsızlık Limiti"
                    countFieldName="practicalAbsenceLimit"
                    percentageFieldName="practicalAbsenceLimitPercentage"
                    control={control}
                    setValue={setValue}
                    sessionCount={practicalCount}
                    weeksPerSemester={semesterWeeks}
                  />
                )}

                {}
                {!hasTheoretical && !hasPractical && (
                  <div className="text-mtu-gray-400 text-center py-4">
                    Devamsızlık limiti ayarlamak için önce oturum şablonu ekleyin.
                  </div>
                )}
              </div>
            );
          })()}
        </GlassCard>

        {}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="success"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Güncelleniyor...
              </>
            ) : (
              <>
              
                Güncelle
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

