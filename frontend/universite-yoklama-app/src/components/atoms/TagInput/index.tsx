'use client';

import { forwardRef, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface TagInputProps {
  value?: string[];
  onChange?: (tags: string[]) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  maxTags?: number;
  allowDuplicates?: boolean;
  validateTag?: (tag: string) => boolean | string;
  variant?: 'default' | 'filled';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const TagInput = forwardRef<HTMLInputElement, TagInputProps>(
  (
    {
      value = [],
      onChange,
      placeholder = 'Enter tuşu ile ekle...',
      label,
      error,
      hint,
      disabled = false,
      maxTags,
      allowDuplicates = false,
      validateTag,
      variant = 'default',
      size = 'md',
      className,
    },
    ref
  ) => {
    const [inputValue, setInputValue] = useState('');
    const [localError, setLocalError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const hasError = !!error || !!localError;

    const addTag = useCallback(
      (tag: string) => {
        const trimmedTag = tag.trim();
        if (!trimmedTag) return;

        // Check max tags
        if (maxTags && value.length >= maxTags) {
          setLocalError(`En fazla ${maxTags} etiket ekleyebilirsiniz`);
          return;
        }

        // Check duplicates
        if (!allowDuplicates && value.includes(trimmedTag)) {
          setLocalError('Bu etiket zaten ekli');
          return;
        }

        // Custom validation
        if (validateTag) {
          const result = validateTag(trimmedTag);
          if (result !== true) {
            setLocalError(typeof result === 'string' ? result : 'Geçersiz etiket');
            return;
          }
        }

        setLocalError(null);
        onChange?.([...value, trimmedTag]);
        setInputValue('');
      },
      [value, onChange, maxTags, allowDuplicates, validateTag]
    );

    const removeTag = useCallback(
      (index: number) => {
        const newTags = value.filter((_, i) => i !== index);
        onChange?.(newTags);
        setLocalError(null);
      },
      [value, onChange]
    );

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addTag(inputValue);
      } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
        removeTag(value.length - 1);
      }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const pastedText = e.clipboardData.getData('text');
      const tags = pastedText.split(/[,;\n\t]/).filter((t) => t.trim());

      tags.forEach((tag) => {
        addTag(tag);
      });
    };

    const sizeClasses = {
      sm: 'min-h-[36px] text-xs',
      md: 'min-h-[42px] text-sm',
      lg: 'min-h-[48px] text-base',
    };

    const tagSizeClasses = {
      sm: 'px-2 py-0.5 text-xs',
      md: 'px-2.5 py-1 text-xs',
      lg: 'px-3 py-1.5 text-sm',
    };

    const variantClasses = {
      default: cn(
        'bg-white border-mtu-gray-300',
        'focus-within:border-mtu-turquoise-500 focus-within:ring-2 focus-within:ring-mtu-turquoise-500/20',
        'dark:bg-mtu-navy-900 dark:border-mtu-navy-700',
        hasError && 'border-red-500'
      ),
      filled: cn(
        'bg-mtu-gray-100 border-transparent',
        'focus-within:bg-white focus-within:border-mtu-turquoise-500',
        'dark:bg-mtu-navy-800',
        hasError && 'bg-red-50'
      ),
    };

    return (
      <div className={cn('w-full space-y-1.5', className)}>
        {label && (
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-mtu-navy-900 dark:text-white">
              {label}
            </label>
            {maxTags && (
              <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                {value.length}/{maxTags}
              </span>
            )}
          </div>
        )}

        <div
          onClick={() => inputRef.current?.focus()}
          className={cn(
            'flex flex-wrap items-center gap-2 p-2 rounded-xl border cursor-text',
            'transition-all duration-200',
            variantClasses[variant],
            sizeClasses[size],
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          {/* Tags */}
          <AnimatePresence>
            {value.map((tag, index) => (
              <motion.span
                key={`${tag}-${index}`}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg font-medium',
                  'bg-mtu-turquoise-100 text-mtu-turquoise-700',
                  'dark:bg-mtu-turquoise-900/50 dark:text-mtu-turquoise-300',
                  tagSizeClasses[size]
                )}
              >
                {tag}
                {!disabled && (
                  <button
                    type="button"
                    title="Remove tag"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeTag(index);
                    }}
                    className="hover:text-mtu-turquoise-900 dark:hover:text-mtu-turquoise-100 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </motion.span>
            ))}
          </AnimatePresence>

          {/* Input */}
          {(!maxTags || value.length < maxTags) && (
            <input
              ref={(el) => {
                inputRef.current = el;
                if (typeof ref === 'function') ref(el);
                else if (ref) ref.current = el;
              }}
              type="text"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                setLocalError(null);
              }}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={value.length === 0 ? placeholder : ''}
              disabled={disabled}
              className={cn(
                'flex-1 min-w-[120px] bg-transparent border-0 outline-none',
                'text-mtu-navy-900 dark:text-white',
                'placeholder:text-mtu-gray-400',
                'disabled:cursor-not-allowed'
              )}
            />
          )}
        </div>

        {/* Error */}
        {hasError && (
          <p className="flex items-center gap-1.5 text-xs text-red-500">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {error || localError}
          </p>
        )}

        {/* Hint */}
        {!hasError && hint && (
          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{hint}</p>
        )}
      </div>
    );
  }
);

TagInput.displayName = 'TagInput';
