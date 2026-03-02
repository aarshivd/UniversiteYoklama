'use client';

import { useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, File, FileText, Image, X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';
import type { UploadedFile } from '../types';
import { EXCUSE_FILE_CONFIG } from '../types';

interface FileUploadProps {
  readonly uploadedFile: UploadedFile | null;
  readonly onUpload: (file: File) => void;
  readonly onRemove: () => void;
  readonly disabled?: boolean;
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getFileIcon = (type: string) => {
  if (type.startsWith('image/')) return Image;
  if (type === 'application/pdf') return FileText;
  return File;
};

export default function FileUpload({
  uploadedFile,
  onUpload,
  onRemove,
  disabled,
}: Readonly<FileUploadProps>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (disabled) return;

      const file = e.dataTransfer.files.item(0);
      if (file) {
        onUpload(file);
      }
    },
    [disabled, onUpload]
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.item(0);
      if (file) {
        onUpload(file);
      }
      // Reset input value so same file can be selected again
      e.target.value = '';
    },
    [onUpload]
  );

  const handleClick = useCallback(() => {
    if (!disabled && inputRef.current) {
      inputRef.current.click();
    }
  }, [disabled]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
        e.preventDefault();
        inputRef.current?.click();
      }
    },
    [disabled]
  );

  return (
    <div className="space-y-3">
      <label id="file-upload-label" className="block text-sm font-medium text-mtu-gray-600 dark:text-mtu-gray-400">
        {'Belge Ekle'} <span className="text-mtu-gray-500">{'(opsiyonel)'}</span>
      </label>

      <AnimatePresence mode="wait">
        {!uploadedFile ? (
          <motion.div
            key="dropzone"
            initial={reducedMotion ? undefined : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-labelledby="file-upload-label"
            aria-describedby="file-upload-hint"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            className={cn(
              'relative p-8 rounded-xl border-2 border-dashed transition-all duration-200',
              'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-mtu-navy-900',
              disabled
                ? 'bg-mtu-gray-50 dark:bg-white/5 border-mtu-gray-200 dark:border-white/10 cursor-not-allowed opacity-50'
                : 'bg-mtu-navy-50/30 dark:bg-white/5 border-mtu-navy-200 dark:border-white/20 hover:border-mtu-turquoise-500/50 hover:bg-mtu-navy-50/60 dark:hover:bg-white/10 cursor-pointer'
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept={EXCUSE_FILE_CONFIG.allowedExtensions}
              onChange={handleFileChange}
              disabled={disabled}
              className="sr-only"
              tabIndex={-1}
              aria-label="Belge dosyası seçin"
            />

            <div className="flex flex-col items-center text-center">
              <div
                className="w-14 h-14 rounded-full bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 flex items-center justify-center mb-4"
                aria-hidden="true"
              >
                <Upload className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <p className="text-sm font-medium text-mtu-navy-900 dark:text-white mb-1">
                {'Belge yüklemek için tıklayın veya sürükleyin'}
              </p>
              <p id="file-upload-hint" className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                {'JPG, PNG, PDF, DOC, DOCX • Maksimum '}{EXCUSE_FILE_CONFIG.maxSizeMB}{'MB'}
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="file"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            role="status"
            aria-live="polite"
            aria-label={
              uploadedFile.status === 'uploading'
                ? `${uploadedFile.fileName} yükleniyor`
                : uploadedFile.status === 'error'
                  ? `${uploadedFile.fileName} yüklenemedi: ${uploadedFile.error}`
                  : uploadedFile.status === 'success'
                    ? `${uploadedFile.fileName} başarıyla yüklendi`
                    : uploadedFile.fileName
            }
            className={cn(
              'p-4 rounded-xl border transition-colors duration-200',
              uploadedFile.status === 'error'
                ? 'bg-mtu-orange-50 dark:bg-mtu-orange-500/10 border-mtu-orange-300 dark:border-mtu-orange-500/30'
                : uploadedFile.status === 'success'
                  ? 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-300 dark:border-mtu-turquoise-500/30'
                  : 'bg-mtu-navy-50/30 dark:bg-white/5 border-mtu-navy-200 dark:border-white/10'
            )}
          >
            <div className="flex items-center gap-3">
              {/* File Icon */}
              <div
                className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
                  uploadedFile.status === 'error'
                    ? 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20'
                    : uploadedFile.status === 'success'
                      ? 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20'
                      : 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20'
                )}
                aria-hidden="true"
              >
                {uploadedFile.status === 'uploading' ? (
                  <Loader2
                    className={cn('w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400', !reducedMotion && 'animate-spin')}
                  />
                ) : uploadedFile.status === 'error' ? (
                  <AlertCircle className="w-6 h-6 text-mtu-orange-600 dark:text-mtu-orange-400" />
                ) : uploadedFile.status === 'success' ? (
                  <CheckCircle className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                ) : (
                  (() => {
                    const FileIcon = getFileIcon(uploadedFile.file.type);
                    return <FileIcon className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />;
                  })()
                )}
              </div>

              {/* File Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">{uploadedFile.fileName}</p>
                <p
                  className={cn(
                    'text-xs',
                    uploadedFile.status === 'error'
                      ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
                      : uploadedFile.status === 'success'
                        ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
                        : 'text-mtu-gray-500 dark:text-mtu-gray-400'
                  )}
                >
                  {uploadedFile.status === 'uploading' && 'Yükleniyor...'}
                  {uploadedFile.status === 'error' && (uploadedFile.error || 'Yükleme başarısız')}
                  {uploadedFile.status === 'success' && `${formatFileSize(uploadedFile.fileSize)} • Yüklendi`}
                  {uploadedFile.status === 'idle' && formatFileSize(uploadedFile.fileSize)}
                </p>
              </div>

              {/* Remove Button */}
              {uploadedFile.status !== 'uploading' && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove();
                  }}
                  disabled={disabled}
                  aria-label={`${uploadedFile.fileName} dosyasını kaldır`}
                  className="text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
        {'Mazeret belgesi (sağlık raporu, izin belgesi vb.) yükleyerek başvurunuzu destekleyebilirsiniz.'}
      </p>
    </div>
  );
}
