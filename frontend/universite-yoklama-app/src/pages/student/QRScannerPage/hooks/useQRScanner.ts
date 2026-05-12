'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { attendanceApi } from '@/services/api';
import { useGeolocation } from '@/hooks/useGeolocation';
import { handleApiError } from '@/utils/errorHandler';
import { toast } from '@/components/molecules/Toast';
import type { ScanState, AttendanceResponse, QRScannerState } from '../types';

interface UseQRScannerResult extends QRScannerState {
  startScanning: () => void;
  stopScanning: () => void;
  resetScanner: () => void;
  toggleTorch: () => void;
  handleScan: (qrCode: string) => Promise<void>;
  position: { latitude: number; longitude: number; accuracy?: number; timestamp?: number } | null;
  locationLoading: boolean;
  locationError: string | null;
  locationIsValid: boolean;
  locationHasPosition: boolean;
  locationRefreshing: boolean;
  locationLastUpdated: Date | null;
  canStartScanning: boolean;
  getCurrentPosition: () => void;
}

export function useQRScanner(): UseQRScannerResult {
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [result, setResult] = useState<AttendanceResponse | null>(null);
  const [scannedCode, setScannedCode] = useState<string | null>(null);

  const [isAutoRefreshEnabled, setIsAutoRefreshEnabled] = useState(false);

  const {
    position,
    loading: locationLoading,
    isRefreshing: locationRefreshing,
    error: locationError,
    isValid: locationIsValid,
    hasPosition: locationHasPosition,
    lastUpdated: locationLastUpdated,
    getCurrentPosition,
  } = useGeolocation({
    autoRefresh: isAutoRefreshEnabled,
    refreshInterval: 15000,
    minAccuracy: 100,
    showToasts: false,
  });

  const canStartScanning = useMemo(() => {
    return locationHasPosition && !locationLoading;
  }, [locationHasPosition, locationLoading]);

  const startScanning = useCallback(() => {
    if (!locationHasPosition) {
      toast.error('Konum alınamadı. Lütfen konum izinlerinizi kontrol edin.');
      return;
    }

    if (locationLoading) {
      toast.warning('Konum alınıyor, lütfen bekleyin...');
      return;
    }

    setIsAutoRefreshEnabled(true);
    setScanState('scanning');
    setScannedCode(null);
    setResult(null);
  }, [locationHasPosition, locationLoading]);

  const stopScanning = useCallback(() => {
    setIsAutoRefreshEnabled(false);
    setScanState('idle');
  }, []);

  const resetScanner = useCallback(() => {
    setScanState('idle');
    setResult(null);
    setScannedCode(null);
  }, []);

  const toggleTorch = useCallback(() => {
    setTorchEnabled(prev => !prev);
  }, []);

  const scanStateRef = useRef(scanState);
  const scannedCodeRef = useRef(scannedCode);

  useEffect(() => {
    scanStateRef.current = scanState;
    scannedCodeRef.current = scannedCode;
  }, [scanState, scannedCode]);

  const handleScan = useCallback(async (qrCode: string) => {
    if (scanStateRef.current !== 'scanning' || scannedCodeRef.current === qrCode) return;

    setScannedCode(qrCode);
    setScanState('processing');

    try {
      let sessionId: number | undefined;
      let sessionCode = qrCode;

      const pipeParts = qrCode.split('|');
      if (pipeParts.length === 4 && !isNaN(Number(pipeParts[0]))) {
        sessionId = parseInt(pipeParts[0]!, 10);
        sessionCode = pipeParts[1]!;
        console.log('[QR Debug] Compact pipe format:', { sessionId, sessionCode });
      } else {
        try {
          const qrData = JSON.parse(qrCode);

          if (typeof qrData.payload === 'string' && typeof qrData.sig === 'string') {
            const innerData = JSON.parse(qrData.payload);
            const parsedSessionId = innerData.sessionId ?? innerData.SessionId;
            const parsedSessionCode = innerData.sessionCode ?? innerData.SessionCode;
            if (parsedSessionId && parsedSessionCode) {
              sessionId = parsedSessionId;
              sessionCode = parsedSessionCode;
            }
            console.log('[QR Debug] HMAC JSON format:', { sessionId: parsedSessionId, sessionCode: parsedSessionCode });
          } else {
            const parsedSessionId = qrData.sessionId ?? qrData.SessionId;
            const parsedSessionCode = qrData.sessionCode ?? qrData.SessionCode;
            if (parsedSessionId && parsedSessionCode) {
              sessionId = parsedSessionId;
              sessionCode = parsedSessionCode;
            }
            console.log('[QR Debug] Legacy JSON format:', { sessionId: parsedSessionId, sessionCode: parsedSessionCode });
          }
        } catch {
          sessionCode = qrCode;
          console.log('[QR Debug] Raw string fallback, code:', qrCode.substring(0, 50));
        }
      }

      console.log('[QR Debug] Final values -> sessionId:', sessionId, 'sessionCode:', sessionCode);

      const response = await attendanceApi.submitWithCode({
        sessionId: sessionId || 0,
        sessionCode: sessionCode,
        latitude: position?.latitude,
        longitude: position?.longitude,
      });

      setResult({
        success: response.success,
        message: response.message,
        sessionId: response.sessionId,
        isLocationValid: response.isLocationValid,
        distanceFromClassroom: response.distanceFromClassroom,
      });
      setIsAutoRefreshEnabled(false);
      setScanState(response.success ? 'success' : 'error');

      if (response.success) {
        toast.success('Yoklama başarıyla kaydedildi!');
      } else {
        toast.error(response.message || 'Yoklama kaydedilemedi.');
      }
    } catch (error) {
      const axiosErr = error as any;
      const serverMsg = axiosErr?.response?.data?.message || axiosErr?.response?.data?.error;
      console.error('[QR Debug] API Error:', axiosErr?.response?.status, serverMsg, axiosErr?.response?.data);

      const errorMessage = handleApiError(error, {
        showToast: true,
        defaultMessage: serverMsg || 'Yoklama kaydedilemedi. Lütfen tekrar deneyin.'
      });

      setResult({
        success: false,
        message: errorMessage,
        isLocationValid: false,
        distanceFromClassroom: null,
      });
      setIsAutoRefreshEnabled(false);
      setScanState('error');
    }
  }, [position]);

  return {
    scanState,
    torchEnabled,
    cameraPermission: 'prompt',
    result,
    scannedCode,
    startScanning,
    stopScanning,
    resetScanner,
    toggleTorch,
    handleScan,
    position,
    locationLoading,
    locationError,
    locationIsValid,
    locationHasPosition,
    locationRefreshing,
    locationLastUpdated,
    canStartScanning,
    getCurrentPosition,
  };
}

