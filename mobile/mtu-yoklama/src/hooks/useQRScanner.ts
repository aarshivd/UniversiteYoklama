import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { Camera } from 'react-native-vision-camera';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';
import { attendanceApi } from '@services/api/attendanceApi';
import { locationService } from '@services/location/locationService';
import { isMockLocation } from '@services/security/mockDetector';
import { handleApiError } from '@utils/errorHandler';
import type { AttendanceRecord } from '@services/api/attendanceApi';

export type ScanState = 'idle' | 'processing' | 'success' | 'error';

interface ScanResult {
  state: ScanState;
  message: string;
  record: AttendanceRecord | null;
}

export function useQRScanner() {
  const { t } = useTranslation();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [torch, setTorch] = useState<'off' | 'on'>('off');
  const [result, setResult] = useState<ScanResult>({ state: 'idle', message: '', record: null });
  const lastScannedAt = useRef<number>(0);
  const DEBOUNCE_MS = 3000;

  useEffect(() => {
    void Camera.requestCameraPermission().then((perm) =>
      setHasPermission(perm === 'granted'),
    );
  }, []);

  const reset = useCallback(() => {
    setResult({ state: 'idle', message: '', record: null });
  }, []);

  const toggleTorch = useCallback(() => {
    setTorch((prev) => (prev === 'off' ? 'on' : 'off'));
  }, []);

  const onScan = useCallback(async (qrData: string) => {
    const now = Date.now();
    if (now - lastScannedAt.current < DEBOUNCE_MS) return;
    if (result.state === 'processing') return;
    lastScannedAt.current = now;

    setResult({ state: 'processing', message: '', record: null });

    try {
      const location = await locationService.getCurrentLocation();

      if (Platform.OS === 'android' && isMockLocation(location)) {
        const msg = t('attendance.mockLocationError');
        setResult({ state: 'error', message: msg, record: null });
        Toast.show({ type: 'error', text1: msg });
        setTimeout(reset, 3000);
        return;
      }

      const record = await attendanceApi.submit({
        qrCodeData: qrData,
        locationLatitude: location.latitude,
        locationLongitude: location.longitude,
      });

      const success = (record as AttendanceRecord & { isPresent?: boolean }).isPresent !== false;
      const msg = success
        ? t('attendance.success')
        : (record as AttendanceRecord & { failureReason?: string }).failureReason ?? t('attendance.failed');

      setResult({ state: success ? 'success' : 'error', message: msg, record: record as AttendanceRecord });

      if (!success) {
        Toast.show({ type: 'error', text1: msg });
        setTimeout(reset, 3000);
      }
    } catch (err) {
      handleApiError(err);
      setResult({ state: 'error', message: t('common.error'), record: null });
      setTimeout(reset, 3000);
    }
  }, [result.state, t, reset]);

  return {
    hasPermission,
    torch,
    toggleTorch,
    scanState: result.state,
    scanMessage: result.message,
    scanRecord: result.record,
    onScan,
    reset,
  };
}
