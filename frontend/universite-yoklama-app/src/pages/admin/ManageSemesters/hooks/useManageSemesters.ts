import { useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { semestersApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type { CreateSemesterDto, UpdateSemesterDto } from '@/types/semester.types';
import type { SemesterFilters } from '../types';


const QUERY_KEY = ['admin-semesters'];


export function useManageSemesters(filters: SemesterFilters) {
  const queryClient = useQueryClient();


  const {
    data: allSemesters = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => semestersApi.getAll(),
    staleTime: 5 * 60 * 1000,
  });


  const semesters = useMemo(() => {
    let filtered = [...allSemesters];

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter((s) => s.name.toLowerCase().includes(searchLower));
    }

    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter((s) => s.status === filters.status);
    }

    return filtered;
  }, [allSemesters, filters]);


  const createMutation = useMutation({
    mutationFn: (dto: CreateSemesterDto) => semestersApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success('Dönem başarıyla oluşturuldu');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Dönem oluşturulamadı');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateSemesterDto }) =>
      semestersApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success('Dönem başarıyla güncellendi');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Dönem güncellenemedi');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => semestersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success('Dönem başarıyla silindi');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Dönem silinemedi');
    },
  });

  const setCurrentMutation = useMutation({
    mutationFn: (id: number) => semestersApi.setCurrent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success('Aktif dönem değiştirildi');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Aktif dönem değiştirilemedi');
    },
  });


  return {
    semesters,
    allSemesters,

    isLoading,
    error,

    refetch,
    createSemester: createMutation.mutateAsync,
    updateSemester: updateMutation.mutateAsync,
    deleteSemester: deleteMutation.mutateAsync,
    setCurrentSemester: setCurrentMutation.mutateAsync,

    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isSettingCurrent: setCurrentMutation.isPending,
  };
}

export default useManageSemesters;

