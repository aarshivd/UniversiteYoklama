'use client';

import { useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { excusesApi, fileUploadApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { handleApiError } from '@/utils/errorHandler';
import type { ExcusableAttendance, CreateExcuseDto } from '@/types/excuse.types';
import type { UploadedFile, SubmitState } from '../types';
import { EXCUSE_FILE_CONFIG } from '../types';

interface UseSubmitExcuseResult {
  readonly excusableSessions: readonly ExcusableAttendance[];
  readonly isLoadingSessions: boolean;
  readonly sessionsError: string | null;
  readonly uploadedFiles: UploadedFile[];
  readonly uploadFile: (file: File) => Promise<void>;
  readonly removeFile: (index: number) => void;
  readonly submitExcuse: (data: CreateExcuseDto) => Promise<boolean>;
  readonly submitState: SubmitState;
  readonly resetSubmitState: () => void;
  readonly resetForm: () => void;
  readonly refetchSessions: () => Promise<void>;
}

export function useSubmitExcuse(): UseSubmitExcuseResult {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const studentId = user?.id;

  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });

  // Fetch excusable sessions with React Query
  const {
    data: excusableSessions = [],
    isLoading: isLoadingSessions,
    error: sessionsQueryError,
    refetch,
  } = useQuery({
    queryKey: ['excusable-sessions', studentId],
    queryFn: () => excusesApi.getExcusableSessions(),
    enabled: !!studentId,
    staleTime: 30000,
    select: (data) => data.filter((session) => !session.hasExcuse),
  });

  // Convert query error to string message
  const sessionsError = sessionsQueryError
    ? handleApiError(sessionsQueryError, {
        showToast: false,
        defaultMessage: 'Mazeret bildirilebilir oturumlar yüklenemedi',
      })
    : null;

  // Upload file with validation (appends to array, max 5)
  const uploadFile = useCallback(async (file: File) => {
    // Check max file count
    if (uploadedFiles.length >= EXCUSE_FILE_CONFIG.maxFiles) {
      return;
    }

    // Validate file type
    if (!(EXCUSE_FILE_CONFIG.allowedTypes as readonly string[]).includes(file.type)) {
      const errorEntry: UploadedFile = {
        file,
        fileId: 0,
        fileName: file.name,
        fileSize: file.size,
        status: 'error',
        error: 'Desteklenmeyen dosya formatı. Lütfen JPG, PNG, PDF veya DOC dosyası yükleyin.',
      };
      setUploadedFiles((prev) => [...prev, errorEntry]);
      return;
    }

    // Validate file size
    if (file.size > EXCUSE_FILE_CONFIG.maxSizeBytes) {
      const errorEntry: UploadedFile = {
        file,
        fileId: 0,
        fileName: file.name,
        fileSize: file.size,
        status: 'error',
        error: `Dosya boyutu ${EXCUSE_FILE_CONFIG.maxSizeMB}MB'dan büyük olamaz.`,
      };
      setUploadedFiles((prev) => [...prev, errorEntry]);
      return;
    }

    // Add uploading entry to array
    const uploadingEntry: UploadedFile = {
      file,
      fileId: 0,
      fileName: file.name,
      fileSize: file.size,
      status: 'uploading',
    };
    setUploadedFiles((prev) => [...prev, uploadingEntry]);
    const insertIndex = uploadedFiles.length;

    try {
      const response = await fileUploadApi.uploadExcuseFile(file);
      setUploadedFiles((prev) =>
        prev.map((f, i) =>
          i === insertIndex
            ? { file, fileId: response.fileId, fileName: response.fileName, fileSize: response.fileSize, status: 'success' as const }
            : f
        )
      );
    } catch (error) {
      const errorMessage = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Dosya yüklenirken bir hata oluştu.',
      });
      setUploadedFiles((prev) =>
        prev.map((f, i) =>
          i === insertIndex
            ? { file, fileId: 0, fileName: file.name, fileSize: file.size, status: 'error' as const, error: errorMessage }
            : f
        )
      );
    }
  }, [uploadedFiles]);

  // Remove uploaded file by index
  const removeFile = useCallback((index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Submit excuse
  const submitExcuse = useCallback(
    async (data: CreateExcuseDto): Promise<boolean> => {
      try {
        setSubmitState({ status: 'submitting' });
        await excusesApi.create(data);

        // Invalidate related queries — await ensures cache is fresh before navigate
        await queryClient.invalidateQueries({ queryKey: ['excusable-sessions'] });
        await queryClient.invalidateQueries({ queryKey: ['student-excuses'] });

        setSubmitState({ status: 'success' });
        return true;
      } catch (error) {
        const errorMessage = handleApiError(error, {
          showToast: false,
          defaultMessage: 'Mazeret gönderilirken bir hata oluştu. Lütfen tekrar deneyin.',
        });
        setSubmitState({
          status: 'error',
          error: errorMessage,
        });
        return false;
      }
    },
    [queryClient]
  );

  // Reset submit state
  const resetSubmitState = useCallback(() => {
    setSubmitState({ status: 'idle' });
  }, []);

  // Reset entire form state
  const resetForm = useCallback(() => {
    setUploadedFiles([]);
    setSubmitState({ status: 'idle' });
  }, []);

  // Wrapper for refetch to match expected signature
  const refetchSessions = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    excusableSessions,
    isLoadingSessions,
    sessionsError,
    uploadedFiles,
    uploadFile,
    removeFile,
    submitExcuse,
    submitState,
    resetSubmitState,
    resetForm,
    refetchSessions,
  };
}
