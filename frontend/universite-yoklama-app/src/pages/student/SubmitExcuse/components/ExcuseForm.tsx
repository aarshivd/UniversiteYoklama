'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Textarea } from '@/components/atoms/Textarea';
import { GlassCard } from '@/components/molecules/GlassCard';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';
import SessionSelector from './SessionSelector';
import FileUpload from './FileUpload';
import { submitExcuseSchema, type ExcuseFormData, type ExcusableAttendance, type UploadedFile } from '../types';

interface ExcuseFormProps {
  readonly sessions: readonly ExcusableAttendance[];
  readonly isLoadingSessions: boolean;
  readonly sessionsError: string | null;
  readonly uploadedFiles: UploadedFile[];
  readonly onUploadFile: (file: File) => void;
  readonly onRemoveFile: (index: number) => void;
  readonly onSubmit: (data: ExcuseFormData) => void;
  readonly isSubmitting: boolean;
}

export default function ExcuseForm({
  sessions,
  isLoadingSessions,
  sessionsError,
  uploadedFiles,
  onUploadFile,
  onRemoveFile,
  onSubmit,
  isSubmitting,
}: Readonly<ExcuseFormProps>) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ExcuseFormData>({
    resolver: zodResolver(submitExcuseSchema),
    defaultValues: {
      reason: '',
    },
  });

  // Update fileIds when files change
  useEffect(() => {
  
    const successIds = uploadedFiles
      .filter((f) => f.status === 'success' && f.fileId > 0)
      .map((f) => f.fileId);
    setValue('fileIds', successIds.length > 0 ? successIds : undefined);
  }, [uploadedFiles, setValue]);

  // Collect error messages for screen reader announcement
  const errorMessages = useMemo(() => {
  
    return Object.values(errors)
      .map((error) => error?.message)
      .filter(Boolean)
      .join(', ');
  }, [errors]);

  const hasErrors = Object.keys(errors).length > 0;

  const handleFormSubmit = (data: ExcuseFormData) => {
  
    onSubmit(data);
  };

  const getAnimationProps = (delay = 0) =>
    reducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: -10 },
          animate: { opacity: 1, y: 0 },
          transition: { delay },
        };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="space-y-6"
      aria-label={t('excuse.formAriaLabel')}
      noValidate
    >
      {/* Error summary for screen readers */}
      {hasErrors && (
        <div role="alert" aria-live="assertive" className="sr-only">
          {t('excuse.formErrors')}: {errorMessages}
        </div>
      )}

      {/* Session Selector */}
      <GlassCard variant="default" padding="md">
        <Controller
          name="attendanceRecordId"
          control={control}
          render={({ field }) => (
            <SessionSelector
              sessions={sessions}
              selectedId={field.value || null}
              onSelect={(id) => field.onChange(id)}
              isLoading={isLoadingSessions}
              error={sessionsError}
              disabled={isSubmitting}
            />
          )}
        />
        {errors.attendanceRecordId && (
          <motion.p
            {...getAnimationProps()}
            role="alert"
            className="mt-2 text-sm text-mtu-orange-500 dark:text-mtu-orange-400 flex items-center gap-1"
          >
            <AlertCircle className="w-4 h-4" aria-hidden="true" />
            {errors.attendanceRecordId.message}
          </motion.p>
        )}
      </GlassCard>

      {/* Reason Input */}
      <GlassCard variant="default" padding="md">
        <Controller
          name="reason"
          control={control}
          render={({ field }) => (
            <Textarea
              {...field}
              id="reason"
              label={t('excuse.reasonLabel')}
              variant="default"
              rows={5}
              disabled={isSubmitting}
              placeholder={t('excuse.reasonPlaceholder')}
              error={errors.reason?.message}
              hint={t('excuse.reasonHint')}
              showCharCount
              maxLength={2000}
            />
          )}
        />
      </GlassCard>

      {/* File Upload */}
      <GlassCard variant="default" padding="md">
        <FileUpload
          uploadedFiles={uploadedFiles}
          onUpload={onUploadFile}
          onRemove={onRemoveFile}
          disabled={isSubmitting}
        />
      </GlassCard>

      {/* Submit Button */}
      <motion.div
        initial={reducedMotion ? undefined : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reducedMotion ? undefined : { delay: 0.3 }}
      >
        <Button
          type="submit"
          variant="turquoise"
          size="lg"
          disabled={isSubmitting || isLoadingSessions || sessions.length === 0}
          aria-describedby={sessions.length === 0 && !isLoadingSessions && !sessionsError ? 'submit-hint' : undefined}
          className="w-full"
        >
          {isSubmitting ? (
            <>
              <Loader2 className={cn('w-5 h-5 mr-2', !reducedMotion && 'animate-spin')} aria-hidden="true" />
              {t('excuse.submitting')}
            </>
          ) : (
            <>
              {t('excuse.submit')}
            </>
          )}
        </Button>

        {sessions.length === 0 && !isLoadingSessions && !sessionsError && (
          <p id="submit-hint" className="mt-3 text-xs text-center text-mtu-gray-500 dark:text-mtu-gray-400" role="status">
            {t('excuse.noAbsencesHint')}
          </p>
        )}
      </motion.div>
    </form>
  );
}
