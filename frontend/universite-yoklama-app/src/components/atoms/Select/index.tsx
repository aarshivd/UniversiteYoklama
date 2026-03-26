'use client';


import React, { forwardRef, useState, useRef, useId, useMemo, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { ChevronDown, Check, AlertCircle, Search, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
  description?: string;
  icon?: React.ReactNode | LucideIcon;
  group?: string;
}

export interface SelectProps extends VariantProps<typeof selectVariants> {
  options: SelectOption[];
  value?: string | number;
  onChange?: (value: string | number) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  searchable?: boolean;
  clearable?: boolean;
  floatingLabel?: boolean;
  maxHeight?: string;
  className?: string;
  id?: string;
}

const selectVariants = cva(
  [
    'w-full rounded-xl border',
    'flex items-center justify-between gap-2',
    'transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-0',
    'disabled:opacity-50 disabled:cursor-not-allowed',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-white/80 backdrop-blur-sm border-mtu-navy-200/40',
          'text-mtu-navy-900 placeholder:text-mtu-gray-400',
          'hover:border-mtu-navy-300/60 hover:bg-white/90',
          'focus:border-mtu-turquoise-500 focus:bg-white focus:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-900/60 dark:backdrop-blur-sm dark:border-mtu-navy-700 dark:text-white',
          'dark:hover:border-mtu-navy-600 dark:hover:bg-mtu-navy-900/70',
          'dark:focus:border-mtu-turquoise-500 dark:focus:bg-mtu-navy-900/80',
        ].join(' '),
        filled: [
          'bg-mtu-gray-100 border-transparent',
          'text-mtu-navy-900 placeholder:text-mtu-gray-500',
          'hover:bg-mtu-gray-200',
          'focus:bg-white focus:border-mtu-turquoise-500 focus:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-800 dark:text-white',
          'dark:hover:bg-mtu-navy-700 dark:focus:bg-mtu-navy-900',
        ].join(' '),
        glass: [
          'backdrop-blur-lg',
          'bg-white/10 dark:bg-white/5',
          'border-white/20 dark:border-white/10',
          'text-white placeholder:text-white/60',
          'hover:bg-white/15 dark:hover:bg-white/10',
          'focus:border-mtu-turquoise-400 focus:ring-mtu-turquoise-400/20',
        ].join(' '),
        'glass-light': [
          'backdrop-blur-md',
          'bg-mtu-gray-50/60 dark:bg-mtu-navy-900/80',
          'border-mtu-navy-200/40 dark:border-white/10',
          'text-mtu-navy-900 dark:text-white',
          'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
          'hover:bg-white/80 dark:hover:bg-mtu-navy-900/90',
          'focus:border-mtu-turquoise-500 focus:ring-mtu-turquoise-500/20',
        ].join(' '),
      },
      size: {
        sm: 'h-9 text-xs px-3',
        md: 'h-10 text-sm px-4',
        lg: 'h-11 text-base px-4',
        xl: 'h-12 text-base px-5',
      },
      floatingLabel: {
        true: 'pt-6 pb-1',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
      floatingLabel: false,
    },
  }
);

const labelVariants = cva(
  'block font-medium transition-all duration-200',
  {
    variants: {
      floating: {
        true: [
          'absolute left-4 pointer-events-none origin-left',
          'peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2',
          'peer-placeholder-shown:text-sm peer-placeholder-shown:text-mtu-gray-500',
          'peer-focus:top-2 peer-focus:-translate-y-0',
          'peer-focus:text-xs peer-focus:text-mtu-turquoise-600',
          'peer-focus:font-semibold',
        ].join(' '),
        false: 'text-sm text-mtu-navy-700 dark:text-mtu-gray-200 mb-1.5',
      },
      hasValue: {
        true: 'top-2 -translate-y-0 text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400 font-semibold',
        false: '',
      },
    },
    defaultVariants: {
      floating: false,
      hasValue: false,
    },
  }
);

