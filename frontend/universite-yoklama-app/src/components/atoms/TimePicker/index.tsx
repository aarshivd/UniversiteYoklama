'use client';


import React, { forwardRef, useState, useRef, useId, useMemo, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { Clock, AlertCircle, Check, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface TimePickerProps extends VariantProps<typeof timePickerVariants> {
  value?: string; // "HH:mm" format
  onChange?: (time: string) => void;
  onTabOut?: () => void;
  placeholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  minTime?: string;
  maxTime?: string;
  step?: number; // minutes
  format?: '12h' | '24h';
  clearable?: boolean;
  floatingLabel?: boolean;
  className?: string;
  id?: string;
}

const timePickerVariants = cva(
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

// Clock face numbers
const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);

export const TimePicker = forwardRef<HTMLButtonElement, TimePickerProps>(
  (
    {
      value,
      onChange,
      onTabOut,
      placeholder = 'Saat seçin',
      label,
      error,
      hint,
      disabled = false,
      minTime = '00:00',
      maxTime = '23:59',
      step = 15,
      format = '24h',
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
    const [selectedHour, setSelectedHour] = useState<number | null>(null);
    const [selectedMinute, setSelectedMinute] = useState<number | null>(null);
    const [isAM, setIsAM] = useState(true);
    const [isFocused, setIsFocused] = useState(false);
    const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
    const [hourInputText, setHourInputText] = useState('');
    const [minuteInputText, setMinuteInputText] = useState('');
    const [isHourFocused, setIsHourFocused] = useState(false);
    const [isMinuteFocused, setIsMinuteFocused] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const minuteInputRef = useRef<HTMLInputElement>(null);
    const hourInputRef = useRef<HTMLInputElement>(null);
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
        const preferredHeight = 640;
        const panelWidth = Math.max(rect.width, 320);

        // maxHeight: tam panel viewport'a sığıyorsa kısıtlama
        const maxHeight = Math.min(preferredHeight, viewportHeight - 2 * margin);

        // Önce aşağıya yerleştir
        let top = rect.bottom + 4;

        // Aşağıya sığmıyorsa yukarı dene
        if (top + maxHeight > viewportHeight - margin) {
          top = rect.top - maxHeight - 4;
        }

        // Hâlâ sığmıyorsa viewport içine clamp et (butonun üstüne binebilir)
        top = Math.max(margin, Math.min(top, viewportHeight - maxHeight - margin));

        // Yatay clamp: viewport içinde tut
        let left = rect.left;
        left = Math.max(margin, Math.min(left, viewportWidth - panelWidth - margin));

        setDropdownPosition({ top, left, width: panelWidth, maxHeight });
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

    // ESC key listener - handle ESC when dropdown is open
    useEffect(() => {
      if (!isOpen) return;

      const handleEscKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen(false);
          // Return focus to trigger button
          buttonRef.current?.focus();
        }
      };

      document.addEventListener('keydown', handleEscKey, true);
      return () => {
        document.removeEventListener('keydown', handleEscKey, true);
      };
    }, [isOpen]);

    // Parse current value
    useEffect(() => {
      if (value) {
        const parts = value.split(':');
        const hours = Number(parts[0]);
        const minutes = Number(parts[1]);

        if (!isNaN(hours) && !isNaN(minutes)) {
          if (format === '12h') {
            setSelectedHour(hours === 0 ? 12 : hours > 12 ? hours - 12 : hours);
            setIsAM(hours < 12);
          } else {
            setSelectedHour(hours);
          }
          setSelectedMinute(minutes);
        }
      } else {
        setSelectedHour(null);
        setSelectedMinute(null);
        setIsAM(true);
      }
    }, [value, format]);

    // Sync local input text from selectedHour/selectedMinute when not focused
    useEffect(() => {
      if (!isHourFocused) {
        setHourInputText(selectedHour !== null ? selectedHour.toString().padStart(2, '0') : '');
      }
    }, [selectedHour, isHourFocused]);

    useEffect(() => {
      if (!isMinuteFocused) {
        setMinuteInputText(selectedMinute !== null ? selectedMinute.toString().padStart(2, '0') : '');
      }
    }, [selectedMinute, isMinuteFocused]);

    // Dropdown açıldığında hour input'a otomatik focus
    useEffect(() => {
      if (isOpen) {
        // Animasyon (200ms) + buffer (100ms) sonrası focus
        const timer = setTimeout(() => {
          hourInputRef.current?.focus();
          hourInputRef.current?.select();
        }, 300);
        return () => clearTimeout(timer);
      }
    }, [isOpen]);

    // Generate available hours
    const availableHours = useMemo(() => {
      const minHour = Number(minTime.split(':')[0]) || 0;
      const maxHour = Number(maxTime.split(':')[1]) || 23;
      const hours = format === '12h' ? HOURS_12 : HOURS_24;
      return hours.filter(hour => {
        const actualHour = format === '12h' && !isAM ? hour + 12 : hour;
        return actualHour >= minHour && actualHour <= maxHour;
      });
    }, [minTime, maxTime, format, isAM]);

    // Generate available minutes
    const availableMinutes = useMemo(() => {
      const minutes = [];
      for (let min = 0; min < 60; min += step) {
        minutes.push(min);
      }
      return minutes;
    }, [step]);

    const shouldFloatLabel = floatingLabel && (isFocused || hasValue || isOpen);

    const formatTime = (hour: number, minute: number): string => {
      let displayHour = hour;
      if (format === '12h') {
        if (!isAM && hour !== 12) displayHour += 12;
        if (isAM && hour === 12) displayHour = 0;
      }
      return `${displayHour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    };

    const handleHourSelect = (hour: number) => {
      setSelectedHour(hour);
      if (selectedMinute !== null) {
        onChange?.(formatTime(hour, selectedMinute));
      }
    };

    const handleMinuteSelect = (minute: number) => {
      setSelectedMinute(minute);
      if (selectedHour !== null) {
        onChange?.(formatTime(selectedHour, minute));
      }
    };

    const handleAMPMToggle = (isAMSelected: boolean) => {
      setIsAM(isAMSelected);
      if (selectedHour !== null && selectedMinute !== null) {
        const time = formatTime(selectedHour, selectedMinute);
        onChange?.(time);
      }
    };

    const handleClear = () => {
      setSelectedHour(null);
      setSelectedMinute(null);
      setIsAM(true);
      onChange?.('');
    };

    // Calculate clock hand positions
    const hourAngle = selectedHour !== null ? (selectedHour % 12) * 30 : 0;
    const minuteAngle = selectedMinute !== null ? selectedMinute * 6 : 0;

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
              // Assign to both refs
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
              timePickerVariants({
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
          >
            <span className={cn(
              'flex items-center gap-2 truncate',
              !hasValue && 'text-mtu-gray-400 dark:text-mtu-gray-500'
            )}>
              <Clock className="h-4 w-4 shrink-0 text-mtu-gray-400" />
              {hasValue ? value : placeholder}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              {clearable && hasValue && (
                <motion.button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClear();
                  }}
                  className="p-1 text-mtu-gray-400 hover:text-mtu-red-500 transition-colors rounded-lg hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <X className="h-3 w-3" />
                </motion.button>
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

          {/* Portal for dropdown - renders outside DOM hierarchy */}
          {typeof document !== 'undefined' && createPortal(
            <AnimatePresence>
              {isOpen && dropdownPosition && (
                <>
                  {/* Backdrop - closes on click */}
                  <motion.div
                    className="fixed inset-0 z-9990"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsOpen(false)}
                  />

                  {/* Time Picker Panel */}
                  <motion.div
                    ref={dropdownRef}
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
                      'p-6',
                      'overflow-y-auto overflow-x-hidden'
                    )}
                    style={{
                      top: dropdownPosition.top,
                      left: dropdownPosition.left,
                      width: dropdownPosition.width,
                      minWidth: 320,
                      maxHeight: dropdownPosition.maxHeight,
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Saat seçici"
                  >
                  {/* Manual Time Input */}
                  <div className="text-center mb-6">
                    <div className="flex items-center justify-center gap-1 pointer-events-auto">
                      <input
                        ref={hourInputRef}
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        tabIndex={0}
                        autoComplete="off"
                        value={hourInputText}
                        onFocus={(e) => {
                          setIsHourFocused(true);
                          e.target.select();
                        }}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          if (raw.length > 2) return;
                          setHourInputText(raw);
                          // Only commit when 2 valid digits are entered
                          if (raw.length === 2) {
                            const val = parseInt(raw, 10);
                            const maxHour = format === '24h' ? 23 : 12;
                            if (!isNaN(val) && val >= 0 && val <= maxHour) {
                              handleHourSelect(val);
                            }
                            setTimeout(() => {
                              minuteInputRef.current?.focus();
                              minuteInputRef.current?.select();
                            }, 0);
                          }
                        }}
                        onBlur={() => {
                          setIsHourFocused(false);
                          if (hourInputText === '') {
                            setSelectedHour(null);
                            return;
                          }
                          const val = parseInt(hourInputText, 10);
                          const maxHour = format === '24h' ? 23 : 12;
                          if (!isNaN(val) && val >= 0 && val <= maxHour) {
                            handleHourSelect(val);
                            setHourInputText(val.toString().padStart(2, '0'));
                          } else {
                            setHourInputText(selectedHour !== null ? selectedHour.toString().padStart(2, '0') : '');
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Tab') {
                            e.preventDefault();
                            const val = parseInt(hourInputText, 10);
                            const maxHour = format === '24h' ? 23 : 12;
                            if (!isNaN(val) && val >= 0 && val <= maxHour) {
                              handleHourSelect(val);
                              setHourInputText(val.toString().padStart(2, '0'));
                            }
                            minuteInputRef.current?.focus();
                            minuteInputRef.current?.select();
                          }
                        }}
                        className={cn(
                          'w-14 h-12 text-center text-2xl font-mono font-bold rounded-lg',
                          'bg-mtu-gray-100 dark:bg-white/5 border border-mtu-navy-200/30 dark:border-white/20',
                          'text-mtu-navy-900 dark:text-white',
                          'focus:border-mtu-turquoise-400 focus:ring-1 focus:ring-mtu-turquoise-400/20 focus:outline-none',
                          'transition-all duration-200',
                          'cursor-text'
                        )}
                        placeholder="SS"
                      />
                      <span className="text-2xl font-bold text-mtu-gray-400 dark:text-white/60">:</span>
                      <input
                        ref={minuteInputRef}
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        tabIndex={0}
                        autoComplete="off"
                        value={minuteInputText}
                        onFocus={(e) => {
                          setIsMinuteFocused(true);
                          e.target.select();
                        }}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          if (raw.length > 2) return;
                          setMinuteInputText(raw);
                          // Only commit when 2 valid digits are entered
                          if (raw.length === 2) {
                            const val = parseInt(raw, 10);
                            if (!isNaN(val) && val >= 0 && val <= 59) {
                              handleMinuteSelect(val);
                            }
                          }
                        }}
                        onBlur={() => {
                          setIsMinuteFocused(false);
                          if (minuteInputText === '') {
                            setSelectedMinute(null);
                            return;
                          }
                          const val = parseInt(minuteInputText, 10);
                          if (!isNaN(val) && val >= 0 && val <= 59) {
                            handleMinuteSelect(val);
                            setMinuteInputText(val.toString().padStart(2, '0'));
                          } else {
                            setMinuteInputText(selectedMinute !== null ? selectedMinute.toString().padStart(2, '0') : '');
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Tab') {
                            e.preventDefault();
                            const val = parseInt(minuteInputText, 10);
                            if (!isNaN(val) && val >= 0 && val <= 59) {
                              handleMinuteSelect(val);
                              setMinuteInputText(val.toString().padStart(2, '0'));
                            }
                            setIsOpen(false);
                            if (e.key === 'Tab' && onTabOut) {
                              setTimeout(() => onTabOut(), 0);
                            }
                          }
                        }}
                        className={cn(
                          'w-14 h-12 text-center text-2xl font-mono font-bold rounded-lg',
                          'bg-mtu-gray-100 dark:bg-white/5 border border-mtu-navy-200/30 dark:border-white/20',
                          'text-mtu-navy-900 dark:text-white',
                          'focus:border-mtu-orange-400 focus:ring-1 focus:ring-mtu-orange-400/20 focus:outline-none',
                          'transition-all duration-200',
                          'cursor-text'
                        )}
                        placeholder="DD"
                      />
                      {format === '12h' && (
                        <span className="ml-2 text-lg font-semibold text-mtu-gray-400 dark:text-white/60">
                          {isAM ? 'AM' : 'PM'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-2">
                      {format === '12h' ? '12 Saat Formatı' : '24 Saat Formatı'} — Manuel giriş yapabilirsiniz
                    </div>
                  </div>

                  {/* Clock Interface */}
                  <div className="relative mb-6">
                    <div className="w-64 h-64 mx-auto relative">
                      {/* Clock Face */}
                      <div className="w-full h-full rounded-full border-4 border-mtu-gray-200 dark:border-mtu-navy-700 relative bg-gradient-to-br from-mtu-gray-50 to-mtu-gray-100 dark:from-mtu-navy-800 dark:to-mtu-navy-900">

                        {/* Hour Markers */}
                        {Array.from({ length: 12 }, (_, i) => (
                          <div
                            key={i}
                            className="absolute w-full h-full flex items-start justify-center"
                            style={{ transform: `rotate(${i * 30}deg)` }}
                          >
                            <div className="w-1 h-4 bg-mtu-gray-400 dark:bg-mtu-gray-500 mt-2 rounded-full" />
                          </div>
                        ))}

                        {/* Hour Numbers - Dual ring for 24h mode */}
                        {availableHours.map((hour) => {
                          // For 24h: outer ring = 1-12, inner ring = 0 and 13-23
                          const isInnerRing = format === '24h' && (hour === 0 || hour > 12);
                          const normalizedHour = hour % 12 || 12; // 0→12, 13→1, 14→2...
                          const angle = (normalizedHour % 12) * 30 - 90;
                          const radius = isInnerRing ? 65 : 100;
                          const isSelected = selectedHour === hour;
                          const btnSize = isInnerRing ? 26 : 32; // px
                          const halfBtn = btnSize / 2;

                          return (
                            <motion.button
                              key={hour}
                              type="button"
                              onClick={() => handleHourSelect(hour)}
                              className={cn(
                                'absolute rounded-full flex items-center justify-center font-semibold transition-all duration-200',
                                'hover:bg-mtu-turquoise-100 dark:hover:bg-mtu-turquoise-900/50',
                                'focus:ring-2 focus:ring-mtu-turquoise-500/20 focus:outline-none',
                                isInnerRing ? 'w-[26px] h-[26px] text-xs' : 'w-8 h-8 text-sm',
                                isSelected
                                  ? 'bg-mtu-turquoise-500 text-white shadow-lg'
                                  : isInnerRing
                                    ? 'text-mtu-gray-500 dark:text-mtu-gray-400'
                                    : 'text-mtu-navy-900 dark:text-white'
                              )}
                              style={{
                                left: `calc(50% + ${Math.cos(angle * Math.PI / 180) * radius}px - ${halfBtn}px)`,
                                top: `calc(50% + ${Math.sin(angle * Math.PI / 180) * radius}px - ${halfBtn}px)`,
                              }}
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                            >
                              {hour}
                            </motion.button>
                          );
                        })}

                        {/* Clock Hands */}
                        <AnimatePresence>
                          {selectedHour !== null && (
                            <motion.div
                              className="absolute left-1/2 -translate-x-1/2 w-0.5 bg-mtu-turquoise-500 rounded-full"
                              style={{
                                bottom: '50%',
                                height: '30%',
                                transformOrigin: 'bottom center',
                              }}
                              initial={{ rotate: 0 }}
                              animate={{ rotate: hourAngle }}
                              exit={{ rotate: 0 }}
                              transition={{ duration: 0.3, ease: 'easeOut' }}
                            />
                          )}
                        </AnimatePresence>

                        <AnimatePresence>
                          {selectedMinute !== null && (
                            <motion.div
                              className="absolute left-1/2 -translate-x-1/2 w-0.5 bg-mtu-orange-500 rounded-full"
                              style={{
                                bottom: '50%',
                                height: '40%',
                                transformOrigin: 'bottom center',
                              }}
                              initial={{ rotate: 0 }}
                              animate={{ rotate: minuteAngle }}
                              exit={{ rotate: 0 }}
                              transition={{ duration: 0.3, ease: 'easeOut' }}
                            />
                          )}
                        </AnimatePresence>

                        {/* Center Dot */}
                        <div className="absolute top-1/2 left-1/2 w-3 h-3 bg-mtu-turquoise-500 rounded-full transform -translate-x-1/2 -translate-y-1/2 shadow-lg" />
                      </div>
                    </div>

                    {/* Legend */}
                    <div className="flex justify-center gap-4 mt-4 text-xs">
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-0.5 bg-mtu-turquoise-500 rounded-full" />
                        <span className="text-mtu-gray-600 dark:text-mtu-gray-400">Saat</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-0.5 bg-mtu-orange-500 rounded-full" />
                        <span className="text-mtu-gray-600 dark:text-mtu-gray-400">Dakika</span>
                      </div>
                    </div>
                  </div>

                  {/* Minute Selection */}
                  <div className="mb-6">
                    <div className="text-center text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200 mb-3">
                      Dakika Seçin
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {availableMinutes.map((minute) => (
                        <motion.button
                          key={minute}
                          type="button"
                          onClick={() => handleMinuteSelect(minute)}
                          className={cn(
                            'py-2 px-3 rounded-lg text-sm font-medium transition-all duration-200',
                            selectedMinute === minute
                              ? 'bg-mtu-orange-500 text-white shadow-md'
                              : 'bg-mtu-gray-100 dark:bg-mtu-navy-800 text-mtu-navy-900 dark:text-white hover:bg-mtu-orange-100 dark:hover:bg-mtu-orange-900/30'
                          )}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {minute.toString().padStart(2, '0')}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  {/* AM/PM Toggle for 12h format */}
                  {format === '12h' && (
                    <div className="flex gap-2 mb-6">
                      <motion.button
                        type="button"
                        onClick={() => handleAMPMToggle(true)}
                        className={cn(
                          'flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200',
                          isAM
                            ? 'bg-mtu-turquoise-500 text-white shadow-md'
                            : 'bg-mtu-gray-100 dark:bg-mtu-navy-800 text-mtu-navy-900 dark:text-white'
                        )}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        AM
                      </motion.button>
                      <motion.button
                        type="button"
                        onClick={() => handleAMPMToggle(false)}
                        className={cn(
                          'flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200',
                          !isAM
                            ? 'bg-mtu-turquoise-500 text-white shadow-md'
                            : 'bg-mtu-gray-100 dark:bg-mtu-navy-800 text-mtu-navy-900 dark:text-white'
                        )}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        PM
                      </motion.button>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex justify-between gap-3">
                    <motion.button
                      type="button"
                      onClick={handleClear}
                      className={cn(
                        'px-4 py-2 text-sm rounded-lg transition-all duration-200',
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
                        'px-6 py-2 text-sm font-medium rounded-lg transition-all duration-200',
                        'bg-mtu-turquoise-500 text-white',
                        'hover:bg-mtu-turquoise-600 shadow-lg',
                        'focus:ring-2 focus:ring-mtu-turquoise-500/20 focus:outline-none'
                      )}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Check className="w-4 h-4 inline mr-2" />
                      Tamam
                    </motion.button>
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

TimePicker.displayName = 'TimePicker';