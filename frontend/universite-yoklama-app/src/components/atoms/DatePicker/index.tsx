import { forwardRef, useState, useRef, useId } from 'react';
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
} from 'date-fns';
import { tr } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface DatePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  variant?: 'default' | 'filled' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
}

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
      variant = 'default',
      size = 'md',
      className,
      id,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [viewDate, setViewDate] = useState(value || new Date());
    const containerRef = useRef<HTMLDivElement>(null);
    const generatedId = useId();
    const pickerId = id || generatedId;
    const hasError = !!error;

    const monthStart = startOfMonth(viewDate);
    const monthEnd = endOfMonth(viewDate);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

    const handleSelect = (date: Date) => {
      onChange?.(date);
      setIsOpen(false);
    };

    const handlePrevMonth = () => setViewDate(subMonths(viewDate, 1));
    const handleNextMonth = () => setViewDate(addMonths(viewDate, 1));

    const isDateDisabled = (date: Date) => {
      if (minDate && date < minDate) return true;
      if (maxDate && date > maxDate) return true;
      return false;
    };

    const sizeClasses = {
      sm: 'h-9 text-xs px-3',
      md: 'h-10 text-sm px-4',
      lg: 'h-11 text-base px-4',
    };

    const variantClasses = {
      default: cn(
        'bg-white border-mtu-gray-300',
        'hover:border-mtu-gray-400',
        'focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
        'dark:bg-mtu-navy-900 dark:border-mtu-navy-700',
        hasError && 'border-red-500'
      ),
      filled: cn(
        'bg-mtu-gray-100 border-transparent',
        'hover:bg-mtu-gray-200',
        'focus:bg-white focus:border-mtu-turquoise-500',
        'dark:bg-mtu-navy-800',
        hasError && 'bg-red-50'
      ),
      glass: cn('glass border-white/20', hasError && 'border-red-500/50'),
    };

    return (
      <div className={cn('w-full space-y-1.5', className)} ref={containerRef}>
        {label && (
          <label htmlFor={pickerId} className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
            {label}
          </label>
        )}

        <div className="relative">
          <button
            ref={ref}
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen(!isOpen)}
            className={cn(
              'w-full rounded-xl border',
              'flex items-center justify-between gap-2',
              'transition-all duration-200',
              'focus:outline-none',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              sizeClasses[size],
              variantClasses[variant],
              variant === 'glass' ? 'text-white' : 'text-mtu-navy-900 dark:text-white'
            )}
          >
            <span className={cn(!value && 'text-mtu-gray-400')}>
              {value ? format(value, 'dd MMMM yyyy', { locale: tr }) : placeholder}
            </span>
            <Calendar className="h-4 w-4 text-mtu-gray-400" />
          </button>

          <AnimatePresence>
            {isOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsOpen(false)}
                />

                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className={cn(
                    'absolute z-50 mt-1 w-full min-w-[280px]',
                    'bg-white dark:bg-mtu-navy-900',
                    'border border-mtu-gray-200 dark:border-mtu-navy-700',
                    'rounded-xl shadow-xl p-3'
                  )}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between mb-3 px-2">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      aria-label="Önceki ay"
                      className="p-1.5 rounded-lg hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800 transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <div className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                      {format(viewDate, 'MMMM yyyy', { locale: tr })}
                    </div>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      aria-label="Sonraki ay"
                      className="p-1.5 rounded-lg hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800 transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Weekdays */}
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {WEEKDAYS.map((day) => (
                      <div
                        key={day}
                        className="text-center text-xs font-medium text-mtu-gray-500 dark:text-mtu-gray-400 py-1"
                      >
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Days */}
                  <div className="grid grid-cols-7 gap-1">
                    {days.map((day, index) => {
                      const isSelected = value && isSameDay(day, value);
                      const isCurrentMonth = isSameMonth(day, viewDate);
                      const isDisabled = isDateDisabled(day);
                      const isTodayDate = isToday(day);

                      return (
                        <button
                          key={index}
                          type="button"
                          disabled={isDisabled || !isCurrentMonth}
                          onClick={() => handleSelect(day)}
                          className={cn(
                            'w-9 h-9 rounded-lg text-sm font-medium',
                            'transition-all duration-150',
                            'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/20',
                            isSelected
                              ? 'bg-mtu-turquoise-500 text-white'
                              : isTodayDate
                              ? 'bg-mtu-turquoise-100 text-mtu-turquoise-700 dark:bg-mtu-turquoise-900/50 dark:text-mtu-turquoise-300'
                              : isCurrentMonth
                              ? 'text-mtu-navy-900 dark:text-white hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800'
                              : 'text-mtu-gray-300 dark:text-mtu-gray-700',
                            (isDisabled || !isCurrentMonth) && 'opacity-40 cursor-not-allowed'
                          )}
                        >
                          {format(day, 'd')}
                        </button>
                      );
                    })}
                  </div>

                  {/* Today Button */}
                  <div className="mt-3 pt-3 border-t border-mtu-gray-200 dark:border-mtu-navy-700">
                    <button
                      type="button"
                      onClick={() => {
                        handleSelect(new Date());
                        setViewDate(new Date());
                      }}
                      className="w-full py-2 text-sm font-medium text-mtu-turquoise-600 hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-900/20 rounded-lg transition-colors"
                    >
                      Bugün
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {hasError && (
          <p className="text-sm text-red-500 flex items-center gap-1.5" role="alert">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        )}

        {!hasError && hint && (
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{hint}</p>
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
