'use client';


import { useEffect, useRef, useState, forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Camera, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/utils/cn';

import { GlassCard } from '../GlassCard';
import { Button } from '../../atoms/Button';
import { Icon } from '../../atoms/Icon';

export interface QRScannerProps {
  onScan: (result: string) => void;
  onError?: (error: Error) => void;
  onClose?: () => void;
  className?: string;
  showCloseButton?: boolean;
}

export const QRScanner = forwardRef<HTMLDivElement, QRScannerProps>(
  (
    {
      onScan,
      onError,
      onClose,
      className,
      showCloseButton = true,
      ...props
    },
    ref
  ) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [scanned, setScanned] = useState(false);

    useEffect(() => {
      const startScanning = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: 'environment', // Use back camera on mobile
            },
          });

          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            streamRef.current = stream;
            setIsScanning(true);
            setError(null);
          }

          // Initialize QR code scanner
          const initScanner = async () => {
            try {
              const { BrowserQRCodeReader } = await import('@zxing/browser');
              const codeReader = new BrowserQRCodeReader();

              const scan = async () => {
                if (!videoRef.current || scanned) return;

                try {
                  // Result is handled in the callback, outer value is not used
                  await codeReader.decodeFromVideoDevice(
                    undefined,
                    videoRef.current,
                    (result, error) => {
                      if (result) {
                        setScanned(true);
                        onScan(result.getText());
                        stopScanning();
                      } else if (error && error.name !== 'NotFoundException') {
                        onError?.(error as Error);
                      }
                    }
                  );
                } catch (err) {
                  console.error('Scan error:', err);
                  onError?.(err as Error);
                }
              };

              scan();
            } catch (err) {
              console.error('Failed to initialize scanner:', err);
              setError('Failed to initialize QR scanner');
              onError?.(err as Error);
            }
          };

          initScanner();
        } catch (err) {
          const errorMessage =
            err instanceof Error
              ? err.message
              : 'Failed to access camera. Please check permissions.';
          setError(errorMessage);
          onError?.(err as Error);
        }
      };

      startScanning();

      return () => {
        stopScanning();
      };
    }, [onScan, onError, scanned]);

    const stopScanning = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      setIsScanning(false);
    };

    const handleClose = () => {
      stopScanning();
      onClose?.();
    };

    return (
      <GlassCard
        ref={ref}
        variant="strong"
        padding="md"
        className={cn('relative w-full max-w-md mx-auto', className)}
        {...props}
      >
        {showCloseButton && (
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 z-10 text-white hover:text-gray-300 focus:outline-none focus:ring-2 focus:ring-turquoise-500 rounded"
            aria-label="Close scanner"
          >
            <Icon icon={X} size="md" />
          </button>
        )}

        <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
            aria-label="Camera feed for QR code scanning"
          />

          {!isScanning && !error && (
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-white text-center"
              >
                <Icon icon={Camera} size="xl" className="mx-auto mb-2" />
                <p className="text-sm">Initializing camera...</p>
              </motion.div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center p-4"
              >
                <Icon icon={AlertCircle} size="xl" className="text-red-500 mx-auto mb-2" />
                <p className="text-white text-sm mb-4">{error}</p>
                <Button variant="primary" size="sm" onClick={() => window.location.reload()}>
                  Retry
                </Button>
              </motion.div>
            </div>
          )}

          {scanned && (
            <div className="absolute inset-0 flex items-center justify-center bg-green-500/20">
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center"
              >
                <Icon icon={CheckCircle2} size="xl" className="text-green-500 mx-auto mb-2" />
                <p className="text-white text-sm font-medium">QR Code Scanned!</p>
              </motion.div>
            </div>
          )}

          {/* Scanning overlay */}
          {isScanning && !error && !scanned && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-0 border-4 border-turquoise-500 rounded-lg m-8" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <motion.div
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="w-48 h-48 border-2 border-turquoise-500 rounded-lg"
                />
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 text-center">
          <p className="text-sm text-gray-300">
            {isScanning && !scanned
              ? 'Point your camera at a QR code'
              : scanned
                ? 'Scan complete!'
                : 'Camera access required'}
          </p>
        </div>
      </GlassCard>
    );
  }
);

QRScanner.displayName = 'QRScanner';

export default QRScanner;