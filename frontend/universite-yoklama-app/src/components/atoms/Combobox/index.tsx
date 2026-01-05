import { forwardRef, useState, useRef, useId, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, Search, X, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface ComboboxOption {
  value: string | number;
  label: string;
  disabled?: boolean;
  description?: string;
  group?: string;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  value?: string | number;
  onChange?: (value: string | number | undefined) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  clearable?: boolean;
  variant?: 'default' | 'filled' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
  emptyMessage?: string;
}

export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(
  (
    {
      options,
      value,
      onChange,
      placeholder = 'Seçiniz...',
      searchPlaceholder = 'Ara...',
      label,
      error,
      hint,
      disabled = false,
      clearable = true,
      variant = 'default',
      size = 'md',
      className,
      id,
      emptyMessage = 'Sonuç bulunamadı',
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const generatedId = useId();
    const comboboxId = id || generatedId;

    const selectedOption = options.find((opt) => opt.value === value);
    const hasError = !!error;

    // Filter options based on search query
    const filteredOptions = useMemo(() => {
      if (!searchQuery) return options;
      const query = searchQuery.toLowerCase();
      return options.filter(
        (opt) =>
          opt.label.toLowerCase().includes(query) ||
          opt.description?.toLowerCase().includes(query)
      );
    }, [options, searchQuery]);

    // Group options
    const groupedOptions = useMemo(() => {
      const groups: Record<string, ComboboxOption[]> = {};
      filteredOptions.forEach((opt) => {
        const group = opt.group || '';
        if (!groups[group]) groups[group] = [];
        groups[group].push(opt);
      });
      return groups;
    }, [filteredOptions]);

    const handleSelect = (option: ComboboxOption) => {
      if (!option.disabled) {
        onChange?.(option.value);
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    const handleClear = (e: React.MouseEvent) => {
      e.stopPropagation();
      onChange?.(undefined);
      setSearchQuery('');
    };

    const handleOpen = () => {
      if (!disabled) {
        setIsOpen(true);
        setTimeout(() => inputRef.current?.focus(), 50);
      }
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
        'dark:bg-mtu-navy-900 dark:border-mtu-navy-700',
        hasError && 'border-red-500'
      ),
      filled: cn(
        'bg-mtu-gray-100 border-transparent',
        'hover:bg-mtu-gray-200',
        'dark:bg-mtu-navy-800',
        hasError && 'bg-red-50'
      ),
      glass: cn('glass border-white/20', hasError && 'border-red-500/50'),
    };

    return (
      <div className={cn('w-full space-y-1.5', className)} ref={containerRef}>
        {label && (
          <label
            htmlFor={comboboxId}
            className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
          >
            {label}
          </label>
        )}

        <div className="relative">
          {/* Trigger Button */}
          <button
            type="button"
            disabled={disabled}
            onClick={handleOpen}
            className={cn(
              'w-full rounded-xl border',
              'flex items-center justify-between gap-2',
              'transition-all duration-200',
              'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/20 focus:border-mtu-turquoise-500',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              sizeClasses[size],
              variantClasses[variant],
              variant === 'glass' ? 'text-white' : 'text-mtu-navy-900 dark:text-white'
            )} 
            aria-expanded={isOpen ? 'true' : 'false'}
            aria-haspopup="listbox"
          >
            <span className={cn(!selectedOption && 'text-mtu-gray-400')}>
              {selectedOption?.label || placeholder}
            </span>
            <div className="flex items-center gap-1">
              {clearable && selectedOption && (
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear selection"
                  aria-label="Clear selection"
                  className="p-0.5 rounded hover:bg-mtu-gray-200 dark:hover:bg-mtu-navy-700 transition-colors"
                >
                  <X className="h-3.5 w-3.5 text-mtu-gray-400" />
                </button>
              )}
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-mtu-gray-400 transition-transform duration-200',
                  isOpen && 'rotate-180'
                )}
              />
            </div>
          </button>

          <AnimatePresence>
            {isOpen && (
              <>
                {/* Backdrop */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => {
                    setIsOpen(false);
                    setSearchQuery('');
                  }}
                />

                {/* Dropdown */}
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className={cn(
                    'absolute z-50 w-full mt-1',
                    'bg-white dark:bg-mtu-navy-900',
                    'border border-mtu-gray-200 dark:border-mtu-navy-700',
                    'rounded-xl shadow-xl',
                    'overflow-hidden'
                  )}
                >
                  {/* Search Input */}
                  <div className="p-2 border-b border-mtu-gray-200 dark:border-mtu-navy-700">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-mtu-gray-400" />
                      <input
                        ref={inputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={searchPlaceholder}
                        className={cn(
                          'w-full pl-9 pr-4 py-2',
                          'text-sm rounded-lg',
                          'bg-mtu-gray-100 dark:bg-mtu-navy-800',
                          'border-0 focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/20',
                          'text-mtu-navy-900 dark:text-white',
                          'placeholder:text-mtu-gray-400'
                        )}
                      />
                    </div>
                  </div>

                  {/* Options List */}
                  <div className="max-h-60 overflow-y-auto">
                    {filteredOptions.length === 0 ? (
                      <div className="px-4 py-8 text-center text-mtu-gray-500">
                        {emptyMessage}
                      </div>
                    ) : (
                      <select
                        className="w-full bg-transparent border-0 focus:ring-0 text-mtu-navy-900 dark:text-white"
                        size={Math.min(filteredOptions.length, 8) || 1}
                        value={value === undefined ? '' : value}
                        onChange={(e) => {
                          const selected = options.find(
                            (opt) => String(opt.value) === e.target.value
                          );
                          if (selected && !selected.disabled) {
                            handleSelect(selected);
                          }
                        }}
                        aria-label={label || placeholder}
                        disabled={disabled}
                      >
                        {Object.entries(groupedOptions).map(([group, groupOptions]) => (
                          <optgroup key={group || 'default'} label={group || undefined}>
                            {groupOptions.map((option) => (
                              <option
                                key={option.value}
                                value={option.value}
                                disabled={option.disabled}
                                title={option.description}
                              >
                                {option.label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    )}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {hasError && (
          <p className="text-sm text-red-500 flex items-center gap-1.5" role="alert">
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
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

Combobox.displayName = 'Combobox';
