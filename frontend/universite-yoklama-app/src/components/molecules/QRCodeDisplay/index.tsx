'use client';

import React, { useEffect, useRef, useState, forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Copy, Download, CheckCircle2 } from 'lucide-react';
import { cn } from '@/utils/cn';

import { GlassCard } from '../GlassCard';
import { Button } from '../../atoms/Button';
import { Icon } from '../../atoms/Icon';

export interface QRCodeDisplayProps {
  value: string;
  size?: number;
  className?: string;
  showActions?: boolean;
  onCopy?: (value: string) => void;
  onDownload?: (value: string) => void;
}

export const QRCodeDisplay = forwardRef<HTMLDivElement, QRCodeDisplayProps>(
  (
    {
      value,
      size = 256,
      className,
      showActions = true,
      onCopy,
      onDownload,
      ...props
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
      const generateQRCode = async () => {
        if (!canvasRef.current || !value) return;

        try {
          // Dynamic import for qrcode library
          const QRCode = (await import('qrcode')).default;
          await QRCode.toCanvas(canvasRef.current, value, {
            width: size,
            margin: 2,
            color: {
              dark: '#1e293b', // slate-800
              light: '#ffffff',
            },
          });
        } catch (error) {
          console.error('Failed to generate QR code:', error);
          // Fallback: draw error message
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ef4444';
            ctx.font = '16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('QR Code Error', size / 2, size / 2);
          }
        }
      };

      generateQRCode();
    }, [value, size]);

    const handleCopy = async () => {
      try {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        onCopy?.(value);
        setTimeout(() => setCopied(false), 2000);
      } catch (error) {
        console.error('Failed to copy:', error);
      }
    };

    const handleDownload = () => {
      if (!canvasRef.current) return;

      const link = document.createElement('a');
      link.download = `qrcode-${Date.now()}.png`;
      link.href = canvasRef.current.toDataURL('image/png');
      link.click();
      onDownload?.(value);
    };

    return (
      <GlassCard
        ref={ref}
        variant="default"
        padding="md"
        className={cn('flex flex-col items-center gap-4', className)}
        {...props}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="backdrop-blur-md bg-white/20 dark:bg-black/30 border border-white/30 rounded-xl p-4"
        >
          <canvas
            ref={canvasRef}
            width={size}
            height={size}
            className="block"
            aria-label="QR Code"
          />
        </motion.div>

        {showActions && (
          <div className="flex items-center gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="flex-1 flex items-center justify-center gap-2"
            >
              {copied ? (
                <>
                  <Icon icon={CheckCircle2} size="sm" className="text-green-500" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Icon icon={Copy} size="sm" />
                  <span>Copy</span>
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              className="flex-1 flex items-center justify-center gap-2"
            >
              <Icon icon={Download} size="sm" />
              <span>Download</span>
            </Button>
          </div>
        )}

        <p className="text-xs text-gray-500 dark:text-gray-400 text-center break-all max-w-xs">
          {value}
        </p>
      </GlassCard>
    );
  }
);

QRCodeDisplay.displayName = 'QRCodeDisplay';

export default QRCodeDisplay;