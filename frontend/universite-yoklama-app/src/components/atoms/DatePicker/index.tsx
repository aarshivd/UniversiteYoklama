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
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { Calendar, ChevronLeft, ChevronRight, AlertCircle, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { getCurrentDateFnsLocale } from '@/utils/date';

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
    'flex items-center gap-2',
    'transition-all duration-200',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-white border-mtu-gray-300',
          'text-mtu-navy-900',
          'hover:border-mtu-gray-400',
          'dark:bg-mtu-navy-900 dark:border-mtu-navy-700 dark:text-white',
          'dark:hover:border-mtu-navy-600',
        ].join(' '),
        filled: [
          'bg-mtu-gray-100 border-transparent',
          'text-mtu-navy-900',
          'hover:bg-mtu-gray-200',
          'dark:bg-mtu-navy-800 dark:text-white',
          'dark:hover:bg-mtu-navy-700',
        ].join(' '),
        glass: [
          'backdrop-blur-lg',
          'bg-mtu-gray-50/60 dark:bg-white/5',
          'border-mtu-navy-200/40 dark:border-white/10',
          'text-mtu-navy-900 dark:text-white',
          'hover:bg-white/80 dark:hover:bg-white/10',
        ].join(' '),
        'glass-light': [
          'backdrop-blur-md',
          'bg-white/80 dark:bg-mtu-navy-900/80',
          'border-mtu-gray-200/50 dark:border-white/10',
          'text-mtu-navy-900 dark:text-white',
          'hover:bg-white/90 dark:hover:bg-mtu-navy-900/90',
        ].join(' '),
      },
      size: {
        sm: 'h-9 text-xs px-3',
        md: 'h-10 text-sm px-3',
        lg: 'h-11 text-base px-4',
        xl: 'h-12 text-base px-4',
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

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  (
    {
      value,
      onChange,
      placeholder = 'gg.aa.yyyy',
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
    const [inputText, setInputText] = useState(value ? format(value, 'dd.MM.yyyy') : '');
    const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number } | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const generatedId = useId();
    const pickerId = id || generatedId;
    const hasError = !!error;
    const hasValue = !!value;

    // Parse user-typed date: accepts dd.MM.yyyy, dd/MM/yyyy, yyyy-MM-dd
    const parseInputDate = useCallback((text: string): Date | null => {
      const trimmed = text.trim();
      if (!trimmed) return null;

      let day: number, month: number, year: number;

      const dmyMatch = trimmed.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
      if (dmyMatch) {
        day = parseInt(dmyMatch[1]!, 10);
        month = parseInt(dmyMatch[2]!, 10) - 1;
        year = parseInt(dmyMatch[3]!, 10);
      } else {
        const ymdMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (ymdMatch) {
          year = parseInt(ymdMatch[1]!, 10);
          month = parseInt(ymdMatch[2]!, 10) - 1;
          day = parseInt(ymdMatch[3]!, 10);
        } else {
          return null;
        }
      }

      const date = new Date(year, month, day);
      if (
        date.getFullYear() !== year ||
        date.getMonth() !== month ||
        date.getDate() !== day
      ) {
        return null;
      }
      if (minDate && isBefore(date, minDate)) return null;
      if (maxDate && isAfter(date, maxDate)) return null;
      return date;
    }, [minDate, maxDate]);

    // Cursor position ref for restoring after React re-render
    const cursorPosRef = useRef<number | null>(null);

    useEffect(() => {
      if (cursorPosRef.current !== null && inputRef.current) {
        const pos = cursorPosRef.current;
        inputRef.current.setSelectionRange(pos, pos);
        cursorPosRef.current = null;
      }
    });

    // Segment-aware date input: prevents digit shifting when editing day/month
    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newVal = e.target.value;
      const cursorPos = e.target.selectionStart ?? 0;
      const oldVal = inputText;

      // If user is typing into an empty field, use simple progressive formatting
      if (oldVal.length === 0 || newVal.length > oldVal.length + 1) {
        const digits = newVal.replace(/\D/g, '').slice(0, 8);
        let formatted = digits;
        if (digits.length > 2) formatted = digits.slice(0, 2) + '.' + digits.slice(2);
        if (digits.length > 4) formatted = digits.slice(0, 2) + '.' + digits.slice(2, 4) + '.' + digits.slice(4);
        setInputText(formatted);
        return;
      }

      // Determine if this is a deletion (newVal shorter) or insertion (newVal longer)
      const isDeletion = newVal.length < oldVal.length;

      if (isDeletion) {
        // Figure out what position was deleted
        const deletePos = cursorPos; // cursor is now at the position AFTER deletion

        // If user deleted a dot separator, restore it and move cursor before the dot
        if (deletePos < oldVal.length && (oldVal[deletePos] === '.' || oldVal[deletePos + 1] === '.')) {
          // Check if a dot was removed
          const oldDots = (oldVal.match(/\./g) || []).length;
          const newDots = (newVal.match(/\./g) || []).length;
          if (newDots < oldDots) {
            // Dot was deleted — restore original and just move cursor
            setInputText(oldVal);
            cursorPosRef.current = Math.max(0, deletePos);
            return;
          }
        }

        // For digit deletion: replace the deleted digit position with empty and rebuild
        // Work with the old value segments
        const oldParts = oldVal.split('.');
        let segmentStart = 0;
        let targetSegment = -1;
        let posInSegment = -1;

        for (let s = 0; s < oldParts.length; s++) {
          const segEnd = segmentStart + oldParts[s]!.length;
          if (deletePos >= segmentStart && deletePos < segEnd) {
            targetSegment = s;
            posInSegment = deletePos - segmentStart;
            break;
          }
          segmentStart = segEnd + 1; // +1 for dot
        }

        if (targetSegment >= 0 && posInSegment >= 0) {
          // Remove the digit at posInSegment within the target segment
          const seg = oldParts[targetSegment]!;
          oldParts[targetSegment] = seg.slice(0, posInSegment) + seg.slice(posInSegment + 1);
          const result = oldParts.join('.');
          setInputText(result);
          cursorPosRef.current = deletePos;
          return;
        }

        // Fallback: just accept the new value
        setInputText(newVal);
        cursorPosRef.current = cursorPos;
      } else {
        // Insertion: extract only digits from new value and rebuild with dots
        const digits = newVal.replace(/\D/g, '').slice(0, 8);
        let formatted = digits;
        if (digits.length > 2) formatted = digits.slice(0, 2) + '.' + digits.slice(2);
        if (digits.length > 4) formatted = digits.slice(0, 2) + '.' + digits.slice(2, 4) + '.' + digits.slice(4);
        setInputText(formatted);

        // Adjust cursor: if we inserted a dot, move cursor past it
        let newCursor = cursorPos;
        if (formatted.length > newVal.length) {
          // Dots were inserted, adjust cursor
          const dotsBeforeCursor = (formatted.slice(0, cursorPos + 1).match(/\./g) || []).length;
          const oldDotsBeforeCursor = (newVal.slice(0, cursorPos).match(/\./g) || []).length;
          newCursor = cursorPos + (dotsBeforeCursor - oldDotsBeforeCursor);
        }
        cursorPosRef.current = newCursor;
      }
    };

    // Handle blur on the text input: commit or revert
    const handleInputBlur = useCallback(() => {
      setIsFocused(false);
      const trimmed = inputText.trim();
      if (!trimmed) {
        onChange?.(undefined);
        setInputText('');
        return;
      }
      const parsed = parseInputDate(trimmed);
      if (parsed) {
        onChange?.(parsed);
        setViewDate(parsed);
        setInputText(format(parsed, 'dd.MM.yyyy'));
      } else {
        // Revert to current value
        setInputText(value ? format(value, 'dd.MM.yyyy') : '');
      }
    }, [inputText, parseInputDate, onChange, value]);

    // Calculate dropdown position relative to viewport
    const updateDropdownPosition = useCallback(() => {
      if (triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const margin = 8;
        const dropdownHeight = 480;
        const panelWidth = Math.max(rect.width, 320);

        let top = rect.bottom + 4;
        if (top + dropdownHeight > viewportHeight - margin) {
          top = rect.top - dropdownHeight - 4;
        }
        top = Math.max(margin, Math.min(top, viewportHeight - dropdownHeight - margin));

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
          inputRef.current?.focus();
        }
      };

      document.addEventListener('keydown', handleEscKey, true);
      return () => {
        document.removeEventListener('keydown', handleEscKey, true);
      };
    }, [isOpen]);

    // Sync inputText and viewDate when value prop changes externally
    useEffect(() => {
      if (value) {
        setViewDate(value);
        setInputText(format(value, 'dd.MM.yyyy'));
      } else {
        setInputText('');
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
      setInputText(format(date, 'dd.MM.yyyy'));
      setIsOpen(false);
    };

    const handleClear = () => {
      onChange?.(undefined);
      setInputText('');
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
          {/* Split trigger: text input on the left, calendar icon button on the right */}
          <div
            ref={triggerRef}
            className={cn(
              datePickerVariants({
                variant: hasError ? 'default' : variant,
                size,
                floatingLabel,
              }),
              floatingLabel && label && 'pt-6 pb-1.5',
              hasError && 'border-red-500',
              (isFocused || isOpen) && !hasError && 'border-mtu-turquoise-500 ring-2 ring-mtu-turquoise-500/20',
              disabled && 'opacity-50 cursor-not-allowed',
              'cursor-text'
            )}
            onClick={() => !disabled && inputRef.current?.focus()}
          >
            <input
              ref={(node) => {
                (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
                if (typeof ref === 'function') ref(node);
                else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
              }}
              id={pickerId}
              type="text"
              disabled={disabled}
              value={inputText}
              onChange={handleTextChange}
              onFocus={() => setIsFocused(true)}
              onBlur={handleInputBlur}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleInputBlur();
                }
              }}
              placeholder={placeholder}
              className={cn(
                'flex-1 min-w-0 bg-transparent outline-none',
                'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
                disabled && 'cursor-not-allowed'
              )}
              aria-invalid={hasError}
              aria-expanded={isOpen}
              aria-haspopup="dialog"
              autoComplete="off"
            />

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

              <motion.button
                type="button"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!disabled) setIsOpen(!isOpen);
                }}
                tabIndex={-1}
                aria-label="Takvimi aç"
                aria-expanded={isOpen}
                aria-haspopup="dialog"
                className={cn(
                  'p-1 rounded-lg transition-colors',
                  'text-mtu-gray-400 hover:text-mtu-turquoise-500',
                  'hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800',
                  'focus:outline-none',
                  disabled && 'cursor-not-allowed pointer-events-none'
                )}
                whileHover={!disabled ? { scale: 1.1 } : undefined}
                whileTap={!disabled ? { scale: 0.9 } : undefined}
              >
                <Calendar className="h-4 w-4" />
              </motion.button>
            </div>
          </div>

          {/* Focus glow effect */}
          {(isFocused || isOpen) && !hasError && (
            <motion.div
              className="absolute inset-0 rounded-xl pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{
                boxShadow: '0 0 0 3px rgba(18, 167, 205, 0.1)',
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
                          {format(viewDate, 'MMMM yyyy', { locale: getCurrentDateFnsLocale() })}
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
  return format(dateObj, 'dd MMMM yyyy', { locale: getCurrentDateFnsLocale() });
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