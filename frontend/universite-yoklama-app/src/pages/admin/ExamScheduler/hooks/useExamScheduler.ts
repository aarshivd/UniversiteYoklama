import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { examApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type {
  ExamType,
  CreateExamSessionDto,
  UpdateExamSessionDto,
} from '@/types/exam.types';


const EXAM_KEYS = {
  all: ['exams'] as const,
  list: (semesterId: number | undefined, examType: ExamType) =>
    ['exams', semesterId, examType] as const,
  courseStatuses: (semesterId: number | undefined) =>
    ['course-exam-statuses', semesterId] as const,
};


export function useExamScheduler(semesterId: number | undefined, examType: ExamType) {
  const queryClient = useQueryClient();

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

  const {
    data: courseStatuses = [],
    isLoading: isLoadingStatuses,
  } = useQuery({
    queryKey: EXAM_KEYS.courseStatuses(semesterId),
    queryFn: () => examApi.getCourseExamStatuses(semesterId!),
    enabled: !!semesterId,
    staleTime: 30_000,
  });

  const invalidateExamQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['exams', semesterId] });
    queryClient.invalidateQueries({ queryKey: ['course-exam-statuses', semesterId] });
  };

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

  return {
    exams,
    courseStatuses,

    isLoading,
    isLoadingStatuses,
    error,
    refetch,

    createExam: createMutation.mutateAsync,
    updateExam: (id: number, dto: UpdateExamSessionDto) =>
      updateMutation.mutateAsync({ id, dto }),
    deleteExam: deleteMutation.mutateAsync,
    autoCreateExams: autoCreateMutation.mutateAsync,

    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isAutoCreating: autoCreateMutation.isPending,
  };
}

