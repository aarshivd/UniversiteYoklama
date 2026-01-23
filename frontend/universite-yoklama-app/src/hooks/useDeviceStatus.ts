// ════════════════════════════════════════════════════════════════════════════
// USE DEVICE STATUS HOOK
// Öğrenci cihaz durumunu birleştiren hook
// ════════════════════════════════════════════════════════════════════════════

import { useQuery } from '@tanstack/react-query';
import { devicesApi } from '@/services/api/devicesApi';
import type { DeviceStatus } from '@/types/device.types';

/**
 * Öğrenci cihaz durumunu getiren hook
 *
 * 3 farklı endpoint'ten gelen bilgileri birleştirir:
 * - GET /api/devices/my-device → aktif cihaz
 * - GET /api/devices/requests/pending → bekleyen talep
 * - GET /api/devices/requests/quota → kota bilgisi
 *
 * @example
 * ```tsx
 * const { deviceStatus, isLoading, refetch } = useDeviceStatus();
 *
 * if (deviceStatus?.hasActiveDevice) {
 *   console.log('Aktif cihaz:', deviceStatus.activeDevice?.deviceName);
 * }
 *
 * if (deviceStatus?.canRequestChange) {
 *   // Cihaz değişikliği talep edilebilir
 * }
 * ```
 */
export function useDeviceStatus() {
  // Aktif cihaz bilgisi
  const deviceQuery = useQuery({
    queryKey: ['device', 'my-device'],
    queryFn: () => devicesApi.student.getMyDevice(),
    staleTime: 5 * 60 * 1000, // 5 dakika
  });

  // Bekleyen talep bilgisi
  const pendingQuery = useQuery({
    queryKey: ['device', 'pending-request'],
    queryFn: () => devicesApi.student.getPendingRequest(),
    staleTime: 5 * 60 * 1000,
  });

  // Kota bilgisi
  const quotaQuery = useQuery({
    queryKey: ['device', 'quota'],
    queryFn: () => devicesApi.student.getQuota(),
    staleTime: 5 * 60 * 1000,
  });

  // Tüm veriler yüklendi mi?
  const isLoading = deviceQuery.isLoading || pendingQuery.isLoading || quotaQuery.isLoading;
  const isError = deviceQuery.isError || pendingQuery.isError || quotaQuery.isError;

  // DeviceStatus composite type oluştur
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

  // Tüm verileri yeniden getir
  const refetch = () => {
    deviceQuery.refetch();
    pendingQuery.refetch();
    quotaQuery.refetch();
  };

  return {
    /** Birleştirilmiş cihaz durumu */
    deviceStatus,
    /** Yükleniyor durumu */
    isLoading,
    /** Hata durumu */
    isError,
    /** Tüm verileri yeniden getir */
    refetch,
    /** Ayrı query'ler (gelişmiş kullanım için) */
    queries: {
      device: deviceQuery,
      pending: pendingQuery,
      quota: quotaQuery,
    },
  };
}

export type UseDeviceStatusReturn = ReturnType<typeof useDeviceStatus>;
