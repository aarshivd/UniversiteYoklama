'use client';

import { useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  File,
  FileText,
  Image,
  X,
  CheckCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import type { UploadedFile } from '../types';

interface FileUploadProps {
  uploadedFile: UploadedFile | null;
  onUpload: (file: File) => void;
  onRemove: () => void;
  disabled?: boolean;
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
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (disabled) return;

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      onUpload(files[0]);
    }
  }, [disabled, onUpload]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onUpload(files[0]);
    }
    // Reset input value so same file can be selected again
    e.target.value = '';
  }, [onUpload]);

  const handleClick = useCallback(() => {
    if (!disabled && inputRef.current) {
      inputRef.current.click();
    }
  }, [disabled]);

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-mtu-gray-300">
        Belge Ekle <span className="text-mtu-gray-500">(opsiyonel)</span>
      </label>

      <AnimatePresence mode="wait">
        {!uploadedFile ? (
          <motion.div
            key="dropzone"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleClick}
            className={`
              relative p-8 rounded-xl border-2 border-dashed transition-all duration-200
              ${disabled
                ? 'bg-white/5 border-white/10 cursor-not-allowed opacity-50'
                : 'bg-white/5 border-white/20 hover:border-mtu-turquoise-500/50 hover:bg-white/10 cursor-pointer'
              }
            `}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
              onChange={handleFileChange}
              disabled={disabled}
              className="hidden"
            />

            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center mb-4">
                <Upload className="w-7 h-7 text-mtu-turquoise-400" />
              </div>
              <p className="text-sm font-medium text-white mb-1">
                Belge yüklemek için tıklayın veya sürükleyin
              </p>
              <p className="text-xs text-mtu-gray-400">
                JPG, PNG, PDF, DOC, DOCX • Maksimum 10MB
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="file"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={`
              p-4 rounded-xl border transition-colors duration-200
              ${uploadedFile.status === 'error'
                ? 'bg-red-500/10 border-red-500/30'
                : uploadedFile.status === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-white/5 border-white/10'
              }
            `}
          >
            <div className="flex items-center gap-3">
              {/* File Icon */}
              <div className={`
                w-12 h-12 rounded-xl flex items-center justify-center shrink-0
                ${uploadedFile.status === 'error'
                  ? 'bg-red-500/20'
                  : uploadedFile.status === 'success'
                    ? 'bg-emerald-500/20'
                    : 'bg-mtu-turquoise-500/20'
                }
              `}>
                {uploadedFile.status === 'uploading' ? (
                  <Loader2 className="w-6 h-6 text-mtu-turquoise-400 animate-spin" />
                ) : uploadedFile.status === 'error' ? (
                  <AlertCircle className="w-6 h-6 text-red-400" />
                ) : uploadedFile.status === 'success' ? (
                  <CheckCircle className="w-6 h-6 text-emerald-400" />
                ) : (
                  (() => {
                    const FileIcon = getFileIcon(uploadedFile.file.type);
                    return <FileIcon className="w-6 h-6 text-mtu-turquoise-400" />;
                  })()
                )}
              </div>

              {/* File Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {uploadedFile.fileName}
                </p>
                <p className={`text-xs ${
                  uploadedFile.status === 'error' ? 'text-red-400' :
                  uploadedFile.status === 'success' ? 'text-emerald-400' :
                  'text-mtu-gray-400'
                }`}>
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
                  className="text-mtu-gray-400 hover:text-white shrink-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="text-xs text-mtu-gray-500">
        Mazeret belgesi (sağlık raporu, izin belgesi vb.) yükleyerek başvurunuzu destekleyebilirsiniz.
      </p>
    </div>
  );
}
