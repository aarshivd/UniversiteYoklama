'use client';

import React, { forwardRef, useState, useRef, useId, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { Clock, AlertCircle, Check, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface TimePickerProps extends VariantProps<typeof timePickerVariants> {
  value?: string; // "HH:mm" format
  onChange?: (time: string) => void;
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
          'bg-white/10 dark:bg-white/5',
          'border-white/20 dark:border-white/10',
          'text-white placeholder:text-white/60',
          'hover:bg-white/15 dark:hover:bg-white/10',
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
    const containerRef = useRef<HTMLDivElement>(null);
    const generatedId = useId();
    const pickerId = id || generatedId;
    const hasError = !!error;
    const hasValue = !!value;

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
        const time = formatTime(hour, selectedMinute);
        onChange?.(time);
        setIsOpen(false);
      }
    };

    const handleMinuteSelect = (minute: number) => {
      setSelectedMinute(minute);
      if (selectedHour !== null) {
        const time = formatTime(selectedHour, minute);
        onChange?.(time);
        setIsOpen(false);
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
      setIsOpen(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    // Calculate clock hand positions
    const hourAngle = selectedHour ? (selectedHour % 12) * 30 : 0;
    const minuteAngle = selectedMinute ? selectedMinute * 6 : 0;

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
            ref={ref}
            id={pickerId}
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen(!isOpen)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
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

          <AnimatePresence>
            {isOpen && (
              <>
                {/* Backdrop */}
                <motion.div
                  className="fixed inset-0 z-40"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsOpen(false)}
                />

                {/* Time Picker Modal */}
                <motion.div
                  initial={{ opacity: 0, y: -12, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className={cn(
                    'absolute z-50 mt-2 w-full min-w-[320px]',
                    'backdrop-blur-lg',
                    'bg-white/95 dark:bg-mtu-navy-900/95',
                    'border border-mtu-gray-200/50 dark:border-white/20',
                    'rounded-2xl shadow-2xl shadow-mtu-navy-500/10',
                    'p-6'
                  )}
                  role="dialog"
                  aria-modal="true"
                  aria-label="Saat seçici"
                >
                  {/* Digital Time Display */}
                  <div className="text-center mb-6">
                    <div className="text-3xl font-mono font-bold text-mtu-navy-900 dark:text-white mb-2">
                      {selectedHour !== null && selectedMinute !== null
                        ? `${selectedHour.toString().padStart(format === '12h' ? 1 : 2, '0')}:${selectedMinute.toString().padStart(2, '0')}${format === '12h' ? (isAM ? ' AM' : ' PM') : ''}`
                        : '--:--'
                      }
                    </div>
                    <div className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                      {format === '12h' ? '12 Saat Formatı' : '24 Saat Formatı'}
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

                        {/* Hour Numbers */}
                        {availableHours.map((hour) => {
                          const angle = ((hour - (format === '12h' ? 0 : 12)) % 12) * 30 - 90;
                          const isSelected = selectedHour === hour;
                          const radius = 100;

                          return (
                            <motion.button
                              key={hour}
                              type="button"
                              onClick={() => handleHourSelect(hour)}
                              className={cn(
                                'absolute w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-200',
                                'hover:bg-mtu-turquoise-100 dark:hover:bg-mtu-turquoise-900/50',
                                'focus:ring-2 focus:ring-mtu-turquoise-500/20 focus:outline-none',
                                isSelected
                                  ? 'bg-mtu-turquoise-500 text-white shadow-lg'
                                  : 'text-mtu-navy-900 dark:text-white'
                              )}
                              style={{
                                left: `calc(50% + ${Math.cos(angle * Math.PI / 180) * radius}px - 16px)`,
                                top: `calc(50% + ${Math.sin(angle * Math.PI / 180) * radius}px - 16px)`,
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
                              className="absolute top-1/2 left-1/2 origin-bottom w-0.5 bg-mtu-turquoise-500"
                              style={{
                                height: '35%',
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
                              className="absolute top-1/2 left-1/2 origin-bottom w-0.5 bg-mtu-orange-500"
                              style={{
                                height: '45%',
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
                    <div className="grid grid-cols-4 gap-2 max-h-32 overflow-y-auto">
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