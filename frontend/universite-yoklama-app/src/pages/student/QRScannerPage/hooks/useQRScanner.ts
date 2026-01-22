import { useState, useCallback, useRef, useEffect } from 'react';
import { attendanceApi } from '@/services/api';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useDeviceFingerprint } from '@/hooks/useDeviceFingerprint';
import { handleApiError } from '@/utils/errorHandler';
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

      // Submit attendance with code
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
    } catch (error) {
      const errorMessage = handleApiError(error, {
        showToast: false,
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
  };
}
