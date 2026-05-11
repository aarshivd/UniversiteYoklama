
import { useQuery } from '@tanstack/react-query';
import { devicesApi } from '@/services/api/devicesApi';
import { useDeviceHub } from '@/hooks/useDeviceHub';
import type { DeviceStatus } from '@/types/device.types';


export function useDeviceStatus() {
  useDeviceHub();

  const deviceQuery = useQuery({
    queryKey: ['device', 'my-device'],
    queryFn: () => devicesApi.student.getMyDevice(),
    staleTime: 5 * 60 * 1000,
  });

  const pendingQuery = useQuery({
    queryKey: ['device', 'pending-request'],
    queryFn: () => devicesApi.student.getPendingRequest(),
    staleTime: 5 * 60 * 1000,
  });

  const quotaQuery = useQuery({
    queryKey: ['device', 'quota'],
    queryFn: () => devicesApi.student.getQuota(),
    staleTime: 5 * 60 * 1000,
  });

  const isLoading = deviceQuery.isLoading || pendingQuery.isLoading || quotaQuery.isLoading;
  const isError = deviceQuery.isError || pendingQuery.isError || quotaQuery.isError;

  const deviceStatus: DeviceStatus | null =
    !isLoading && quotaQuery.data
      ? {
          hasActiveDevice: !!deviceQuery.data,
          activeDevice: deviceQuery.data ?? undefined,
          hasPendingRequest: !!pendingQuery.data,
          pendingRequestId: pendingQuery.data?.id,
          canRequestChange: quotaQuery.data.canCreateRequest,
          quota: quotaQuery.data,
        }
      : null;

  const refetch = () => {
    deviceQuery.refetch();
    pendingQuery.refetch();
    quotaQuery.refetch();
  };

  return {

    deviceStatus,

    isLoading,

    isError,

    refetch,

    queries: {
      device: deviceQuery,
      pending: pendingQuery,
      quota: quotaQuery,
    },
  };
}

export type UseDeviceStatusReturn = ReturnType<typeof useDeviceStatus>;

