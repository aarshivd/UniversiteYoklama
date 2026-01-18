import { useState, useEffect, useCallback, useMemo } from 'react';
import { excusesApi } from '@/services/api';
import type { Excuse } from '@/types/excuse.types';
import type { StudentExcuse, FilterStatus, ExcuseStats } from '../types';

interface UseStudentExcusesResult {
  excuses: StudentExcuse[];
  stats: ExcuseStats;
  filter: FilterStatus;
  setFilter: (filter: FilterStatus) => void;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useStudentExcuses(studentId: number | undefined): UseStudentExcusesResult {
  const [rawExcuses, setRawExcuses] = useState<Excuse[]>([]);
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!studentId) return;

    try {
      setIsLoading(true);
      setError(null);

      // Öğrenci kendi mazeretlerini görüyor - getMyExcuses kullan
      const data = await excusesApi.getMyExcuses();
      setRawExcuses(data);
    } catch (err) {
      console.error('Error fetching excuses:', err);
      setError('Mazeretler y\u00fcklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  // Transform and filter excuses
  const excuses = useMemo<StudentExcuse[]>(() => {
    let items = rawExcuses.map(excuse => ({
      id: excuse.id,
      attendanceRecordId: excuse.attendanceRecordId,
      courseCode: excuse.courseCode || '',
      courseName: excuse.courseName || '',
      sessionDate: excuse.sessionDate,
      sessionType: excuse.sessionType || 'Theoretical',
      reason: excuse.reason,
      documentPath: excuse.filePath || null,  // Backend: filePath
      status: excuse.status,
      submittedAt: excuse.submittedAt,
      reviewedAt: excuse.reviewedAt || null,
      reviewedBy: excuse.reviewerName || null,  // Backend: reviewerName (string)
      rejectionReason: excuse.adminResponse || null,  // Backend: adminResponse
    }));

    // Apply filter
    if (filter !== 'all') {
      items = items.filter(item => item.status === filter);
    }

    // Sort by submitted date descending
    return items.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }, [rawExcuses, filter]);

  // Calculate stats
  const stats = useMemo<ExcuseStats>(() => ({
    total: rawExcuses.length,
    pending: rawExcuses.filter(e => e.status === 'Pending').length,
    approved: rawExcuses.filter(e => e.status === 'Approved').length,
    rejected: rawExcuses.filter(e => e.status === 'Rejected').length,
  }), [rawExcuses]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    excuses,
    stats,
    filter,
    setFilter,
    isLoading,
    error,
    refetch: fetchData,
  };
}
