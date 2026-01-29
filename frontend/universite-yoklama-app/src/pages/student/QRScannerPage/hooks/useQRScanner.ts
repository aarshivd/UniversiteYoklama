'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { attendanceApi } from '@/services/api';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useDeviceFingerprint } from '@/hooks/useDeviceFingerprint';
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

  // Use enhanced geolocation with auto-refresh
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
    autoRefresh: true,
    refreshInterval: 4000, // 4 seconds
    minAccuracy: 100, // 100 meters (for display purposes)
    showToasts: false, // We handle toasts ourselves
  });

  const { fingerprint } = useDeviceFingerprint();

  // Determine if scanning can start - only requires position to be available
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

    setScanState('scanning');
    setScannedCode(null);
    setResult(null);
  }, [locationHasPosition, locationLoading]);

  const stopScanning = useCallback(() => {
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

  // Use refs for optimization
  const scanStateRef = useRef(scanState);
  const scannedCodeRef = useRef(scannedCode);

  useEffect(() => {
    scanStateRef.current = scanState;
    scannedCodeRef.current = scannedCode;
  }, [scanState, scannedCode]);

  const handleScan = useCallback(async (qrCode: string) => {
    // Prevent duplicate scans
    if (scanStateRef.current !== 'scanning' || scannedCodeRef.current === qrCode) return;

    setScannedCode(qrCode);
    setScanState('processing');

    try {
      // Parse QR code - expected format: JSON object or just session code
      let sessionId: number | undefined;
      let sessionCode = qrCode;

      try {
        // Try to parse as JSON first
        const qrData = JSON.parse(qrCode);
        if (qrData.sessionId && qrData.sessionCode) {
          sessionId = qrData.sessionId;
          sessionCode = qrData.sessionCode;
        }
      } catch {
        // If not JSON, use as-is (backward compatibility)
        sessionCode = qrCode;
      }

      // Submit attendance with code and location
      const response = await attendanceApi.submitWithCode({
        sessionId: sessionId || 0, // Use 0 if sessionId not available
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
      setScanState(response.success ? 'success' : 'error');

      if (response.success) {
        toast.success('Yoklama başarıyla kaydedildi!');
      } else {
        toast.error(response.message || 'Yoklama kaydedilemedi.');
      }
    } catch (error) {
      const errorMessage = handleApiError(error, {
        showToast: true,
        defaultMessage: 'Yoklama kaydedilemedi. Lütfen tekrar deneyin.'
      });

      setResult({
        success: false,
        message: errorMessage,
        isLocationValid: false,
        distanceFromClassroom: null,
      });
      setScanState('error');
    }
  }, [position, fingerprint]);

  return {
    scanState,
    torchEnabled,
    cameraPermission: 'prompt', // Handled in component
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
