import { useEffect, useCallback, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { semestersApi } from '@/services/api';
import type { Semester, CreateSemesterDto, UpdateSemesterDto } from '@/types/semester.types';

// ============================================================================
// QUERY KEYS
// ============================================================================

export const semesterKeys = {
  all: ['semesters'] as const,
  lists: () => [...semesterKeys.all, 'list'] as const,
  list: (filters: string) => [...semesterKeys.lists(), filters] as const,
  current: () => [...semesterKeys.all, 'current'] as const,
  details: () => [...semesterKeys.all, 'detail'] as const,
  detail: (id: number) => [...semesterKeys.details(), id] as const,
  courses: (id: number) => [...semesterKeys.all, 'courses', id] as const,
};

// ============================================================================
// USE SEMESTERS HOOK - Tüm dönemleri listele
// ============================================================================

export interface UseSemestersReturn {
  semesters: Semester[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Tüm dönemleri getiren hook
 */
export function useSemesters(): UseSemestersReturn {
  const {
    data: semesters = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: semesterKeys.lists(),
    queryFn: () => semestersApi.getAll(),
    staleTime: 5 * 60 * 1000, // 5 dakika
    retry: 2,
    retryDelay: 1000,
  });

  return {
    semesters,
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
  };
}

// ============================================================================
// USE CURRENT SEMESTER HOOK - Aktif dönemi getir
// ============================================================================

export interface UseCurrentSemesterReturn {
  currentSemester: Semester | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Aktif dönemi getiren hook
 */
export function useCurrentSemester(): UseCurrentSemesterReturn {
  const {
    data: currentSemester = null,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: semesterKeys.current(),
    queryFn: () => semestersApi.getCurrent(),
    staleTime: 5 * 60 * 1000, // 5 dakika
    retry: 2,
    retryDelay: 1000,
  });

  return {
    currentSemester,
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
  };
}

// ============================================================================
// USE SEMESTER DETAIL HOOK - Dönem detayı
// ============================================================================

export interface UseSemesterDetailReturn {
  semester: Semester | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Belirli bir dönemin detaylarını getiren hook
 */
export function useSemesterDetail(id: number | null): UseSemesterDetailReturn {
  const {
    data: semester = null,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: semesterKeys.detail(id!),
    queryFn: () => semestersApi.getById(id!),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  return {
    semester,
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
  };
}

// ============================================================================
// USE SEMESTER MUTATIONS - CRUD işlemleri
// ============================================================================

/**
 * Dönem CRUD işlemleri için mutation hook'ları
 */
export function useSemesterMutations() {
  const queryClient = useQueryClient();

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (dto: CreateSemesterDto) => semestersApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: semesterKeys.all });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateSemesterDto }) =>
      semestersApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: semesterKeys.all });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => semestersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: semesterKeys.all });
    },
  });

  // Set current mutation
  const setCurrentMutation = useMutation({
    mutationFn: (id: number) => semestersApi.setCurrent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: semesterKeys.all });
    },
  });

  return {
    createSemester: createMutation,
    updateSemester: updateMutation,
    deleteSemester: deleteMutation,
    setCurrentSemester: setCurrentMutation,
  };
}

// ============================================================================
// USE SELECTED SEMESTER HOOK - Seçili dönem state'i
// ============================================================================

/**
 * Kullanıcının seçtiği dönemi yöneten hook
 * localStorage ile kalıcılık sağlar
 */
export function useSelectedSemester() {
  const { currentSemester, isLoading: isLoadingCurrent } = useCurrentSemester();
  const { semesters, isLoading: isLoadingSemesters } = useSemesters();

  // localStorage'dan veya current semester'dan başlangıç değeri
  const [selectedSemesterId, setSelectedSemesterId] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    const stored = localStorage.getItem('selectedSemesterId');
    return stored ? parseInt(stored, 10) : null;
  });

  // Current semester yüklendiğinde ve seçili yoksa, current'ı seç
  useEffect(() => {
    if (!isLoadingCurrent && currentSemester && !selectedSemesterId) {
      setSelectedSemesterId(currentSemester.id);
    }
  }, [currentSemester, isLoadingCurrent, selectedSemesterId]);

  // Seçim değiştiğinde localStorage'a kaydet
  useEffect(() => {
    if (selectedSemesterId !== null) {
      localStorage.setItem('selectedSemesterId', selectedSemesterId.toString());
    }
  }, [selectedSemesterId]);

  // Seçili dönem objesi
  const selectedSemester = semesters.find(s => s.id === selectedSemesterId) || null;

  // Dönem var mı kontrolü
  const hasSemesters = semesters.length > 0;
  const hasCurrentSemester = currentSemester !== null;

  return {
    selectedSemesterId,
    selectedSemester,
    setSelectedSemesterId,
    semesters,
    currentSemester,
    isLoading: isLoadingCurrent || isLoadingSemesters,
    hasSemesters,
    hasCurrentSemester,
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

export default useSemesters;
