'use client';


import React, { forwardRef, useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { cva } from 'class-variance-authority';
import { X, AlertCircle, GripVertical, Plus, Search } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface TagSuggestion {
  id: string | number;
  label: string;
  description?: string;
  color?: string;
}

export interface TagInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'> {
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
  suggestions?: TagSuggestion[];
  showSuggestions?: boolean;
  allowDragReorder?: boolean;
  variant?: 'default' | 'filled' | 'glass' | 'glass-light';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const tagInputVariants = cva(
  [
    'w-full rounded-xl border',
    'flex flex-wrap items-center gap-2',
    'transition-all duration-200',
    'focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-0',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    'min-h-[42px] p-2 cursor-text',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-white border-mtu-gray-300',
          'text-mtu-navy-900 placeholder:text-mtu-gray-400',
          'hover:border-mtu-gray-400',
          'focus-within:border-mtu-turquoise-500 focus-within:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-900 dark:border-mtu-navy-700 dark:text-white',
          'dark:hover:border-mtu-navy-600 dark:focus-within:border-mtu-turquoise-500',
        ].join(' '),
        filled: [
          'bg-mtu-gray-100 border-transparent',
          'text-mtu-navy-900 placeholder:text-mtu-gray-500',
          'hover:bg-mtu-gray-200',
          'focus-within:bg-white focus-within:border-mtu-turquoise-500 focus-within:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-800 dark:text-white',
          'dark:hover:bg-mtu-navy-700 dark:focus-within:bg-mtu-navy-900',
        ].join(' '),
        glass: [
          'backdrop-blur-lg',
          'bg-white/10 dark:bg-white/5',
          'border-white/20 dark:border-white/10',
          'text-white placeholder:text-white/60',
          'hover:bg-white/15 dark:hover:bg-white/10',
          'focus-within:border-mtu-turquoise-400 focus-within:ring-mtu-turquoise-400/20',
        ].join(' '),
        'glass-light': [
          'backdrop-blur-md',
          'bg-white/80 dark:bg-mtu-navy-900/80',
          'border-mtu-gray-200/50 dark:border-white/10',
          'text-mtu-navy-900 dark:text-white',
          'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
          'hover:bg-white/90 dark:hover:bg-mtu-navy-900/90',
          'focus-within:border-mtu-turquoise-500 focus-within:ring-mtu-turquoise-500/20',
        ].join(' '),
      },
      size: {
        sm: 'min-h-[36px] text-xs p-1.5',
        md: 'min-h-[42px] text-sm p-2',
        lg: 'min-h-[48px] text-base p-2.5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

const tagVariants = cva(
  [
    'inline-flex items-center gap-1 rounded-lg font-medium',
    'transition-all duration-200',
    'select-none',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-mtu-turquoise-100 text-mtu-turquoise-700',
          'hover:bg-mtu-turquoise-200',
          'dark:bg-mtu-turquoise-900/50 dark:text-mtu-turquoise-300',
          'dark:hover:bg-mtu-turquoise-900/70',
        ].join(' '),
        glass: [
          'backdrop-blur-sm',
          'bg-white/20 text-white',
          'hover:bg-white/30',
          'border border-white/20',
        ].join(' '),
      },
      size: {
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-2.5 py-1 text-xs',
        lg: 'px-3 py-1.5 text-sm',
      },
      draggable: {
        true: 'cursor-grab active:cursor-grabbing',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
      draggable: false,
    },
  }
);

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
      suggestions = [],
      showSuggestions = false,
      allowDragReorder = false,
      variant = 'default',
      size = 'md',
      className,
    },
    ref
  ) => {
    const [inputValue, setInputValue] = useState('');
    const [localError, setLocalError] = useState<string | null>(null);
    const [showSuggestionList, setShowSuggestionList] = useState(false);
    const [filteredSuggestions, setFilteredSuggestions] = useState<TagSuggestion[]>([]);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const hasError = !!error || !!localError;
    const isGlass = variant === 'glass' || variant === 'glass-light';

    // Update filtered suggestions
    useEffect(() => {
      if (showSuggestions && inputValue.length > 0) {
        const filtered = suggestions.filter(suggestion =>
          suggestion.label.toLowerCase().includes(inputValue.toLowerCase()) &&
          !value.includes(suggestion.label)
        );
        setFilteredSuggestions(filtered);
        setShowSuggestionList(filtered.length > 0);
      } else {
        setShowSuggestionList(false);
      }
    }, [inputValue, suggestions, value, showSuggestions]);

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
        setHighlightedIndex(-1);
        setShowSuggestionList(false);
      },
      [value, onChange, maxTags, allowDuplicates, validateTag]
    );

    const removeTag = useCallback(
      (tagToRemove: string) => {
        const newTags = value.filter(tag => tag !== tagToRemove);
        onChange?.(newTags);
        setLocalError(null);
      },
      [value, onChange]
    );

    const handleReorder = useCallback(
      (newTags: string[]) => {
        onChange?.(newTags);
      },
      [onChange]
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (showSuggestionList) {
          switch (e.key) {
            case 'ArrowDown':
              e.preventDefault();
              setHighlightedIndex(prev =>
                prev < filteredSuggestions.length - 1 ? prev + 1 : 0
              );
              break;
            case 'ArrowUp':
              e.preventDefault();
              setHighlightedIndex(prev =>
                prev > 0 ? prev - 1 : filteredSuggestions.length - 1
              );
              break;
            case 'Enter':
              e.preventDefault();
              if (highlightedIndex >= 0 && filteredSuggestions[highlightedIndex]) {
                addTag(filteredSuggestions[highlightedIndex].label);
              } else if (inputValue.trim()) {
                addTag(inputValue);
              }
              break;
            case 'Escape':
              setShowSuggestionList(false);
              setHighlightedIndex(-1);
              break;
          }
        } else {
          if (e.key === 'Enter' && inputValue.trim()) {
            e.preventDefault();
            addTag(inputValue);
          } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
            removeTag(value[value.length - 1]!);
          }
        }
      },
      [showSuggestionList, filteredSuggestions, highlightedIndex, inputValue, value, addTag, removeTag]
    );

    const handleSuggestionClick = useCallback(
      (suggestion: TagSuggestion) => {
        addTag(suggestion.label);
      },
      [addTag]
    );

    const handlePaste = useCallback(
      (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pastedText = e.clipboardData.getData('text');
        const tags = pastedText.split(/[,;\n\t]/).filter((t) => t.trim());

        tags.forEach((tag) => {
          addTag(tag);
        });
      },
      [addTag]
    );

    const handleContainerClick = useCallback(() => {
      inputRef.current?.focus();
    }, []);

    const renderTags = () => {
      if (allowDragReorder) {
        return (
          <Reorder.Group
            axis="x"
            values={value}
            onReorder={handleReorder}
            className="flex flex-wrap gap-2"
          >
            <AnimatePresence>
              {value.map((tag) => (
                <Reorder.Item
                  key={tag}
                  value={tag}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  whileDrag={{ scale: 1.05, zIndex: 10 }}
                >
                  <span
                    className={cn(
                      tagVariants({ variant: isGlass ? 'glass' : 'default', size, draggable: true })
                    )}
                  >
                    <GripVertical className="w-3 h-3 opacity-50 mr-1" />
                    {tag}
                    {!disabled && (
                      <motion.button
                        type="button"
                        title="Etiketi kaldır"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeTag(tag);
                        }}
                        className={cn(
                          'ml-1 transition-colors',
                          isGlass
                            ? 'hover:text-red-300 text-white/80'
                            : 'hover:text-mtu-red-600 text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
                        )}
                        whileHover={{ scale: 1.2 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <X className="w-3 h-3" />
                      </motion.button>
                    )}
                  </span>
                </Reorder.Item>
              ))}
            </AnimatePresence>
          </Reorder.Group>
        );
      }

      return (
        <AnimatePresence>
          {value.map((tag, index) => (
            <motion.span
              key={`${tag}-${index}`}
              initial={{ scale: 0.8, opacity: 0, x: -20 }}
              animate={{ scale: 1, opacity: 1, x: 0 }}
              exit={{ scale: 0.8, opacity: 0, x: 20 }}
              transition={{
                type: 'spring',
                stiffness: 500,
                damping: 30,
                delay: index * 0.05
              }}
              className={cn(
                tagVariants({ variant: isGlass ? 'glass' : 'default', size })
              )}
            >
              {tag}
              {!disabled && (
                <motion.button
                  type="button"
                  title="Etiketi kaldır"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeTag(tag);
                  }}
                  className={cn(
                    'ml-1 transition-colors',
                    isGlass
                      ? 'hover:text-red-300 text-white/80'
                      : 'hover:text-mtu-red-600 text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
                  )}
                  whileHover={{ scale: 1.2 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <X className="w-3 h-3" />
                </motion.button>
              )}
            </motion.span>
          ))}
        </AnimatePresence>
      );
    };

    return (
      <div className={cn('w-full space-y-2', className)}>
        {label && (
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
              {label}
            </label>
            {maxTags && (
              <motion.span
                className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400"
                animate={{
                  color: value.length >= maxTags ? '#ef4444' : undefined,
                }}
              >
                {value.length}/{maxTags}
              </motion.span>
            )}
          </div>
        )}

        <div className="relative">
          <motion.div
            ref={containerRef}
            onClick={handleContainerClick}
            className={cn(
              tagInputVariants({ variant: hasError ? 'default' : variant, size }),
              hasError && 'border-red-500 focus-within:border-red-500 focus-within:ring-red-500/20'
            )}
            whileFocus={{ scale: 1.01 }}
            transition={{ duration: 0.2 }}
          >
            {/* Tags */}
            {renderTags()}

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
                  setInputValue(e.target.value || '');
                  setLocalError(null);
                }}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder={value.length === 0 ? placeholder : ''}
                disabled={disabled}
                className={cn(
                  'flex-1 min-w-[120px] bg-transparent border-0 outline-none',
                  'text-mtu-navy-900 dark:text-white',
                  'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
                  'disabled:cursor-not-allowed'
                )}
              />
            )}

            {/* Add button for mobile */}
            {inputValue.trim() && (
              <motion.button
                type="button"
                onClick={() => addTag(inputValue)}
                className={cn(
                  'shrink-0 p-1 rounded-lg transition-colors',
                  isGlass
                    ? 'text-white/60 hover:text-white hover:bg-white/20'
                    : 'text-mtu-turquoise-600 hover:text-mtu-turquoise-700 hover:bg-mtu-turquoise-50'
                )}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Plus className="w-4 h-4" />
              </motion.button>
            )}
          </motion.div>

          {/* Suggestions Dropdown */}
          <AnimatePresence>
            {showSuggestionList && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className={cn(
                  'absolute top-full left-0 right-0 mt-2 z-50',
                  'backdrop-blur-lg',
                  'bg-white/95 dark:bg-mtu-navy-900/95',
                  'border border-mtu-gray-200/50 dark:border-white/20',
                  'rounded-xl shadow-2xl shadow-mtu-navy-500/10',
                  'max-h-48 overflow-y-auto'
                )}
              >
                {filteredSuggestions.map((suggestion, index) => (
                  <motion.button
                    key={suggestion.id}
                    type="button"
                    onClick={() => handleSuggestionClick(suggestion)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={cn(
                      'w-full px-4 py-3 text-left',
                      'flex items-center gap-3',
                      'transition-colors duration-150',
                      highlightedIndex === index
                        ? 'bg-mtu-turquoise-50 dark:bg-mtu-navy-800'
                        : 'hover:bg-mtu-gray-50 dark:hover:bg-mtu-navy-800'
                    )}
                    whileHover={{ x: 2 }}
                  >
                    <div className="shrink-0">
                      <Search className="w-4 h-4 text-mtu-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">
                        {suggestion.label}
                      </p>
                      {suggestion.description && (
                        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                          {suggestion.description}
                        </p>
                      )}
                    </div>
                    {highlightedIndex === index && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-2 h-2 rounded-full bg-mtu-turquoise-500"
                      />
                    )}
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Error message */}
        <AnimatePresence>
          {hasError && (
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-sm text-red-500 flex items-center gap-1.5"
              role="alert"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error || localError}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Hint message */}
        {!hasError && hint && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400"
          >
            {hint}
          </motion.p>
        )}

        {/* Helper text */}
        {allowDragReorder && value.length > 1 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 flex items-center gap-1"
          >
            <GripVertical className="w-3 h-3" />
            Etiketleri sürükleyip sıralayabilirsiniz
          </motion.p>
        )}
      </div>
    );
  }
);

TagInput.displayName = 'TagInput';