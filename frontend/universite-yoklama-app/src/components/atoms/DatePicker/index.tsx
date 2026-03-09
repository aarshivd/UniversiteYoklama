'use client';

import React, { forwardRef, useState, useRef, useId, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  isToday,
  startOfWeek,
  endOfWeek,
  isBefore,
  isAfter,
} from 'date-fns';
import { tr } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { Calendar, ChevronLeft, ChevronRight, AlertCircle, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface DatePickerProps extends VariantProps<typeof datePickerVariants> {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  clearable?: boolean;
  floatingLabel?: boolean;
  className?: string;
  id?: string;
}

const datePickerVariants = cva(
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
          'bg-white border-mtu-gray-300',
          'text-mtu-navy-900 placeholder:text-mtu-gray-400',
          'hover:border-mtu-gray-400',
          'focus:border-mtu-turquoise-500 focus:ring-mtu-turquoise-500/20',
          'dark:bg-mtu-navy-900 dark:border-mtu-navy-700 dark:text-white',
          'dark:hover:border-mtu-navy-600 dark:focus:border-mtu-turquoise-500',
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
          'bg-mtu-gray-50/60 dark:bg-white/5',
          'border-mtu-navy-200/40 dark:border-white/10',
          'text-mtu-navy-900 dark:text-white placeholder:text-mtu-gray-400 dark:placeholder:text-white/60',
          'hover:bg-white/80 dark:hover:bg-white/10',
          'focus:border-mtu-turquoise-400 focus:ring-mtu-turquoise-400/20',
        ].join(' '),
        'glass-light': [
          'backdrop-blur-md',
          'bg-white/80 dark:bg-mtu-navy-900/80',
          'border-mtu-gray-200/50 dark:border-white/10',
          'text-mtu-navy-900 dark:text-white',
          'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
          'hover:bg-white/90 dark:hover:bg-mtu-navy-900/90',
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
        true: 'top-2 translate-y-0 text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400 font-semibold',
        false: '',
      },
    },
    defaultVariants: {
      floating: false,
      hasValue: false,
    },
  }
);

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export const DatePicker = forwardRef<HTMLButtonElement, DatePickerProps>(
  (
    {
      value,
      onChange,
      placeholder = 'Tarih seçin',
      label,
      error,
      hint,
      disabled = false,
      minDate,
      maxDate,
      clearable = false,
      variant = 'default',
      size = 'md',
      floatingLabel = false,
      className,
      id,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [viewDate, setViewDate] = useState(value || new Date());
    const [isFocused, setIsFocused] = useState(false);
    const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number } | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const generatedId = useId();
    const pickerId = id || generatedId;
    const hasError = !!error;
    const hasValue = !!value;

    // Calculate dropdown position relative to viewport
    const updateDropdownPosition = useCallback(() => {
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const margin = 8;
        const dropdownHeight = 480;
        const panelWidth = Math.max(rect.width, 320);

        // Önce aşağıya yerleştir
        let top = rect.bottom + 4;

        // Aşağıya sığmıyorsa yukarı dene
        if (top + dropdownHeight > viewportHeight - margin) {
          top = rect.top - dropdownHeight - 4;
        }

        // Hâlâ sığmıyorsa viewport içine clamp et
        top = Math.max(margin, Math.min(top, viewportHeight - dropdownHeight - margin));

        // Yatay clamp: viewport içinde tut
        let left = rect.left;
        left = Math.max(margin, Math.min(left, viewportWidth - panelWidth - margin));

        setDropdownPosition({ top, left, width: panelWidth });
      }
    }, []);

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

    // ESC key listener
    useEffect(() => {
      if (!isOpen) return;

      const handleEscKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen(false);
          buttonRef.current?.focus();
        }
      };

      document.addEventListener('keydown', handleEscKey, true);
      return () => {
        document.removeEventListener('keydown', handleEscKey, true);
      };
    }, [isOpen]);

    // Update view date when value changes
    useEffect(() => {
      if (value) {
        setViewDate(value);
      }
    }, [value]);

    const monthStart = startOfMonth(viewDate);
    const monthEnd = endOfMonth(viewDate);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

    const shouldFloatLabel = floatingLabel && (isFocused || hasValue || isOpen);

    const handleSelect = (date: Date) => {
      onChange?.(date);
      setIsOpen(false);
    };

    const handleClear = () => {
      onChange?.(undefined);
      setIsOpen(false);
    };

    const handlePrevMonth = () => {
      setViewDate(subMonths(viewDate, 1));
    };

    const handleNextMonth = () => {
      setViewDate(addMonths(viewDate, 1));
    };

    const isDateDisabled = (date: Date) => {
      if (minDate && isBefore(date, minDate)) return true;
      if (maxDate && isAfter(date, maxDate)) return true;
      return false;
    };

    return (
      <div className={cn('w-full space-y-1.5', className)} ref={containerRef}>
        {label && !floatingLabel && (
          <label
            htmlFor={pickerId}
            className={cn(labelVariants({ floating: false }))}
          >
            {label}
          </label>
        )}

        {label && floatingLabel && (
          <motion.label
            htmlFor={pickerId}
            className={cn(
              'absolute left-4 pointer-events-none origin-left transition-all duration-200',
              'text-mtu-gray-500 dark:text-mtu-gray-400',
              shouldFloatLabel
                ? 'top-2 translate-y-0 scale-90 text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400 font-semibold'
                : 'top-1/2 -translate-y-1/2 scale-100 text-sm'
            )}
            animate={{
              y: shouldFloatLabel ? '0%' : '-50%',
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
              (buttonRef as React.MutableRefObject<HTMLButtonElement | null>).current = node;
              if (typeof ref === 'function') ref(node);
              else if (ref) (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
            }}
            id={pickerId}
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen(!isOpen)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            className={cn(
              datePickerVariants({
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
            aria-haspopup="dialog"
            aria-invalid={hasError}
          >
            <span className={cn(
              'flex items-center gap-2 truncate',
              !hasValue && 'text-mtu-gray-400 dark:text-mtu-gray-500'
            )}>
              <Calendar className="h-4 w-4 shrink-0 text-mtu-gray-400" />
              {hasValue ? format(value, 'dd MMMM yyyy', { locale: tr }) : placeholder}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              {clearable && hasValue && (
                <motion.div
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
                  className="p-1 text-mtu-gray-400 hover:text-mtu-red-500 transition-colors rounded-lg hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <X className="h-3 w-3" />
                </motion.div>
              )}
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

          {/* Portal for dropdown - renders outside DOM hierarchy to avoid overflow clipping */}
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

                  {/* Calendar Popup */}
                  <motion.div
                    initial={{ opacity: 0, y: -12, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.95 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    onClick={(e) => e.stopPropagation()}
                    className={cn(
                      'fixed z-9999',
                      'backdrop-blur-lg',
                      'bg-white/95 dark:bg-mtu-navy-900/95',
                      'border border-mtu-gray-200/50 dark:border-white/20',
                      'rounded-2xl shadow-2xl shadow-mtu-navy-500/10',
                      'p-4',
                      'max-h-[80vh] overflow-y-auto'
                    )}
                    style={{
                      top: dropdownPosition.top,
                      left: dropdownPosition.left,
                      width: dropdownPosition.width,
                      minWidth: 320,
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Tarih seçici"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                      <motion.button
                        type="button"
                        onClick={handlePrevMonth}
                        aria-label="Önceki ay"
                        className={cn(
                          'p-2 rounded-xl transition-all duration-200',
                          'hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800',
                          'focus:ring-2 focus:ring-mtu-turquoise-500/20 focus:outline-none'
                        )}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <ChevronLeft className="h-4 w-4 text-mtu-navy-600 dark:text-mtu-gray-300" />
                      </motion.button>

                      <motion.div
                        key={viewDate.getTime()}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="text-center"
                      >
                        <div className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                          {format(viewDate, 'MMMM yyyy', { locale: tr })}
                        </div>
                      </motion.div>

                      <motion.button
                        type="button"
                        onClick={handleNextMonth}
                        aria-label="Sonraki ay"
                        className={cn(
                          'p-2 rounded-xl transition-all duration-200',
                          'hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800',
                          'focus:ring-2 focus:ring-mtu-turquoise-500/20 focus:outline-none'
                        )}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <ChevronRight className="h-4 w-4 text-mtu-navy-600 dark:text-mtu-gray-300" />
                      </motion.button>
                    </div>

                    {/* Month/Year Quick Select */}
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <motion.button
                        type="button"
                        onClick={() => setViewDate(new Date())}
                        className={cn(
                          'py-2 px-3 text-xs rounded-lg transition-all duration-200',
                          'bg-mtu-turquoise-50 text-mtu-turquoise-700',
                          'hover:bg-mtu-turquoise-100 dark:bg-mtu-turquoise-900/30 dark:text-mtu-turquoise-300',
                          'dark:hover:bg-mtu-turquoise-900/50'
                        )}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        Bugün
                      </motion.button>
                      <motion.button
                        type="button"
                        onClick={() => setViewDate(addMonths(new Date(), -1))}
                        className={cn(
                          'py-2 px-3 text-xs rounded-lg transition-all duration-200',
                          'bg-mtu-gray-50 text-mtu-gray-700 dark:bg-mtu-navy-800 dark:text-mtu-gray-300',
                          'hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-700'
                        )}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        Geçen Ay
                      </motion.button>
                      <motion.button
                        type="button"
                        onClick={() => setViewDate(addMonths(new Date(), 1))}
                        className={cn(
                          'py-2 px-3 text-xs rounded-lg transition-all duration-200',
                          'bg-mtu-gray-50 text-mtu-gray-700 dark:bg-mtu-navy-800 dark:text-mtu-gray-300',
                          'hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-700'
                        )}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        Gelecek Ay
                      </motion.button>
                    </div>

                    {/* Weekdays */}
                    <div className="grid grid-cols-7 gap-1 mb-2">
                      {WEEKDAYS.map((day, index) => (
                        <motion.div
                          key={day}
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="text-center text-xs font-semibold text-mtu-gray-500 dark:text-mtu-gray-400 py-2"
                        >
                          {day}
                        </motion.div>
                      ))}
                    </div>

                    {/* Days Grid */}
                    <motion.div
                      className="grid grid-cols-7 gap-1"
                      layout
                    >
                      <AnimatePresence mode="popLayout">
                        {days.map((day, index) => {
                          const isSelected = value && isSameDay(day, value);
                          const isCurrentMonth = isSameMonth(day, viewDate);
                          const isDisabled = isDateDisabled(day);
                          const isTodayDate = isToday(day);

                          return (
                            <motion.button
                              key={format(day, 'yyyy-MM-dd')}
                              layout
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.8 }}
                              transition={{ duration: 0.15, delay: index * 0.01 }}
                              type="button"
                              disabled={isDisabled || !isCurrentMonth}
                              onClick={() => handleSelect(day)}
                              className={cn(
                                'w-10 h-10 rounded-xl text-sm font-medium',
                                'transition-all duration-200',
                                'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/20',
                                'disabled:opacity-30 disabled:cursor-not-allowed',
                                isSelected
                                  ? 'bg-gradient-to-br from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-lg shadow-mtu-turquoise-500/30'
                                  : isTodayDate
                                  ? 'bg-mtu-turquoise-100 text-mtu-turquoise-700 dark:bg-mtu-turquoise-900/50 dark:text-mtu-turquoise-300'
                                  : isCurrentMonth
                                  ? 'text-mtu-navy-900 dark:text-white hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800'
                                  : 'text-mtu-gray-300 dark:text-mtu-gray-700'
                              )}
                              whileHover={!isDisabled && isCurrentMonth ? { scale: 1.1 } : undefined}
                              whileTap={!isDisabled && isCurrentMonth ? { scale: 0.9 } : undefined}
                            >
                              {format(day, 'd')}
                            </motion.button>
                          );
                        })}
                      </AnimatePresence>
                    </motion.div>

                    {/* Footer Actions */}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className="flex justify-between items-center mt-4 pt-4 border-t border-mtu-gray-100 dark:border-mtu-navy-700"
                    >
                      <motion.button
                        type="button"
                        onClick={handleClear}
                        className={cn(
                          'px-3 py-2 text-sm rounded-lg transition-all duration-200',
                          'text-mtu-gray-600 hover:text-mtu-red-600',
                          'hover:bg-mtu-red-50 dark:hover:bg-mtu-red-900/20',
                          'focus:ring-2 focus:ring-mtu-red-500/20 focus:outline-none'
                        )}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        Temizle
                      </motion.button>

                      <motion.button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        className={cn(
                          'px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200',
                          'bg-mtu-turquoise-500 text-white',
                          'hover:bg-mtu-turquoise-600',
                          'focus:ring-2 focus:ring-mtu-turquoise-500/20 focus:outline-none'
                        )}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        Tamam
                      </motion.button>
                    </motion.div>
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

DatePicker.displayName = 'DatePicker';

// Helper function to format date for display
export const formatDateDisplay = (date: Date | string | null | undefined): string => {
  if (!date) return '';
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, 'dd MMMM yyyy', { locale: tr });
};

// Range Date Picker Component
export interface DateRangePickerProps {
  startDate?: Date;
  endDate?: Date;
  onChange?: (range: { start?: Date; end?: Date }) => void;
  placeholder?: { start: string; end: string };
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  variant?: DatePickerProps['variant'];
  className?: string;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  startDate,
  endDate,
  onChange,
  placeholder = { start: 'Başlangıç tarihi', end: 'Bitiş tarihi' },
  label,
  error,
  hint,
  disabled,
  minDate,
  maxDate,
  variant = 'default',
  className,
}) => {
  const handleStartChange = (date: Date | undefined) => {
    onChange?.({ start: date, end: endDate });
  };

  const handleEndChange = (date: Date | undefined) => {
    onChange?.({ start: startDate, end: date });
  };

  return (
    <div className={cn('space-y-2', className)}>
      {label && (
        <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
          {label}
        </label>
      )}

      <div className="grid grid-cols-2 gap-3">
        <DatePicker
          value={startDate}
          onChange={handleStartChange}
          placeholder={placeholder.start}
          minDate={minDate}
          maxDate={endDate || maxDate}
          variant={variant}
          disabled={disabled}
          error={error}
        />

        <DatePicker
          value={endDate}
          onChange={handleEndChange}
          placeholder={placeholder.end}
          minDate={startDate || minDate}
          maxDate={maxDate}
          variant={variant}
          disabled={disabled}
          error={error}
        />
      </div>

      {error && (
        <p className="text-sm text-red-500 flex items-center gap-1.5" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}

      {hint && !error && (
        <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{hint}</p>
      )}
    </div>
  );
};