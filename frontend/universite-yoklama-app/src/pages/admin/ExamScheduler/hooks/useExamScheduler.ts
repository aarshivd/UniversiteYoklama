import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { examApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type {
  ExamType,
  ExamSession,
  CreateExamSessionDto,
  UpdateExamSessionDto,
  CourseExamStatus,
} from '@/types/exam.types';

// =========================================================================
// QUERY KEYS
// =========================================================================

const EXAM_KEYS = {
  all: ['exams'] as const,
  list: (semesterId: number | undefined, examType: ExamType) =>
    ['exams', semesterId, examType] as const,
  courseStatuses: (semesterId: number | undefined) =>
    ['course-exam-statuses', semesterId] as const,
};

// =========================================================================
// HOOK
// =========================================================================

export function useExamScheduler(semesterId: number | undefined, examType: ExamType) {
  const queryClient = useQueryClient();

  // -----------------------------------------------------------------------
  // Fetch exams for semester + type
  // -----------------------------------------------------------------------
  const {
    data: exams = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: EXAM_KEYS.list(semesterId, examType),
    queryFn: () => examApi.getExams(semesterId!, examType),
    enabled: !!semesterId,
    staleTime: 30_000,
  });

  // -----------------------------------------------------------------------
  // Fetch course exam statuses
  // -----------------------------------------------------------------------
  const {
    data: courseStatuses = [],
    isLoading: isLoadingStatuses,
  } = useQuery({
    queryKey: EXAM_KEYS.courseStatuses(semesterId),
    queryFn: () => examApi.getCourseExamStatuses(semesterId!),
    enabled: !!semesterId,
    staleTime: 30_000,
  });

  // -----------------------------------------------------------------------
  // Invalidation helper
  // -----------------------------------------------------------------------
  const invalidateExamQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['exams', semesterId] });
    queryClient.invalidateQueries({ queryKey: ['course-exam-statuses', semesterId] });
  };

  // -----------------------------------------------------------------------
  // Create exam mutation
  // -----------------------------------------------------------------------
  const createMutation = useMutation({
    mutationFn: (dto: CreateExamSessionDto) => examApi.createExam(dto),
    onSuccess: () => {
      invalidateExamQueries();
      toast.success('Sinav basariyla olusturuldu');
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || error?.response?.data?.error || 'Sinav olusturulamadi'
      );
    },
  });

  // -----------------------------------------------------------------------
  // Update exam mutation
  // -----------------------------------------------------------------------
  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateExamSessionDto }) =>
      examApi.updateExam(id, dto),
    onSuccess: () => {
      invalidateExamQueries();
      toast.success('Sinav basariyla guncellendi');
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || error?.response?.data?.error || 'Sinav guncellenemedi'
      );
    },
  });

  // -----------------------------------------------------------------------
  // Delete exam mutation
  // -----------------------------------------------------------------------
  const deleteMutation = useMutation({
    mutationFn: (id: number) => examApi.deleteExam(id),
    onSuccess: () => {
      invalidateExamQueries();
      toast.success('Sinav basariyla silindi');
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || error?.response?.data?.error || 'Sinav silinemedi'
      );
    },
  });

  // -----------------------------------------------------------------------
  // Auto-create exams mutation
  // -----------------------------------------------------------------------
  const autoCreateMutation = useMutation({
    mutationFn: () => examApi.autoCreateExams(semesterId!),
    onSuccess: () => {
      invalidateExamQueries();
      toast.success('Sinavlar otomatik olusturuldu');
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          'Otomatik sinav olusturma basarisiz'
      );
    },
  });

  // -----------------------------------------------------------------------
  // Return
  // -----------------------------------------------------------------------
  return {
    // Data
    exams,
    courseStatuses,

    // Loading states
    isLoading,
    isLoadingStatuses,
    error,
    refetch,

    // Mutations
    createExam: createMutation.mutateAsync,
    updateExam: (id: number, dto: UpdateExamSessionDto) =>
      updateMutation.mutateAsync({ id, dto }),
    deleteExam: deleteMutation.mutateAsync,
    autoCreateExams: autoCreateMutation.mutateAsync,

    // Pending states
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isAutoCreating: autoCreateMutation.isPending,
  };
}
