import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';
import { deviceApi } from '@services/api/deviceApi';
import type { CreateDeviceChangeRequestDto } from '@services/api/deviceApi';
import { handleApiError } from '@utils/errorHandler';

const KEYS = {
  device: ['device-info'] as const,
  pending: ['device-pending'] as const,
  requests: ['device-requests'] as const,
  quota: ['device-quota'] as const,
};

export function useDevice() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: KEYS.device });
    void queryClient.invalidateQueries({ queryKey: KEYS.pending });
    void queryClient.invalidateQueries({ queryKey: KEYS.requests });
    void queryClient.invalidateQueries({ queryKey: KEYS.quota });
  };

  const deviceQuery = useQuery({
    queryKey: KEYS.device,
    queryFn: () => deviceApi.getMyDevice(),
    staleTime: 30_000,
  });

  const pendingQuery = useQuery({
    queryKey: KEYS.pending,
    queryFn: () => deviceApi.getPendingRequest(),
    staleTime: 15_000,
    refetchInterval: 60_000,
  });

  const requestsQuery = useQuery({
    queryKey: KEYS.requests,
    queryFn: () => deviceApi.getMyRequests(),
    staleTime: 60_000,
  });

  const quotaQuery = useQuery({
    queryKey: KEYS.quota,
    queryFn: () => deviceApi.getQuota(),
    staleTime: 60_000,
  });

  const createRequestMutation = useMutation({
    mutationFn: (dto: CreateDeviceChangeRequestDto) => deviceApi.createRequest(dto),
    onSuccess: () => {
      invalidateAll();
      Toast.show({ type: 'success', text1: t('device.requestCreated') || 'Talep oluşturuldu' });
    },
    onError: (err) => handleApiError(err),
  });

  const cancelRequestMutation = useMutation({
    mutationFn: (id: number) => deviceApi.cancelRequest(id),
    onSuccess: () => {
      invalidateAll();
      Toast.show({ type: 'success', text1: t('device.cancelSuccess') || 'Talep iptal edildi' });
    },
    onError: (err) => handleApiError(err),
  });

  const refresh = () => invalidateAll();

  return {
    device: deviceQuery.data ?? null,
    pendingRequest: pendingQuery.data ?? null,
    requests: requestsQuery.data ?? [],
    quota: quotaQuery.data ?? null,
    loading:
      deviceQuery.isLoading ||
      pendingQuery.isLoading ||
      requestsQuery.isLoading ||
      quotaQuery.isLoading,
    refreshing:
      (deviceQuery.isFetching && !deviceQuery.isLoading) ||
      (pendingQuery.isFetching && !pendingQuery.isLoading),
    createRequest: createRequestMutation.mutate,
    createRequestAsync: createRequestMutation.mutateAsync,
    cancelRequest: cancelRequestMutation.mutate,
    isCreating: createRequestMutation.isPending,
    isCancelling: cancelRequestMutation.isPending,
    refresh,
  };
}