export const Select = forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      options,
      value,
      onChange,
      placeholder = 'Seçiniz...',
      label,
      error,
      hint,
      disabled = false,
      variant = 'default',
      size = 'md',
      searchable = false,
      clearable = false,
      floatingLabel = false,
      maxHeight = '240px',
      className,
      id,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [isFocused, setIsFocused] = useState(false);
    const [dropdownPosition, setDropdownPosition] = useState<{ top?: number; bottom?: number; left: number; width: number; maxHeight: number } | null>(null);
    const [openDirection, setOpenDirection] = useState<'up' | 'down'>('down');
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const generatedId = useId();
    const selectId = id || generatedId;

    // Calculate dropdown position relative to viewport
    const updateDropdownPosition = useCallback(() => {
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const margin = 8;
        const maxHeightNum = parseInt(maxHeight, 10) || 240;
        const effectiveMaxHeight = Math.min(maxHeightNum, viewportHeight - 2 * margin);

        // Aşağıya yeterli alan var mı kontrol et
        const spaceBelow = viewportHeight - rect.bottom - margin;
        const fitsBelow = spaceBelow >= Math.min(effectiveMaxHeight, 120);

        const direction: 'up' | 'down' = fitsBelow ? 'down' : 'up';
        setOpenDirection(direction);

        // Yatay clamp
        let left = rect.left;
        left = Math.max(margin, Math.min(left, viewportWidth - rect.width - margin));

        if (direction === 'down') {
          setDropdownPosition({
            top: rect.bottom + 4,
            bottom: undefined,
            left,
            width: rect.width,
            maxHeight: effectiveMaxHeight,
          });
        } else {
          // Yukarı: bottom kullan → dropdown alt kenarı buton üstüne hizalanır
          setDropdownPosition({
            top: undefined,
            bottom: viewportHeight - rect.top + 4,
            left,
            width: rect.width,
            maxHeight: effectiveMaxHeight,
          });
        }
      }
    }, [maxHeight]);

    // Update position when dropdown opens or window resizes/scrolls
    useEffect(() => {
      if (isOpen) {
        updateDropdownPosition();
        window.addEventListener('resize', updateDropdownPosition);
        window.addEventListener('scroll', updateDropdownPosition, true);
        return () => {
          window.removeEventListener('resize', updateDropdownPosition);
          window.removeEventListener('scroll', updateDropdownPosition, true);
        };
      }
    }, [isOpen, updateDropdownPosition]);

    const selectedOption = options.find((opt) => opt.value === value);
    const hasError = !!error;
    const hasValue = !!selectedOption;
    const shouldFloatLabel = floatingLabel && (isFocused || hasValue || isOpen);

    // Filter options based on search
    const filteredOptions = useMemo(() => {
      if (!searchQuery) return options;
      return options.filter((option) =>
        option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (option.description && option.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }, [options, searchQuery]);

    // Group options by group property
    const groupedOptions = useMemo(() => {
      const groups: Record<string, SelectOption[]> = {};
      filteredOptions.forEach((option) => {
        const group = option.group || 'default';
        if (!groups[group]) groups[group] = [];
        groups[group].push(option);
      });
      return groups;
    }, [filteredOptions]);

    const handleSelect = (option: SelectOption) => {
      if (!option.disabled) {
        onChange?.(option.value);
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    const handleClear = () => {
      if (onChange) {
        onChange('' as string | number);
      }
      setSearchQuery('');
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearchQuery('');
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(!isOpen);
      }
    };

    const renderIcon = (icon: React.ReactNode | LucideIcon) => {
      if (!icon) return null;

      // React element ise doğrudan döndür
      if (React.isValidElement(icon)) {
        return icon;
      }

      // forwardRef component'i veya fonksiyon component'i için
      if (typeof icon === 'function' || (typeof icon === 'object' && icon !== null && '$$typeof' in icon)) {
        return React.createElement(icon as React.ComponentType<{ className?: string }>, {
          className: 'w-4 h-4'
        });
      }

      return null;
    };

    return (
      <div className={cn('w-full space-y-1.5', className)} ref={containerRef}>
        {label && !floatingLabel && (
          <label
            htmlFor={selectId}
            className={cn(labelVariants({ floating: false }))}
          >
            {label}
          </label>
        )}

        {label && floatingLabel && (
          <motion.label
            htmlFor={selectId}
            className={cn(
              'absolute left-4 pointer-events-none origin-left transition-all duration-200',
              'text-mtu-gray-500 dark:text-mtu-gray-400',
              shouldFloatLabel
                ? 'top-2 translate-y-0 scale-90 text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400 font-semibold'
                : 'top-1/2 -translate-y-1/2 scale-100 text-sm'
            )}
            animate={{
              y: shouldFloatLabel ? '-0%' : '-50%',
              scale: shouldFloatLabel ? 0.85 : 1,
            }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
          >
            {label}
          </motion.label>
        )}

        <div className="relative">
          <motion.button
            ref={(node) => {
              // Handle both refs
              buttonRef.current = node;
              if (typeof ref === 'function') {
                ref(node);
              } else if (ref) {
                ref.current = node;
              }
            }}
            id={selectId}
            type="button"
            disabled={disabled}
            onClick={() => {
              setIsOpen(!isOpen);
              setIsFocused(!isFocused);
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
            className={cn(
              selectVariants({
                variant: hasError ? 'default' : variant,
                size,
                floatingLabel,
              }),
              floatingLabel && label && 'pt-6 pb-1.5',
              hasError && 'border-red-500 focus:border-red-500 focus:ring-red-500/20',
              'peer'
            )}
            whileHover={!disabled ? { scale: 1.01 } : undefined}
            whileTap={!disabled ? { scale: 0.99 } : undefined}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            aria-invalid={hasError}
          >
            <span className={cn(
              'flex items-center gap-2 truncate',
              !selectedOption && 'text-mtu-gray-400 dark:text-mtu-gray-500'
            )}>
              {selectedOption?.icon && renderIcon(selectedOption.icon)}
              {selectedOption ? selectedOption.label : placeholder}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              {clearable && selectedOption && (
                <motion.span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClear();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      handleClear();
                    }
                  }}
                  className="p-1 text-mtu-gray-400 hover:text-mtu-red-500 transition-colors cursor-pointer"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  aria-label="Seçimi temizle"
                >
                  <X className="h-3 w-3" />
                </motion.span>
              )}
              <motion.div
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <ChevronDown className="h-4 w-4 text-mtu-gray-400" />
              </motion.div>
            </div>
          </motion.button>

          {/* Focus glow effect */}
          {(isFocused || isOpen) && !hasError && (
            <motion.div
              className="absolute inset-0 rounded-xl pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{
                boxShadow: variant?.includes('glass')
                  ? '0 0 0 3px rgba(18, 167, 205, 0.1)'
                  : '0 0 0 3px rgba(18, 167, 205, 0.1)',
              }}
            />
          )}

          {/* Portal for dropdown - renders outside DOM hierarchy */}
          {typeof document !== 'undefined' && createPortal(
            <AnimatePresence>
              {isOpen && dropdownPosition && (
                <>
                  {/* Backdrop */}
                  <motion.div
                    className="fixed inset-0 z-9990"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsOpen(false)}
                  />

                  {/* Dropdown */}
                  <motion.div
                    initial={{ opacity: 0, y: openDirection === 'up' ? 8 : -8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: openDirection === 'up' ? 8 : -8, scale: 0.96 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className={cn(
                      'fixed z-9999',
                      'bg-white/90 backdrop-blur-2xl dark:bg-mtu-navy-900/90 dark:backdrop-blur-2xl',
                      'border border-white/60 dark:border-white/15',
                      'rounded-xl shadow-[0_20px_40px_rgba(38,47,89,0.1)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.3)]',
                      'overflow-hidden',
                    )}
                    style={{
                      ...(dropdownPosition.top !== undefined ? { top: dropdownPosition.top } : {}),
                      ...(dropdownPosition.bottom !== undefined ? { bottom: dropdownPosition.bottom } : {}),
                      left: dropdownPosition.left,
                      width: dropdownPosition.width,
                      maxHeight: dropdownPosition.maxHeight,
                    }}
                    role="listbox"
                  >
                    {/* Search input */}
                    {searchable && (
                      <div className="p-3 border-b border-mtu-gray-100 dark:border-mtu-navy-700">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-mtu-gray-400" />
                          <input
                            type="text"
                            placeholder="Ara..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className={cn(
                              'w-full pl-10 pr-4 py-2 text-sm rounded-lg',
                              'bg-mtu-gray-50 dark:bg-mtu-navy-800',
                              'border border-mtu-gray-200 dark:border-mtu-navy-600',
                              'focus:border-mtu-turquoise-500 focus:ring-1 focus:ring-mtu-turquoise-500/20',
                              'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
                              'text-mtu-navy-900 dark:text-white'
                            )}
                            onClick={(e) => e.stopPropagation()}
                            ref={(el) => el?.focus()}
                          />
                        </div>
                      </div>
                    )}

                    {/* Options */}
                    <div className="py-1 overflow-y-auto scrollbar-hide" style={{ maxHeight: dropdownPosition.maxHeight - (searchable ? 56 : 0) }}>
                      {Object.keys(groupedOptions).length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                          Sonuç bulunamadı
                        </div>
                      ) : (
                        Object.entries(groupedOptions).map(([groupName, groupOptions]) => (
                          <div key={groupName}>
                            {groupName !== 'default' && (
                              <div className="px-4 py-2 text-xs font-semibold text-mtu-gray-400 dark:text-mtu-gray-500 uppercase tracking-wide">
                                {groupName}
                              </div>
                            )}
                            {groupOptions.map((option) => (
                              <motion.button
                                key={option.value}
                                type="button"
                                disabled={option.disabled}
                                onClick={() => handleSelect(option)}
                                className={cn(
                                  'w-full px-4 py-3 text-left',
                                  'flex items-center justify-between gap-3',
                                  'transition-all duration-150',
                                  'text-mtu-navy-900 dark:text-white',
                                  'hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-navy-800/50',
                                  option.disabled && 'opacity-50 cursor-not-allowed',
                                  option.value === value && 'bg-mtu-turquoise-100/70 dark:bg-mtu-turquoise-900/30'
                                )}
                                whileHover={!option.disabled ? { x: 2 } : undefined}
                                role="option"
                                aria-selected={option.value === value}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {option.icon && (
                                    <div className="shrink-0">
                                      {renderIcon(option.icon)}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-sm font-medium truncate">{option.label}</div>
                                    {option.description && (
                                      <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                                        {option.description}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                {option.value === value && (
                                  <motion.div
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                                  >
                                    <Check className="h-4 w-4 text-mtu-turquoise-500 shrink-0" />
                                  </motion.div>
                                )}
                              </motion.button>
                            ))}
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>,
            document.body
          )}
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
              {error}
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
      </div>
    );
  }
);

Select.displayName = 'Select';

// MultiSelect Component
export interface MultiSelectProps extends Omit<SelectProps, 'multiple' | 'value' | 'onChange' | 'clearable'> {
  value?: (string | number)[];
  onChange?: (value: (string | number)[]) => void;
  maxSelection?: number;
  selectedLabel?: (count: number) => string;
}

export const MultiSelect = forwardRef<HTMLButtonElement, MultiSelectProps>(
  (
    {
      value = [],
      onChange,
      maxSelection,
      selectedLabel,
      options,
      placeholder = 'Seçiniz...',
      label,
      error,
      hint,
      disabled = false,
      variant = 'default',
      size = 'md',
      searchable = false,
      maxHeight = '280px',
      className,
      id,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [isFocused, setIsFocused] = useState(false);
    const [dropdownPosition, setDropdownPosition] = useState<{ top?: number; bottom?: number; left: number; width: number; maxHeight: number } | null>(null);
    const [openDirection, setOpenDirection] = useState<'up' | 'down'>('down');
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const generatedId = useId();
    const selectId = id || generatedId;

    const selectedOptions = useMemo(() => options.filter((opt) => value.includes(opt.value)), [options, value]);
    const hasError = !!error;
    const hasValue = selectedOptions.length > 0;

    const updateDropdownPosition = useCallback(() => {
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const margin = 8;
        const maxHeightNum = parseInt(maxHeight, 10) || 280;
        const effectiveMaxHeight = Math.min(maxHeightNum, viewportHeight - 2 * margin);
        const spaceBelow = viewportHeight - rect.bottom - margin;
        const fitsBelow = spaceBelow >= Math.min(effectiveMaxHeight, 120);
        const direction: 'up' | 'down' = fitsBelow ? 'down' : 'up';
        setOpenDirection(direction);

        let left = rect.left;
        left = Math.max(margin, Math.min(left, viewportWidth - rect.width - margin));

        if (direction === 'down') {
          setDropdownPosition({ top: rect.bottom + 4, bottom: undefined, left, width: rect.width, maxHeight: effectiveMaxHeight });
        } else {
          setDropdownPosition({ top: undefined, bottom: viewportHeight - rect.top + 4, left, width: rect.width, maxHeight: effectiveMaxHeight });
        }
      }
    }, [maxHeight]);

    useEffect(() => {
      if (isOpen) {
        updateDropdownPosition();
        window.addEventListener('resize', updateDropdownPosition);
        window.addEventListener('scroll', updateDropdownPosition, true);
        return () => {
          window.removeEventListener('resize', updateDropdownPosition);
          window.removeEventListener('scroll', updateDropdownPosition, true);
        };
      }
    }, [isOpen, updateDropdownPosition]);

    const filteredOptions = useMemo(() => {
      if (!searchQuery) return options;
      return options.filter((option) =>
        option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (option.description && option.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }, [options, searchQuery]);

    const handleToggle = (optionValue: string | number) => {
      if (value.includes(optionValue)) {
        onChange?.(value.filter((v) => v !== optionValue));
      } else if (!maxSelection || value.length < maxSelection) {
        onChange?.([...value, optionValue]);
      }
    };

    const handleClear = () => {
      onChange?.([]);
      setSearchQuery('');
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearchQuery('');
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(!isOpen);
      }
    };

    const displayText = useMemo(() => {
      if (!hasValue) return placeholder;
      if (selectedLabel) return selectedLabel(selectedOptions.length);
      if (selectedOptions.length === 1) return selectedOptions[0]!.label;
      return `${selectedOptions.length} seçim`;
    }, [hasValue, selectedOptions, selectedLabel, placeholder]);

    return (
      <div className={cn('w-full space-y-1.5', className)} ref={containerRef}>
        {label && (
          <label htmlFor={selectId} className={cn(labelVariants({ floating: false }))}>
            {label}
          </label>
        )}

        <div className="relative">
          <motion.button
            ref={(node) => {
              buttonRef.current = node;
              if (typeof ref === 'function') { ref(node); } else if (ref) { ref.current = node; }
            }}
            id={selectId}
            type="button"
            disabled={disabled}
            onClick={() => {
   setIsOpen(!isOpen); setIsFocused(!isFocused); }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
            className={cn(
              selectVariants({ variant: hasError ? 'default' : variant, size, floatingLabel: false }),
              hasError && 'border-red-500 focus:border-red-500 focus:ring-red-500/20',
              'peer'
            )}
            whileHover={!disabled ? { scale: 1.01 } : undefined}
            whileTap={!disabled ? { scale: 0.99 } : undefined}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            aria-invalid={hasError}
          >
            <span className={cn(
              'flex items-center gap-2 truncate',
              !hasValue && 'text-mtu-gray-400 dark:text-mtu-gray-500'
            )}>
              {displayText}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              {hasValue && (
                <span className="bg-mtu-turquoise-500 text-white px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none">
                  {selectedOptions.length}
                </span>
              )}
              {hasValue && (
                <motion.span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
   e.stopPropagation(); handleClear(); }}
                  onKeyDown={(e) => {
   if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); handleClear(); } }}
                  className="p-1 text-mtu-gray-400 hover:text-mtu-red-500 transition-colors cursor-pointer"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  aria-label="Seçimi temizle"
                >
                  <X className="h-3 w-3" />
                </motion.span>
              )}
              <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
                <ChevronDown className="h-4 w-4 text-mtu-gray-400" />
              </motion.div>
            </div>
          </motion.button>

          {(isFocused || isOpen) && !hasError && (
            <motion.div
              className="absolute inset-0 rounded-xl pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ boxShadow: '0 0 0 3px rgba(18, 167, 205, 0.1)' }}
            />
          )}

          {typeof document !== 'undefined' && createPortal(
            <AnimatePresence>
              {isOpen && dropdownPosition && (
                <>
                  <motion.div
                    className="fixed inset-0 z-9990"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => {
   setIsOpen(false); setSearchQuery(''); }}
                  />

                  <motion.div
                    initial={{ opacity: 0, y: openDirection === 'up' ? 8 : -8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: openDirection === 'up' ? 8 : -8, scale: 0.96 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className={cn(
                      'fixed z-9999',
                      'bg-white/90 backdrop-blur-2xl dark:bg-mtu-navy-900/90 dark:backdrop-blur-2xl',
                      'border border-white/60 dark:border-white/15',
                      'rounded-xl shadow-[0_20px_40px_rgba(38,47,89,0.1)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.3)]',
                      'overflow-hidden',
                    )}
                    style={{
                      ...(dropdownPosition.top !== undefined ? { top: dropdownPosition.top } : {}),
                      ...(dropdownPosition.bottom !== undefined ? { bottom: dropdownPosition.bottom } : {}),
                      left: dropdownPosition.left,
                      width: dropdownPosition.width,
                      maxHeight: dropdownPosition.maxHeight,
                    }}
                    role="listbox"
                    aria-multiselectable="true"
                  >
                    {searchable && (
                      <div className="p-3 border-b border-mtu-gray-100 dark:border-mtu-navy-700">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-mtu-gray-400" />
                          <input
                            type="text"
                            placeholder="Ara..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className={cn(
                              'w-full pl-10 pr-4 py-2 text-sm rounded-lg',
                              'bg-mtu-gray-50 dark:bg-mtu-navy-800',
                              'border border-mtu-gray-200 dark:border-mtu-navy-600',
                              'focus:border-mtu-turquoise-500 focus:ring-1 focus:ring-mtu-turquoise-500/20',
                              'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
                              'text-mtu-navy-900 dark:text-white'
                            )}
                            onClick={(e) => e.stopPropagation()}
                            ref={(el) => el?.focus()}
                          />
                        </div>
                      </div>
                    )}

                    <div className="py-1 overflow-y-auto scrollbar-hide" style={{ maxHeight: dropdownPosition.maxHeight - (searchable ? 56 : 0) }}>
                      {filteredOptions.length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                          Sonuç bulunamadı
                        </div>
                      ) : (
                        filteredOptions.map((option) => {
                          const isSelected = value.includes(option.value);
                          return (
                            <motion.button
                              key={option.value}
                              type="button"
                              disabled={option.disabled}
                              onClick={() => handleToggle(option.value)}
                              className={cn(
                                'w-full px-4 py-3 text-left',
                                'flex items-center justify-between gap-3',
                                'transition-all duration-150',
                                'text-mtu-navy-900 dark:text-white',
                                'hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-navy-800/50',
                                option.disabled && 'opacity-50 cursor-not-allowed',
                                isSelected && 'bg-mtu-turquoise-50/70 dark:bg-mtu-turquoise-900/20'
                              )}
                              whileHover={!option.disabled ? { x: 2 } : undefined}
                              role="option"
                              aria-selected={isSelected}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className={cn(
                                  'w-4.5 h-4.5 rounded border-2 flex items-center justify-center shrink-0 transition-colors',
                                  isSelected
                                    ? 'bg-mtu-turquoise-500 border-mtu-turquoise-500'
                                    : 'border-mtu-gray-300 dark:border-mtu-gray-600'
                                )}
                                  style={{ width: 18, height: 18 }}
                                >
                                  {isSelected && <Check className="h-3 w-3 text-white" />}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-sm font-medium truncate">{option.label}</div>
                                  {option.description && (
                                    <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                                      {option.description}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </motion.button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>,
            document.body
          )}
        </div>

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
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        {!hasError && hint && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            {hint}
          </motion.p>
        )}
      </div>
    );
  }
);

MultiSelect.displayName = 'MultiSelect';

export { selectVariants };