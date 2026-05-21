'use client';

import { useTranslation } from '@/hooks/useTranslation';

import {
 useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Settings,
  Check,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { AbsenceLimitInput } from '@/components/molecules/AbsenceLimitInput';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { coursesApi, scheduleApi } from '@/services/api';
import { useSemesters, useCurrentSemester } from '@/hooks/useSemesters';
import { toast } from '@/components/molecules/Toast';
import { calculateSemesterWeeks } from '@/utils/semester';

import SessionTemplatesEditor from './SessionTemplatesEditor';
import type {
  Teacher,
  Classroom,
  CreateCourseFormData,
  CreateCourseDto,
} from '../types';
import {
  createCourseSchema,
  CREATE_COURSE_STEPS,
  DAYS_OF_WEEK,
} from '../types';

interface CreateCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  teachers: Teacher[];
  classrooms: Classroom[];
}

export default function CreateCourseModal({
  isOpen,
  onClose,
  onSuccess,
  teachers,
  classrooms,
}: CreateCourseModalProps) {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(0);
  const queryClient = useQueryClient();
  const { semesters } = useSemesters();
  const { currentSemester } = useCurrentSemester();

  const {
    control,
    register,
    handleSubmit,
    watch,
    trigger,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateCourseFormData>({
    resolver: zodResolver(createCourseSchema),
    defaultValues: {
      courseCode: '',
      courseName: '',
      teacherId: undefined,
      semesterId: undefined,
      sessionTemplates: [
        {
          sessionType: 'Theoretical',
          dayOfWeek: 1,
          classroomId: classrooms[0]?.id || 0,
          startTime: '09:00',
          endTime: '10:00',
        },
      ],
      theoreticalAbsenceLimit: null,
      practicalAbsenceLimit: null,
      theoreticalAbsenceLimitPercentage: null,
      practicalAbsenceLimitPercentage: null,
    },
    mode: 'onChange',
  });

  useEffect(() => {
    if (currentSemester?.id && isOpen) {
      setValue('semesterId', currentSemester.id, { shouldValidate: false });
    }
  }, [currentSemester?.id, isOpen, setValue]);

  const formValues = watch();

  const createMutation = useMutation({
    mutationFn: (data: CreateCourseFormData) => {

      const dto: CreateCourseDto = {
        courseCode: data.courseCode,
        courseName: data.courseName,
        teacherId: data.teacherId,
        semesterId: data.semesterId,
        sessionTemplates: data.sessionTemplates,
        absenceLimits: {
          theoreticalAbsenceLimit: data.theoreticalAbsenceLimit ?? undefined,
          practicalAbsenceLimit: data.practicalAbsenceLimit ?? undefined,
          theoreticalAbsenceLimitPercentage: data.theoreticalAbsenceLimitPercentage ?? undefined,
          practicalAbsenceLimitPercentage: data.practicalAbsenceLimitPercentage ?? undefined,
        },
      };
      return coursesApi.create(dto);
    },
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      toast.success(t('admin.courseCreatedSuccess'));
      handleClose();
      onSuccess();
    },
    onError: (error: any) => {

      toast.error(error.response?.data?.error || error.response?.data?.message || t('admin.courseCreatedError'));
    },
  });

  const validateStep = async (step: number): Promise<boolean> => {
  
    switch (step) {
      case 0:
        return await trigger(['courseCode', 'courseName', 'teacherId', 'semesterId']);
      case 1: {
        const isFormValid = await trigger('sessionTemplates');
        if (!isFormValid) return false;

        const templates = formValues.sessionTemplates;
        const teacherId = formValues.teacherId;
        if (!templates?.length || !teacherId) return true;

        for (let i = 0; i < templates.length; i++) {
          for (let j = i + 1; j < templates.length; j++) {
            const a = templates[i]!;
            const b = templates[j]!;
            if (a.dayOfWeek === b.dayOfWeek && a.startTime < b.endTime && a.endTime > b.startTime) {
              const dayLabel = DAYS_OF_WEEK.find(d => d.value === a.dayOfWeek)?.label || '';
              toast.error(
                t('admin.sessionConflictInside', { i1: i + 1, i2: j + 1, day: dayLabel, startTime1: a.startTime, endTime1: a.endTime, startTime2: b.startTime, endTime2: b.endTime })
              );
              return false;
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
              teacherId,
            });
            if (result.hasConflict) {
              toast.error(result.conflictMessages?.[0] || t('admin.courseConflictDetected'));
              return false;
            }
          }
        } catch {
        }
        return true;
      }
      case 2:
        return true;
      default:
        return false;
    }
  };

  const handleNext = async () => {
  
    const isValid = await validateStep(currentStep);
    if (isValid && currentStep < CREATE_COURSE_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
  
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleClose = () => {
  
    reset();
    setCurrentStep(0);
    onClose();
  };

  const onSubmit = handleSubmit((data) => {
  
    createMutation.mutate(data);
  });

  const teacherOptions = teachers.map((t) => ({
    value: t.id.toString(),
    label: `${t.firstName} ${t.lastName}`,
  }));

  const selectedTeacher = teachers.find((t) => t.id === formValues.teacherId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t('admin.createCourseTitle')}
      size="5xl"
    >
      <div className="space-y-6">
        {}
        <div className="flex items-center justify-between">
          {CREATE_COURSE_STEPS.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div
                className={`
                  flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors
                  ${currentStep > index
                    ? 'bg-mtu-turquoise-500 border-mtu-turquoise-500 text-white'
                    : currentStep === index
                      ? 'border-mtu-turquoise-500 text-mtu-turquoise-400'
                      : 'border-mtu-navy-200/30 dark:border-white/20 text-mtu-gray-500'
                  }
                `}
              >
                {currentStep > index ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <span className="text-sm font-medium">{index + 1}</span>
                )}
              </div>
              <div className="ml-3 hidden sm:block">
                <p
                  className={`text-sm font-medium ${currentStep >= index ? 'text-mtu-navy-800 dark:text-white' : 'text-mtu-gray-500'
                    }`}
                >
                  {step.title}
                </p>
                <p className="text-xs text-mtu-gray-500">{step.description}</p>
              </div>
              {index < CREATE_COURSE_STEPS.length - 1 && (
                <div
                  className={`w-12 sm:w-24 h-0.5 mx-2 sm:mx-4 ${currentStep > index ? 'bg-mtu-turquoise-500' : 'bg-mtu-navy-200/30 dark:bg-white/20'
                    }`}
                />
              )}
            </div>
          ))}
        </div>

        <form onSubmit={onSubmit}>
          <AnimatePresence mode="wait">
            {}
            {currentStep === 0 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <GlassCard variant="default" padding="lg">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 shadow-sm">
                      <BookOpen className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">{t('admin.basicInfo')}</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      label={t('courses.semesterCurrent')}
                      error={errors.semesterId?.message}
                      required
                    >
                      <Controller
                        name="semesterId"
                        control={control}
                        render={({ field }) => (
                          <Select
                            variant="glass-light"
                            value={field.value?.toString() || ''}
                            onChange={(val) => {
                              const strVal = typeof val === 'number' ? val.toString() : val;
                              const parsed = parseInt(strVal, 10);
                              if (!Number.isNaN(parsed)) {
                                field.onChange(parsed);
                              }
                            }}
                            options={[
                              { value: '', label: t('courses.semesterSelect') },
                              ...semesters
                                .filter(s => s.isActive)
                                .map(s => ({
                                  value: s.id.toString(),
                                  label: `${s.name}${s.isCurrent ? ' (Aktif)' : ''}`,
                                })),
                            ]}
                          />
                        )}
                      />
                    </FormField>

                    <FormField
                      label={t('admin.courseCode')}
                      error={errors.courseCode?.message}
                      required
                    >
                      <Input
                        variant="glass-light"
                        glow
                        {...register('courseCode')}
                        placeholder={t('admin.courseCodePlaceholder')}
                      />
                    </FormField>

                    <FormField
                      label={t('admin.courseTeacher')}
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
                              { value: '', label: t('admin.selectTeacher') },
                              ...teacherOptions,
                            ]}
                          />
                        )}
                      />
                    </FormField>

                    <FormField
                      label={t('admin.courseName')}
                      error={errors.courseName?.message}
                      required
                    >
                      <Input
                        variant="glass-light"
                        glow
                        {...register('courseName')}
                        placeholder={t('admin.courseNamePlaceholder')}
                      />
                    </FormField>
                  </div>
                </GlassCard>
              </motion.div>
            )}

            {}
            {currentStep === 1 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <GlassCard variant="colored" padding="lg">
                  <SessionTemplatesEditor
                    control={control}
                    errors={errors}
                    classrooms={classrooms}
                    setValue={setValue}
                    teacherId={formValues.teacherId}
                  />
                </GlassCard>
              </motion.div>
            )}

            {}
            {currentStep === 2 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <GlassCard variant="default" padding="lg">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 shadow-sm">
                      <Settings className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">
                      {t('admin.absenceLimits')}
                    </h3>
                  </div>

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
                        {hasTheoretical && (
                          <AbsenceLimitInput
                            label={t('admin.theoreticalAbsenceLimit')}
                            countFieldName="theoreticalAbsenceLimit"
                            percentageFieldName="theoreticalAbsenceLimitPercentage"
                            control={control}
                            setValue={setValue}
                            sessionCount={theoreticalCount}
                            weeksPerSemester={semesterWeeks}
                            defaultMode="percentage"
                          />
                        )}

                        {hasPractical && (
                          <AbsenceLimitInput
                            label={t('admin.practicalAbsenceLimit')}
                            countFieldName="practicalAbsenceLimit"
                            percentageFieldName="practicalAbsenceLimitPercentage"
                            control={control}
                            setValue={setValue}
                            sessionCount={practicalCount}
                            weeksPerSemester={semesterWeeks}
                            defaultMode="percentage"
                          />
                        )}

                        {!hasTheoretical && !hasPractical && (
                          <div className="text-mtu-gray-400 text-center py-4">
                            {t('admin.helpText')}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </GlassCard>

                {}
                <GlassCard variant="colored" padding="lg">
                  <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white mb-4">{t('admin.summary')}</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.courseCode')}:</span>
                      <span className="text-mtu-navy-700 dark:text-white font-medium">
                        {formValues.courseCode || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.courseName')}:</span>
                      <span className="text-mtu-navy-700 dark:text-white font-medium">
                        {formValues.courseName || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.courseTeacher')}:</span>
                      <span className="text-mtu-navy-700 dark:text-white font-medium">
                        {selectedTeacher
                          ? `${selectedTeacher.firstName} ${selectedTeacher.lastName}`
                          : '-'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.sessionsCount')}:</span>
                      <Badge variant="primary" size="sm">
                        {formValues.sessionTemplates?.length || 0} {t('admin.sessionTemplates')}
                      </Badge>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>

          {}
          <div className="flex justify-between mt-6 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={currentStep === 0 ? handleClose : handleBack}

            >
              {currentStep === 0 ? (
                t('admin.cancelBtn')
              ) : (
                <>
                  {t('admin.previousStep')}
                </>
              )}
            </Button>

            {currentStep < CREATE_COURSE_STEPS.length - 1 ? (
              <Button type="button" variant="primary" onClick={handleNext}>
                {t('admin.nextStep')}

              </Button>
            ) : (
              <Button
                type="submit"
                variant="primary"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? (
                  <>
                    <Spinner size="sm" className="mr-2" />
                    {t('admin.creating')}
                  </>
                ) : (
                  <>
                    {t('admin.createBtn')}
                  </>
                )}
              </Button>
            )}
          </div>
        </form>
      </div>
    </Modal>
  );
}

