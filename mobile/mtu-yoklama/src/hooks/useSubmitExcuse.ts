import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';
import { excusesApi } from '@services/api/excusesApi';
import { fileUploadApi } from '@services/api/fileUploadApi';
import { handleApiError } from '@utils/errorHandler';
import type { FileToUpload } from '@services/api/fileUploadApi';

export function useSubmitExcuse(onSuccess?: () => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const submit = async (
    attendanceRecordId: number,
    reason: string,
    files: FileToUpload[],
  ) => {
    if (reason.trim().length < 10) {
      Toast.show({ type: 'error', text1: t('excuse.reasonTooShort') });
      return false;
    }
    setSubmitting(true);
    setUploadProgress(0);
    try {
      const fileIds: number[] = [];
      for (let i = 0; i < files.length; i++) {
        const uploaded = await fileUploadApi.uploadExcuseFile(files[i]!);
        fileIds.push(uploaded.id);
        setUploadProgress(Math.round(((i + 1) / files.length) * 80));
      }

      await excusesApi.create({ attendanceRecordId, reason: reason.trim(), fileIds });
      setUploadProgress(100);

      queryClient.invalidateQueries({ queryKey: ['student-excuses'] });
      queryClient.invalidateQueries({ queryKey: ['excusable-sessions'] });

      Toast.show({ type: 'success', text1: t('excuse.submitSuccess') });
      onSuccess?.();
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  return { submit, submitting, uploadProgress };
}
