import { useState, useRef, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, File as FileIcon, AlertCircle, FileText, Image as ImageIcon } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from '@/components/atoms/Button';

export interface FileUploadProps {
  value?: File | null;
  onChange?: (file: File | null) => void;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  accept?: string;
  maxSize?: number; // in bytes
  showPreview?: boolean;
  variant?: 'default' | 'compact';
  className?: string;
  id?: string;
}

export function FileUpload({
  value,
  onChange,
  label,
  error,
  hint,
  disabled = false,
  accept = 'image/*,.pdf',
  maxSize = 5 * 1024 * 1024, // 5MB default
  showPreview = true,
  variant = 'default',
  className,
  id,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const generatedId = useId();
  const uploadId = id || generatedId;
  const hasError = !!error;

  const handleFileSelect = (file: File) => {
  
    if (disabled) return;

    // Check file size
    if (file.size > maxSize) {
      onChange?.(null);
      return;
    }

    onChange?.(file);

    // Generate preview for images
    if (file.type.startsWith('image/') && showPreview) {
      const reader = new FileReader();
      reader.onloadend = () => {
  
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
  
    e.preventDefault();
    setIsDragging(false);

    if (disabled) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
  
    e.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = () => {
  
    setIsDragging(false);
  };

  const handleRemove = () => {
  
    onChange?.(null);
    setPreview(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes: number): string => {
  
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const getFileIcon = (file: File) => {
  
    if (file.type.startsWith('image/')) return <ImageIcon className="h-5 w-5" />;
    if (file.type === 'application/pdf') return <FileText className="h-5 w-5" />;
    return <FileIcon className="h-5 w-5" />;
  };

  if (variant === 'compact' && value) {
    return (
      <div className={cn('w-full space-y-1.5', className)}>
        {label && (
          <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
            {label}
          </label>
        )}

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={cn(
            'flex items-center gap-3 p-3 rounded-xl border',
            hasError
              ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
              : 'border-mtu-gray-200 bg-white dark:border-mtu-navy-700 dark:bg-mtu-navy-900'
          )}
        >
          <div className="flex-shrink-0 text-mtu-turquoise-500">
            {getFileIcon(value)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">
              {value.name}
            </p>
            <p className="text-xs text-mtu-gray-500">
              {formatFileSize(value.size)}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleRemove}
            disabled={disabled}
          >
            <X className="h-4 w-4" />
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={cn('w-full space-y-3', className)}>
      {label && (
        <label
          htmlFor={uploadId}
          className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
        >
          {label}
        </label>
      )}

      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          'relative rounded-xl border-2 border-dashed transition-all duration-200',
          isDragging
            ? 'border-mtu-turquoise-500 bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/10'
            : hasError
            ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
            : 'border-mtu-gray-300 bg-white dark:border-mtu-navy-700 dark:bg-mtu-navy-900',
          !disabled && 'hover:border-mtu-turquoise-400',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <input
          ref={inputRef}
          id={uploadId}
          type="file"
          accept={accept}
          onChange={handleChange}
          disabled={disabled}
          className="sr-only"
        />

        <AnimatePresence mode="wait">
          {value ? (
            <motion.div
              key="preview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-6"
            >
              <div className="flex flex-col items-center gap-4">
                {preview ? (
                  <img
                    src={preview}
                    alt="Preview"
                    className="max-h-40 rounded-lg object-contain"
                  />
                ) : (
                  <div className="flex items-center justify-center w-16 h-16 rounded-lg bg-mtu-turquoise-100 dark:bg-mtu-turquoise-900/20 text-mtu-turquoise-600">
                    {getFileIcon(value)}
                  </div>
                )}

                <div className="text-center">
                  <p className="font-medium text-mtu-navy-900 dark:text-white">
                    {value.name}
                  </p>
                  <p className="text-sm text-mtu-gray-500">
                    {formatFileSize(value.size)}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRemove}
                  disabled={disabled}
                  leftIcon={<X className="h-4 w-4" />}
                >
                  Kaldır
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.label
              key="upload"
              htmlFor={uploadId}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={cn(
                'flex flex-col items-center justify-center p-8 cursor-pointer',
                disabled && 'cursor-not-allowed'
              )}
            >
              <div className={cn(
                'flex items-center justify-center w-12 h-12 rounded-xl mb-4',
                isDragging
                  ? 'bg-mtu-turquoise-100 text-mtu-turquoise-600'
                  : 'bg-mtu-gray-100 text-mtu-gray-500 dark:bg-mtu-navy-800 dark:text-mtu-gray-400'
              )}>
                <Upload className="h-6 w-6" />
              </div>

              <p className="text-sm font-medium text-mtu-navy-900 dark:text-white mb-1">
                {isDragging ? 'Dosyayı bırakın' : 'Dosya yüklemek için tıklayın veya sürükleyin'}
              </p>

              <p className="text-xs text-mtu-gray-500">
                Maksimum {formatFileSize(maxSize)}
              </p>
            </motion.label>
          )}
        </AnimatePresence>
      </div>

      {hasError && (
        <p className="text-sm text-red-500 flex items-center gap-1.5" role="alert">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
          {error}
        </p>
      )}

      {!hasError && hint && (
        <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{hint}</p>
      )}
    </div>
  );
}
