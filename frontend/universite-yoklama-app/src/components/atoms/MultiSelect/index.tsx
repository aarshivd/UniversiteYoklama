import { forwardRef, useState, useRef, useMemo, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, Search, X, AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface MultiSelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
  group?: string;
  avatar?: string;
}

export interface MultiSelectProps {
  options: MultiSelectOption[];
  value?: (string | number)[];
  onChange?: (value: (string | number)[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  maxItems?: number;
  showSelectedChips?: boolean;
  variant?: 'default' | 'filled' | 'glass';
  className?: string;
  id?: string;
}

export const MultiSelect = forwardRef<HTMLButtonElement, MultiSelectProps>(
  (
    {
      options,
      value = [],
      onChange,
      placeholder = 'Seçiniz...',
      searchPlaceholder = 'Ara...',
      label,
      error,
      hint,
      disabled = false,
      maxItems,
      showSelectedChips = true,
      variant = 'default',
      className,
      id,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const generatedId = useId();
    const multiSelectId = id || generatedId;
    const hasError = !!error;

    const selectedOptions = options.filter((opt) => value.includes(opt.value));

    const filteredOptions = useMemo(() => {
      if (!searchQuery) return options;
      const query = searchQuery.toLowerCase();
      return options.filter((opt) =>
        opt.label.toLowerCase().includes(query)
      );
    }, [options, searchQuery]);

    // Group options
    const groupedOptions = useMemo(() => {
      const groups: Record<string, MultiSelectOption[]> = {};
      filteredOptions.forEach((opt) => {
        const group = opt.group || '';
        if (!groups[group]) groups[group] = [];
        groups[group].push(opt);
      });
      return groups;
    }, [filteredOptions]);

    const handleSelect = (option: MultiSelectOption) => {
      if (option.disabled) return;

      const isSelected = value.includes(option.value);
      let newValue: (string | number)[];

      if (isSelected) {
        newValue = value.filter((v) => v !== option.value);
      } else {
        if (maxItems && value.length >= maxItems) return;
        newValue = [...value, option.value];
      }

      onChange?.(newValue);
    };

    const handleRemove = (optionValue: string | number, e: React.MouseEvent) => {
      e.stopPropagation();
      onChange?.(value.filter((v) => v !== optionValue));
    };

    const handleClearAll = (e: React.MouseEvent) => {
      e.stopPropagation();
      onChange?.([]);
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
          <div className="flex items-center justify-between">
            <label htmlFor={multiSelectId} className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
              {label}
            </label>
            {maxItems && (
              <span className="text-xs text-mtu-gray-500">
                ({value.length}/{maxItems})
              </span>
            )}
          </div>
        )}

        <div className="relative">
          {/* Trigger */}
          <button
            ref={ref}
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen(!isOpen)}
            className={cn(
              'w-full min-h-[42px] rounded-xl border',
              'px-3 py-2',
              'flex flex-wrap items-center gap-1.5',
              'transition-all duration-200',
              'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/20 focus:border-mtu-turquoise-500',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'text-left',
              variantClasses[variant]
            )}
          >
            {/* Selected Chips */}
            {showSelectedChips && selectedOptions.length > 0 ? (
              <>
                {selectedOptions.slice(0, 3).map((opt) => (
                  <motion.span
                    key={opt.value}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    className={cn(
                      'inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium',
                      'bg-mtu-turquoise-100 text-mtu-turquoise-700',
                      'dark:bg-mtu-turquoise-900/50 dark:text-mtu-turquoise-300'
                    )}
                  >
                    {opt.avatar && (
                      <img src={opt.avatar} alt="" className="w-4 h-4 rounded-full" />
                    )}
                    {opt.label}
                    <button
                      type="button"
                      onClick={(e) => handleRemove(opt.value, e)}
                      className="ml-0.5 hover:text-mtu-turquoise-900"
                      aria-label={`Remove ${opt.label}`}
                      title={`Remove ${opt.label}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </motion.span>
                ))}
                {selectedOptions.length > 3 && (
                  <span className="text-xs text-mtu-gray-500">
                    +{selectedOptions.length - 3} daha
                  </span>
                )}
              </>
            ) : (
              <span className="text-mtu-gray-400">{placeholder}</span>
            )}

            {/* Clear & Chevron */}
            <div className="ml-auto flex items-center gap-1 shrink-0">
              {value.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="p-0.5 rounded hover:bg-mtu-gray-200 dark:hover:bg-mtu-navy-700"
                  aria-label="Tümünü temizle"
                  title="Tümünü temizle"
                >
                  <X className="h-4 w-4 text-mtu-gray-400" />
                </button>
              )}
              <ChevronDown className={cn(
                'h-4 w-4 text-mtu-gray-400 transition-transform',
                isOpen && 'rotate-180'
              )} />
            </div>
          </button>

          {/* Dropdown */}
          <AnimatePresence>
            {isOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => {
                    setIsOpen(false);
                    setSearchQuery('');
                  }}
                />

                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className={cn(
                    'absolute z-50 mt-1 w-full',
                    'bg-white dark:bg-mtu-navy-900',
                    'border border-mtu-gray-200 dark:border-mtu-navy-700',
                    'rounded-xl shadow-xl overflow-hidden'
                  )}
                >
                  {/* Search */}
                  <div className="p-2 border-b border-mtu-gray-200 dark:border-mtu-navy-700">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-mtu-gray-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={searchPlaceholder}
                        className={cn(
                          'w-full pl-9 pr-4 py-2 text-sm rounded-lg',
                          'bg-mtu-gray-100 dark:bg-mtu-navy-800',
                          'border-0 focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/20',
                          'text-mtu-navy-900 dark:text-white placeholder:text-mtu-gray-400'
                        )}
                        autoFocus
                      />
                    </div>
                  </div>

                  {/* Options */}
                  <div className="max-h-60 overflow-y-auto">
                    {filteredOptions.length === 0 ? (
                      <div className="px-4 py-8 text-center text-mtu-gray-500">
                        Sonuç bulunamadı
                      </div>
                    ) : (
                      Object.entries(groupedOptions).map(([group, groupOptions]) => (
                        <div key={group}>
                          {group && (
                            <div className="px-4 py-2 text-xs font-semibold text-mtu-gray-500 uppercase tracking-wide bg-mtu-gray-50 dark:bg-mtu-navy-800/50">
                              {group}
                            </div>
                          )}
                          {groupOptions.map((option) => {
                            const isSelected = value.includes(option.value);
                            const isDisabled =
                              option.disabled ||
                              (!isSelected && maxItems !== undefined && value.length >= maxItems);

                            return (
                              <button
                                key={option.value}
                                type="button"
                                disabled={isDisabled}
                                onClick={() => handleSelect(option)}
                                className={cn(
                                  'w-full px-4 py-2.5 text-left',
                                  'flex items-center gap-2',
                                  'transition-colors duration-150',
                                  isDisabled
                                    ? 'opacity-50 cursor-not-allowed'
                                    : 'hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-navy-800',
                                  isSelected && 'bg-mtu-turquoise-50 dark:bg-mtu-navy-800'
                                )}
                              >
                                <div className="flex items-center gap-2 flex-1">
                                  {/* Checkbox */}
                                  <div className={cn(
                                    'w-4 h-4 rounded border-2 flex items-center justify-center',
                                    isSelected
                                      ? 'bg-mtu-turquoise-500 border-mtu-turquoise-500'
                                      : 'border-mtu-gray-300 dark:border-mtu-navy-600'
                                  )}>
                                    {isSelected && (
                                      <Check className="h-3 w-3 text-white" />
                                    )}
                                  </div>

                                  {option.avatar && (
                                    <img src={option.avatar} alt="" className="w-6 h-6 rounded-full" />
                                  )}

                                  <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">
                                    {option.label}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Footer */}
                  {value.length > 0 && (
                    <div className="p-2 border-t border-mtu-gray-200 dark:border-mtu-navy-700 flex items-center justify-between">
                      <span className="text-xs text-mtu-gray-500">
                        {value.length} seçili
                      </span>
                      <button
                        type="button"
                        onClick={handleClearAll}
                        className="text-xs text-mtu-turquoise-600 hover:text-mtu-turquoise-700 font-medium"
                      >
                        Temizle
                      </button>
                    </div>
                  )}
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

MultiSelect.displayName = 'MultiSelect';
