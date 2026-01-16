import { useState, useCallback } from 'react';
import { attendanceApi } from '@/services/api';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useDeviceFingerprint } from '@/hooks/useDeviceFingerprint';
import type { ScanState, AttendanceResponse, QRScannerState } from '../types';

interface UseQRScannerResult extends QRScannerState {
  startScanning: () => void;
  stopScanning: () => void;
  resetScanner: () => void;
  toggleTorch: () => void;
  handleScan: (qrCode: string) => Promise<void>;
  position: { latitude: number; longitude: number } | null;
  locationLoading: boolean;
  locationError: string | null;
}

export function useQRScanner(): UseQRScannerResult {
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [result, setResult] = useState<AttendanceResponse | null>(null);
  const [scannedCode, setScannedCode] = useState<string | null>(null);

  const {
    position,
    loading: locationLoading,
    error: locationError,
    getCurrentPosition
  } = useGeolocation();

  const { fingerprint } = useDeviceFingerprint();

  const startScanning = useCallback(() => {
    setScanState('scanning');
    setScannedCode(null);
    setResult(null);
    getCurrentPosition();
  }, [getCurrentPosition]);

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

  const handleScan = useCallback(async (qrCode: string) => {
    // Prevent duplicate scans
    if (scanState !== 'scanning' || scannedCode === qrCode) return;

    setScannedCode(qrCode);
    setScanState('processing');

    try {
      // Parse QR code - expected format: "sessionId:code" or just session code
      let sessionCode = qrCode;

      // Try to submit with code first
      const response = await attendanceApi.submitWithCode({
        sessionCode: sessionCode,
        latitude: position?.latitude,
        longitude: position?.longitude,
        deviceFingerprint: fingerprint || undefined,
      });

      setResult({
        success: response.success,
        message: response.message,
        sessionId: response.sessionId,
        isLocationValid: response.isLocationValid,
        distanceFromClassroom: response.distanceFromClassroom,
      });
      setScanState(response.success ? 'success' : 'error');
    } catch (error: any) {
      const errorMessage = error.response?.data?.message ||
                          error.response?.data?.error ||
                          'Yoklama kaydedilemedi. Lütfen tekrar deneyin.';

      setResult({
        success: false,
        message: errorMessage,
        isLocationValid: false,
        distanceFromClassroom: null,
      });
      setScanState('error');
    }
  }, [scanState, scannedCode, position, fingerprint]);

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
  };
}
