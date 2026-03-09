'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Settings,
  ChevronLeft,
  ChevronRight,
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
import { toast } from '@/components/molecules/Toast';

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
  const [currentStep, setCurrentStep] = useState(0);
  const queryClient = useQueryClient();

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

  const formValues = watch();

  const createMutation = useMutation({
    mutationFn: (data: CreateCourseFormData) => {
      const dto: CreateCourseDto = {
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
      return coursesApi.create(dto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      toast.success('Ders başarıyla oluşturuldu');
      handleClose();
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Ders oluşturulamadı');
    },
  });

  const validateStep = async (step: number): Promise<boolean> => {
    switch (step) {
      case 0:
        return await trigger(['courseCode', 'courseName', 'teacherId']);
      case 1: {
        const isFormValid = await trigger('sessionTemplates');
        if (!isFormValid) return false;

        // Çakışma kontrolü
        const templates = formValues.sessionTemplates;
        const teacherId = formValues.teacherId;
        if (!templates?.length || !teacherId) return true;

        // Ders-içi çakışma kontrolü (aynı dersin oturumları arası)
        for (let i = 0; i < templates.length; i++) {
          for (let j = i + 1; j < templates.length; j++) {
            const a = templates[i];
            const b = templates[j];
            if (a.dayOfWeek === b.dayOfWeek && a.startTime < b.endTime && a.endTime > b.startTime) {
              const dayLabel = DAYS_OF_WEEK.find(d => d.value === a.dayOfWeek)?.label || '';
              toast.error(
                `Oturum ${i + 1} ve Oturum ${j + 1} çakışıyor: ${dayLabel} ${a.startTime}-${a.endTime} ile ${b.startTime}-${b.endTime}`
              );
              return false;
            }
          }
        }

        // Farklı derslerle çakışma kontrolü (API)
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
              toast.error(result.conflictMessages?.[0] || 'Oturum çakışması tespit edildi');
              return false;
            }
          }
        } catch {
          // API hatası durumunda backend kontrolüne bırak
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
      title="Yeni Ders Oluştur"
      size="5xl"
    >
      <div className="space-y-6">
        {/* Stepper */}
        <div className="flex items-center justify-between">
          {CREATE_COURSE_STEPS.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div
                className={`
                  flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors
                  ${
                    currentStep > index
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
                  className={`text-sm font-medium ${
                    currentStep >= index ? 'text-mtu-navy-800 dark:text-white' : 'text-mtu-gray-500'
                  }`}
                >
                  {step.title}
                </p>
                <p className="text-xs text-mtu-gray-500">{step.description}</p>
              </div>
              {index < CREATE_COURSE_STEPS.length - 1 && (
                <div
                  className={`w-12 sm:w-24 h-0.5 mx-2 sm:mx-4 ${
                    currentStep > index ? 'bg-mtu-turquoise-500' : 'bg-mtu-navy-200/30 dark:bg-white/20'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        <form onSubmit={onSubmit}>
          <AnimatePresence mode="wait">
            {/* Step 1: Basic Info */}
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
                    <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">Temel Bilgiler</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      label="Ders Kodu"
                      error={errors.courseCode?.message}
                      required
                    >
                      <Input
                        variant="glass-light"
                        glow
                        {...register('courseCode')}
                        placeholder="BIL101"
                      />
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
                    <Input
                      variant="glass-light"
                      glow
                      {...register('courseName')}
                      placeholder="Programlamaya Giriş"
                    />
                  </FormField>
                </GlassCard>
              </motion.div>
            )}

            {/* Step 2: Session Templates */}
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
                  />
                </GlassCard>
              </motion.div>
            )}

            {/* Step 3: Absence Limits & Summary */}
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
                      Devamsızlık Limitleri
                    </h3>
                  </div>

                  {/* Oturum tiplerini kontrol et */}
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

                    return (
                      <div className="space-y-6">
                        {/* Teorik Limit - Sadece teorik oturum varsa göster */}
                        {hasTheoretical && (
                          <AbsenceLimitInput
                            label="Teorik Devamsızlık Limiti"
                            countFieldName="theoreticalAbsenceLimit"
                            percentageFieldName="theoreticalAbsenceLimitPercentage"
                            control={control}
                            setValue={setValue}
                            sessionCount={theoreticalCount}
                          />
                        )}

                        {/* Uygulama Limit - Sadece uygulama oturumu varsa göster */}
                        {hasPractical && (
                          <AbsenceLimitInput
                            label="Uygulama Devamsızlık Limiti"
                            countFieldName="practicalAbsenceLimit"
                            percentageFieldName="practicalAbsenceLimitPercentage"
                            control={control}
                            setValue={setValue}
                            sessionCount={practicalCount}
                          />
                        )}

                        {/* Hiç oturum yoksa uyarı */}
                        {!hasTheoretical && !hasPractical && (
                          <div className="text-mtu-gray-400 text-center py-4">
                            Devamsızlık limiti ayarlamak için önce oturum şablonu ekleyin.
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </GlassCard>

                {/* Summary */}
                <GlassCard variant="colored" padding="lg">
                  <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white mb-4">Özet</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-mtu-gray-500 dark:text-mtu-gray-400">Ders Kodu:</span>
                      <span className="text-mtu-navy-700 dark:text-white font-medium">
                        {formValues.courseCode || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-mtu-gray-500 dark:text-mtu-gray-400">Ders Adı:</span>
                      <span className="text-mtu-navy-700 dark:text-white font-medium">
                        {formValues.courseName || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-mtu-gray-500 dark:text-mtu-gray-400">Öğretmen:</span>
                      <span className="text-mtu-navy-700 dark:text-white font-medium">
                        {selectedTeacher
                          ? `${selectedTeacher.firstName} ${selectedTeacher.lastName}`
                          : '-'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-mtu-gray-500 dark:text-mtu-gray-400">Oturum Sayısı:</span>
                      <Badge variant="primary" size="sm">
                        {formValues.sessionTemplates?.length || 0} şablon
                      </Badge>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-6 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={currentStep === 0 ? handleClose : handleBack}
             
            >
              {currentStep === 0 ? (
                'İptal'
              ) : (
                <>
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Geri
                </>
              )}
            </Button>

            {currentStep < CREATE_COURSE_STEPS.length - 1 ? (
              <Button type="button" variant="primary" onClick={handleNext}>
                İleri
              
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
                    Oluşturuluyor...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Ders Oluştur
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
