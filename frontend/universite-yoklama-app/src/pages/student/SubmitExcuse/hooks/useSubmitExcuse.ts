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
  readonly uploadedFile: UploadedFile | null;
  readonly uploadFile: (file: File) => Promise<void>;
  readonly removeFile: () => void;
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

  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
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
    select: (data) => data.filter((session) => !session.hasExcuse && !session.isExpired),
  });

  // Convert query error to string message
  const sessionsError = sessionsQueryError
    ? handleApiError(sessionsQueryError, {
        showToast: false,
        defaultMessage: 'Mazeret bildirilebilir oturumlar yüklenemedi',
      })
    : null;

  // Upload file with validation
  const uploadFile = useCallback(async (file: File) => {
    // Validate file type (cast to readonly string[] for type-safe includes check)
    if (!(EXCUSE_FILE_CONFIG.allowedTypes as readonly string[]).includes(file.type)) {
      setUploadedFile({
        file,
        filePath: '',
        fileName: file.name,
        fileSize: file.size,
        status: 'error',
        error: 'Desteklenmeyen dosya formatı. Lütfen JPG, PNG, PDF veya DOC dosyası yükleyin.',
      });
      return;
    }

    // Validate file size
    if (file.size > EXCUSE_FILE_CONFIG.maxSizeBytes) {
      setUploadedFile({
        file,
        filePath: '',
        fileName: file.name,
        fileSize: file.size,
        status: 'error',
        error: `Dosya boyutu ${EXCUSE_FILE_CONFIG.maxSizeMB}MB'dan büyük olamaz.`,
      });
      return;
    }

    // Set uploading state
    setUploadedFile({
      file,
      filePath: '',
      fileName: file.name,
      fileSize: file.size,
      status: 'uploading',
    });

    try {
      const response = await fileUploadApi.uploadExcuseFile(file);
      setUploadedFile({
        file,
        filePath: response.filePath,
        fileName: response.fileName,
        fileSize: response.fileSize,
        status: 'success',
      });
    } catch (error) {
      const errorMessage = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Dosya yüklenirken bir hata oluştu.',
      });
      setUploadedFile({
        file,
        filePath: '',
        fileName: file.name,
        fileSize: file.size,
        status: 'error',
        error: errorMessage,
      });
    }
  }, []);

  // Remove uploaded file
  const removeFile = useCallback(() => {
    setUploadedFile(null);
  }, []);

  // Submit excuse
  const submitExcuse = useCallback(
    async (data: CreateExcuseDto): Promise<boolean> => {
      try {
        setSubmitState({ status: 'submitting' });
        await excusesApi.create(data);

        // Invalidate related queries on success
        queryClient.invalidateQueries({ queryKey: ['excusable-sessions'] });
        queryClient.invalidateQueries({ queryKey: ['student-excuses'] });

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
    setUploadedFile(null);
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
    uploadedFile,
    uploadFile,
    removeFile,
    submitExcuse,
    submitState,
    resetSubmitState,
    resetForm,
    refetchSessions,
  };
}
