import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { excusesApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import type { Excuse } from '@/types/excuse.types';
import type { StudentExcuse, FilterStatus, ExcuseStats } from '../types';

interface UseStudentExcusesResult {
  excuses: StudentExcuse[];
  stats: ExcuseStats;
  filter: FilterStatus;
  setFilter: (filter: FilterStatus) => void;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useStudentExcuses(studentId: number | undefined, selectedSemesterId: number | null): UseStudentExcusesResult {
  const [filter, setFilter] = useState<FilterStatus>('all');

  const {
    data: rawExcuses = [],
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['student-excuses', studentId, selectedSemesterId],
    queryFn: () => excusesApi.getMyExcuses(selectedSemesterId ?? undefined),
    enabled: !!studentId,
    staleTime: 5000,
    refetchOnMount: 'always',
  });

  const excuses = useMemo<StudentExcuse[]>(() => {
    let items = rawExcuses.map((excuse: Excuse) => ({
      id: excuse.id,
      attendanceRecordId: excuse.attendanceRecordId,
      courseCode: excuse.courseCode || '',
      courseName: excuse.courseName || '',
      sessionDate: excuse.sessionDate,
      sessionType: excuse.sessionType || 'Theoretical',
      isExam: excuse.isExam ?? false,
      examType: excuse.examType,
      examTypeName: excuse.examTypeName,
      reason: excuse.reason || '',
      files: excuse.files || [],
      status: excuse.status || 'Pending',
      submittedAt: excuse.submittedAt,
      reviewedAt: excuse.reviewedAt || null,
      reviewedBy: excuse.reviewerName || null,
      rejectionReason: excuse.adminResponse || null,
    }));

    if (filter !== 'all') {
      items = items.filter(item => item.status === filter);
    }

    return items.sort((a, b) =>
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  }, [rawExcuses, filter]);

  const stats = useMemo<ExcuseStats>(() => ({
    total: rawExcuses.length,
    pending: rawExcuses.filter((e: Excuse) => e.status === 'Pending').length,
    approved: rawExcuses.filter((e: Excuse) => e.status === 'Approved').length,
    rejected: rawExcuses.filter((e: Excuse) => e.status === 'Rejected').length,
  }), [rawExcuses]);

  const error = queryError
    ? handleApiError(queryError, { showToast: false, defaultMessage: 'Mazeretler yüklenemedi' })
    : null;

  return {
    excuses,
    stats,
    filter,
    setFilter,
    isLoading,
    error,
    refetch: () => void refetch(),
  };
}

