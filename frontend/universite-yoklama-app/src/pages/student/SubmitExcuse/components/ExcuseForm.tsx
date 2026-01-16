'use client';

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Send, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { GlassCard } from '@/components/molecules/GlassCard';
import SessionSelector from './SessionSelector';
import FileUpload from './FileUpload';
import { excuseFormSchema, type ExcuseFormData, type ExcusableAttendance, type UploadedFile } from '../types';

interface ExcuseFormProps {
  sessions: ExcusableAttendance[];
  isLoadingSessions: boolean;
  sessionsError: string | null;
  uploadedFile: UploadedFile | null;
  onUploadFile: (file: File) => void;
  onRemoveFile: () => void;
  onSubmit: (data: ExcuseFormData) => void;
  isSubmitting: boolean;
}

export default function ExcuseForm({
  sessions,
  isLoadingSessions,
  sessionsError,
  uploadedFile,
  onUploadFile,
  onRemoveFile,
  onSubmit,
  isSubmitting,
}: ExcuseFormProps) {
  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ExcuseFormData>({
    resolver: zodResolver(excuseFormSchema),
    defaultValues: {
      reason: '',
    },
  });

  const selectedSessionId = watch('attendanceRecordId');
  const reason = watch('reason');

  // Update filePath when file is uploaded
  useEffect(() => {
    if (uploadedFile?.status === 'success') {
      setValue('filePath', uploadedFile.filePath);
    } else {
      setValue('filePath', undefined);
    }
  }, [uploadedFile, setValue]);

  const handleFormSubmit = (data: ExcuseFormData) => {
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {/* Session Selector */}
      <GlassCard variant="light" padding="md">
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
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 text-sm text-red-400 flex items-center gap-1"
          >
            <AlertCircle className="w-4 h-4" />
            {errors.attendanceRecordId.message}
          </motion.p>
        )}
      </GlassCard>

      {/* Reason Input */}
      <GlassCard variant="light" padding="md">
        <div className="space-y-3">
          <label htmlFor="reason" className="block text-sm font-medium text-mtu-gray-300">
            Mazeret Açıklaması <span className="text-red-400">*</span>
          </label>

          <div className="relative">
            <textarea
              id="reason"
              {...register('reason')}
              rows={5}
              disabled={isSubmitting}
              placeholder="Devamsızlığınızın nedenini detaylı olarak açıklayınız..."
              className={`
                w-full px-4 py-3 rounded-xl text-sm text-white
                bg-white/5 border transition-all duration-200
                placeholder:text-mtu-gray-500
                focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50
                disabled:opacity-50 disabled:cursor-not-allowed
                resize-none
                ${errors.reason
                  ? 'border-red-500/50 focus:border-red-500/50'
                  : 'border-white/10 hover:border-white/20 focus:border-mtu-turquoise-500/50'
                }
              `}
            />

            {/* Character Counter */}
            <div className={`
              absolute bottom-3 right-3 text-xs
              ${reason?.length > 450
                ? reason?.length > 500 ? 'text-red-400' : 'text-amber-400'
                : 'text-mtu-gray-500'
              }
            `}>
              {reason?.length || 0}/500
            </div>
          </div>

          {errors.reason && (
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-sm text-red-400 flex items-center gap-1"
            >
              <AlertCircle className="w-4 h-4" />
              {errors.reason.message}
            </motion.p>
          )}
        </div>
      </GlassCard>

      {/* File Upload */}
      <GlassCard variant="light" padding="md">
        <FileUpload
          uploadedFile={uploadedFile}
          onUpload={onUploadFile}
          onRemove={onRemoveFile}
          disabled={isSubmitting}
        />
      </GlassCard>

      {/* Submit Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Button
          type="submit"
          variant="turquoise"
          size="lg"
          disabled={isSubmitting || isLoadingSessions || sessions.length === 0}
          className="w-full"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Gönderiliyor...
            </>
          ) : (
            <>
              <Send className="w-5 h-5 mr-2" />
              Mazeret Gönder
            </>
          )}
        </Button>

        {sessions.length === 0 && !isLoadingSessions && !sessionsError && (
          <p className="mt-3 text-xs text-center text-mtu-gray-400">
            Mazeret bildirebileceğiniz devamsızlık olmadığı için form gönderilemez.
          </p>
        )}
      </motion.div>
    </form>
  );
}
