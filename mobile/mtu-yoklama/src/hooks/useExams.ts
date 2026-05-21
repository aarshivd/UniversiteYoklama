import { useQuery } from '@tanstack/react-query';
import { examApi } from '@services/api/examApi';
import type { ExamType } from '@services/api/examApi';

export function useExams(semesterId: number | null | undefined, examType?: ExamType) {
  return useQuery({
    queryKey: ['exams', semesterId, examType ?? 'all'],
    queryFn: () => examApi.getExams(semesterId!, examType),
    enabled: !!semesterId,
    staleTime: 5 * 60_000,
  });
}
