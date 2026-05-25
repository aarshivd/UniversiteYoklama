import { getNow } from '@/utils/timeUtils';
'use client';


import { useState, forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { cn } from '@/utils/cn';
import { format, parse } from 'date-fns';

import { TimePicker as AtomTimePicker } from '../../atoms/TimePicker';
import { GlassCard } from '../GlassCard';
import { Button } from '../../atoms/Button';
import { FormField } from '../FormField';
import { Icon } from '../../atoms/Icon';

export interface TimePreset {
  label: string;
  value: string;
}

export interface TimePickerProps {
  value?: string;
  onChange?: (time: string) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
  presets?: TimePreset[];
  showPresets?: boolean;
  format?: '12h' | '24h';
  minTime?: string;
  maxTime?: string;
  className?: string;
  disabled?: boolean;
}

const defaultPresets: TimePreset[] = [
  { label: 'Morning (9:00)', value: '09:00' },
  { label: 'Noon (12:00)', value: '12:00' },
  { label: 'Afternoon (15:00)', value: '15:00' },
  { label: 'Evening (18:00)', value: '18:00' },
  { label: 'Night (21:00)', value: '21:00' },
];

export const TimePicker = forwardRef<HTMLDivElement, TimePickerProps>(
  (
    {
      value,
      onChange,
      label,
      placeholder = 'Select time',
      error,
      required,
      presets = defaultPresets,
      showPresets = true,
      format: timeFormat = '24h',
      minTime,
      maxTime,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [formatMode, setFormatMode] = useState<'12h' | '24h'>(timeFormat);

    const handlePresetSelect = (preset: TimePreset) => {
      onChange?.(preset.value);
      setIsOpen(false);
    };

    const displayValue = value
      ? timeFormat === '12h'
        ? format(parse(value, 'HH:mm', getNow()), 'hh:mm a')
        : value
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
              aria-label={label || 'Time picker'}
            >
              <Icon icon={Clock} size="sm" className="text-turquoise-500 flex-shrink-0" />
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
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/10">
                    {showPresets && presets.length > 0 && (
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                        Quick Select
                      </p>
                    )}
                    {timeFormat === '12h' && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant={formatMode === '12h' ? 'primary' : 'outline'}
                          size="xs"
                          onClick={() => setFormatMode('12h')}
                        >
                          12h
                        </Button>
                        <Button
                          variant={formatMode === '24h' ? 'primary' : 'outline'}
                          size="xs"
                          onClick={() => setFormatMode('24h')}
                        >
                          24h
                        </Button>
                      </div>
                    )}
                  </div>

                  {showPresets && presets.length > 0 && (
                    <div className="mb-4 pb-4 border-b border-white/10">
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

                  <AtomTimePicker
                    value={value}
                    onChange={onChange}
                    format={formatMode}
                    minTime={minTime}
                    maxTime={maxTime}
                  />
                </GlassCard>
              </motion.div>
            )}
          </div>
        </FormField>
      </div>
    );
  }
);

TimePicker.displayName = 'TimePicker';

export default TimePicker;


