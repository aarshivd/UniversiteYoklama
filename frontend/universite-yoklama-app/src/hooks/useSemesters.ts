import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { semestersApi } from '@/services/api';
import type { Semester, CreateSemesterDto, UpdateSemesterDto } from '@/types/semester.types';


export const semesterKeys = {
  all: ['semesters'] as const,
  lists: () => [...semesterKeys.all, 'list'] as const,
  list: (filters: string) => [...semesterKeys.lists(), filters] as const,
  current: () => [...semesterKeys.all, 'current'] as const,
  details: () => [...semesterKeys.all, 'detail'] as const,
  detail: (id: number) => [...semesterKeys.details(), id] as const,
  courses: (id: number) => [...semesterKeys.all, 'courses', id] as const,
};


export interface UseSemestersReturn {
  semesters: Semester[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}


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
    staleTime: 5 * 60 * 1000,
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


export interface UseCurrentSemesterReturn {
  currentSemester: Semester | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}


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
    staleTime: 5 * 60 * 1000,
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


export interface UseSemesterDetailReturn {
  semester: Semester | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}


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



export function useSemesterMutations() {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (dto: CreateSemesterDto) => semestersApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: semesterKeys.all });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateSemesterDto }) =>
      semestersApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: semesterKeys.all });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => semestersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: semesterKeys.all });
    },
  });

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



export function useSelectedSemester() {
  const { currentSemester, isLoading: isLoadingCurrent } = useCurrentSemester();
  const { semesters, isLoading: isLoadingSemesters } = useSemesters();

  const [selectedSemesterId, setSelectedSemesterId] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    const stored = localStorage.getItem('selectedSemesterId');
    return stored ? parseInt(stored, 10) : null;
  });

  useEffect(() => {
    if (!isLoadingCurrent && currentSemester && !selectedSemesterId) {
      setSelectedSemesterId(currentSemester.id);
    }
  }, [currentSemester, isLoadingCurrent, selectedSemesterId]);

  useEffect(() => {
    if (selectedSemesterId !== null) {
      localStorage.setItem('selectedSemesterId', selectedSemesterId.toString());
    }
  }, [selectedSemesterId]);

  const selectedSemester = semesters.find(s => s.id === selectedSemesterId) || null;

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


export default useSemesters;

