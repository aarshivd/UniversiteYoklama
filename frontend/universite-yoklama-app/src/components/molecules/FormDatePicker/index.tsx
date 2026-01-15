'use client';

import React, { useState, forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock } from 'lucide-react';
import { cn } from '@/utils/cn';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, addDays, subWeeks, addWeeks, subMonths, addMonths, startOfYear, endOfYear } from 'date-fns';

import { DatePicker as AtomDatePicker, DateRangePicker as AtomDateRangePicker } from '../../atoms/DatePicker';
import { GlassCard } from '../GlassCard';
import { Button } from '../../atoms/Button';
import { FormField } from '../FormField';
import { Icon } from '../../atoms/Icon';

export interface DatePreset {
  label: string;
  value: Date | { start: Date; end: Date };
  type: 'single' | 'range';
}

export interface DatePickerProps {
  value?: Date | { start: Date; end: Date } | null;
  onChange?: (date: Date | { start: Date; end: Date } | null) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
  presets?: DatePreset[];
  showPresets?: boolean;
  range?: boolean;
  minDate?: Date;
  maxDate?: Date;
  className?: string;
  disabled?: boolean;
}

const defaultPresets: DatePreset[] = [
  {
    label: 'Today',
    value: new Date(),
    type: 'single',
  },
  {
    label: 'Yesterday',
    value: subDays(new Date(), 1),
    type: 'single',
  },
  {
    label: 'This Week',
    value: { start: startOfWeek(new Date()), end: endOfWeek(new Date()) },
    type: 'range',
  },
  {
    label: 'Last Week',
    value: { start: startOfWeek(subWeeks(new Date(), 1)), end: endOfWeek(subWeeks(new Date(), 1)) },
    type: 'range',
  },
  {
    label: 'This Month',
    value: { start: startOfMonth(new Date()), end: endOfMonth(new Date()) },
    type: 'range',
  },
  {
    label: 'Last Month',
    value: { start: startOfMonth(subMonths(new Date(), 1)), end: endOfMonth(subMonths(new Date(), 1)) },
    type: 'range',
  },
];

export const DatePicker = forwardRef<HTMLDivElement, DatePickerProps>(
  (
    {
      value,
      onChange,
      label,
      placeholder = 'Select date',
      error,
      required,
      presets = defaultPresets,
      showPresets = true,
      range = false,
      minDate,
      maxDate,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);

    const handlePresetSelect = (preset: DatePreset) => {
      onChange?.(preset.value);
      setIsOpen(false);
    };

    const displayValue = value
      ? range && 'start' in value && 'end' in value
        ? `${format(value.start, 'MMM dd, yyyy')} - ${format(value.end, 'MMM dd, yyyy')}`
        : value instanceof Date
          ? format(value, 'MMM dd, yyyy')
          : ''
      : placeholder;

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        <FormField label={label} error={error} required={required}>
          <div className="relative">
            <button
              type="button"
              onClick={() => !disabled && setIsOpen(!isOpen)}
              disabled={disabled}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-2.5',
                'backdrop-blur-md bg-white/10 dark:bg-black/20',
                'border border-white/20 dark:border-white/10 rounded-lg',
                'text-left text-sm text-gray-900 dark:text-white',
                'focus:outline-none focus:ring-2 focus:ring-turquoise-500',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                error && 'border-red-500'
              )}
              aria-label={label || 'Date picker'}
            >
              <Icon icon={Calendar} size="sm" className="text-turquoise-500 flex-shrink-0" />
              <span className={cn('flex-1 truncate', !value && 'text-gray-500')}>
                {displayValue}
              </span>
            </button>

            {isOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-full left-0 right-0 z-50 mt-2"
              >
                <GlassCard variant="strong" padding="md" className="w-full max-w-sm">
                  {showPresets && presets.length > 0 && (
                    <div className="mb-4 pb-4 border-b border-white/10">
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">
                        Quick Select
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {presets.map((preset) => (
                          <Button
                            key={preset.label}
                            variant="outline"
                            size="sm"
                            onClick={() => handlePresetSelect(preset)}
                            className="text-xs"
                          >
                            {preset.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {range ? (
                    <AtomDateRangePicker
                      startDate={value && 'start' in value ? value.start : undefined}
                      endDate={value && 'end' in value ? value.end : undefined}
                      onChange={(rangeValue) => {
                        if (rangeValue.start && rangeValue.end) {
                          onChange?.({ start: rangeValue.start, end: rangeValue.end });
                        } else if (rangeValue.start) {
                          onChange?.({ start: rangeValue.start, end: rangeValue.start });
                        } else {
                          onChange?.(null);
                        }
                      }}
                      minDate={minDate}
                      maxDate={maxDate}
                    />
                  ) : (
                    <AtomDatePicker
                      value={value instanceof Date ? value : undefined}
                      onChange={(date) => onChange?.(date ?? null)}
                      minDate={minDate}
                      maxDate={maxDate}
                    />
                  )}
                </GlassCard>
              </motion.div>
            )}
          </div>
        </FormField>
      </div>
    );
  }
);

DatePicker.displayName = 'DatePicker';

export default DatePicker;

