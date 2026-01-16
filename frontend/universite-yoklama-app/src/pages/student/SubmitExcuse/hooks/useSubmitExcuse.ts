import { useState, useEffect, useCallback } from 'react';
import { excusesApi, fileUploadApi } from '@/services/api';
import type { ExcusableAttendance, CreateExcuseDto } from '@/types/excuse.types';
import type { UploadedFile, SubmitState } from '../types';

interface UseSubmitExcuseResult {
  excusableSessions: ExcusableAttendance[];
  isLoadingSessions: boolean;
  sessionsError: string | null;
  uploadedFile: UploadedFile | null;
  uploadFile: (file: File) => Promise<void>;
  removeFile: () => void;
  submitExcuse: (data: CreateExcuseDto) => Promise<boolean>;
  submitState: SubmitState;
  resetSubmitState: () => void;
  refetchSessions: () => Promise<void>;
}

export function useSubmitExcuse(): UseSubmitExcuseResult {
  const [excusableSessions, setExcusableSessions] = useState<ExcusableAttendance[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });

  // Fetch excusable sessions
  const fetchSessions = useCallback(async () => {
    try {
      setIsLoadingSessions(true);
      setSessionsError(null);
      const data = await excusesApi.getExcusableSessions();
      // Filter out sessions that already have an excuse
      const filteredSessions = data.filter(session => !session.hasExcuse && !session.isExpired);
      setExcusableSessions(filteredSessions);
    } catch (err) {
      console.error('Error fetching excusable sessions:', err);
      setSessionsError('Mazeret bildirilebilir oturumlar yüklenemedi');
    } finally {
      setIsLoadingSessions(false);
    }
  }, []);

  // Upload file
  const uploadFile = useCallback(async (file: File) => {
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

    if (!allowedTypes.includes(file.type)) {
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

    // Validate file size (10MB max)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setUploadedFile({
        file,
        filePath: '',
        fileName: file.name,
        fileSize: file.size,
        status: 'error',
        error: 'Dosya boyutu 10MB\'dan büyük olamaz.',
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
    } catch (err) {
      console.error('Error uploading file:', err);
      setUploadedFile({
        file,
        filePath: '',
        fileName: file.name,
        fileSize: file.size,
        status: 'error',
        error: 'Dosya yüklenirken bir hata oluştu.',
      });
    }
  }, []);

  // Remove uploaded file
  const removeFile = useCallback(() => {
    setUploadedFile(null);
  }, []);

  // Submit excuse
  const submitExcuse = useCallback(async (data: CreateExcuseDto): Promise<boolean> => {
    try {
      setSubmitState({ status: 'submitting' });
      await excusesApi.create(data);
      setSubmitState({ status: 'success' });
      return true;
    } catch (err) {
      console.error('Error submitting excuse:', err);
      setSubmitState({
        status: 'error',
        error: 'Mazeret gönderilirken bir hata oluştu. Lütfen tekrar deneyin.'
      });
      return false;
    }
  }, []);

  // Reset submit state
  const resetSubmitState = useCallback(() => {
    setSubmitState({ status: 'idle' });
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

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
    refetchSessions: fetchSessions,
  };
}
