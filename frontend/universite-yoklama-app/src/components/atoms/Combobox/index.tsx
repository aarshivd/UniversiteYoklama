'use client';


import React, { forwardRef, useState, useRef, useId, useMemo, useCallback, useEffect, useImperativeHandle } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva } from 'class-variance-authority';
import { ChevronDown, Check, Search, X, AlertCircle, Loader2, Plus, type LucideIcon } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/utils/cn';

export interface ComboboxOption {
  id: string | number;
  label: string;
  value: string | number;
  disabled?: boolean;
  description?: string;
  group?: string;
  icon?: React.ReactNode | LucideIcon;
  metadata?: Record<string, unknown>;
}

export interface ComboboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'> {
  options?: ComboboxOption[];
  value?: string | number;
  onChange?: (value: string | number | undefined) => void;
  onSearch?: (query: string) => void;
  onCreateOption?: (label: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  clearable?: boolean;
  creatable?: boolean;
  async?: boolean;
  loading?: boolean;
  variant?: 'default' | 'filled' | 'glass' | 'glass-light';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
  emptyMessage?: string;
  createOptionMessage?: string;
  maxHeight?: string;
}

const comboboxVariants = cva(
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
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export const Combobox = forwardRef<HTMLDivElement, ComboboxProps>(
  (
    {
      options = [],
      value,
      onChange,
      onSearch,
      onCreateOption,
      placeholder,
      searchPlaceholder,
      label,
      error,
      hint,
      disabled = false,
      clearable = true,
      creatable = false,
      async = false,
      loading = false,
      variant = 'default',
      size = 'md',
      className,
      id,
      emptyMessage,
      createOptionMessage,
      maxHeight = '240px'
    },
    forwardedRef
  ) => {
    const { t } = useTranslation();
    const finalPlaceholder = placeholder || t('components.combobox.placeholder');
    const finalSearchPlaceholder = searchPlaceholder || t('components.combobox.searchPlaceholder');
    const finalEmptyMessage = emptyMessage || t('components.combobox.noResults');
    const finalCreateOptionMessage = createOptionMessage || t('components.combobox.createOption');
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const [isSearching, setIsSearching] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const generatedId = useId();
    const comboboxId = id || generatedId;

    const selectedOption = options.find((opt) => opt.value === value);
    const hasError = !!error;

    // Forward ref to container
    useImperativeHandle(forwardedRef, () => containerRef.current as HTMLDivElement);

    // Filter options based on search query
    const filteredOptions = useMemo(() => {
      if (!searchQuery) return options;
      const query = searchQuery.toLowerCase();
      return options.filter(
        (opt) =>
          opt.label.toLowerCase().includes(query) ||
          opt.description?.toLowerCase().includes(query) ||
          String(opt.value).toLowerCase().includes(query)
      );
    }, [options, searchQuery]);

    // Group options
    const groupedOptions = useMemo(() => {
      const groups: Record<string, ComboboxOption[]> = {};
      filteredOptions.forEach((opt) => {
        const group = opt.group || 'results';
        if (!groups[group]) groups[group] = [];
        groups[group].push(opt);
      });
      return groups;
    }, [filteredOptions]);

    // Create option for creatable mode
    const canCreateOption = creatable && searchQuery && !filteredOptions.some(opt => opt.label.toLowerCase() === searchQuery.toLowerCase());

    // Debounced search for async mode
    useEffect(() => {
      if (!async || !onSearch) return;

      const timeoutId = setTimeout(() => {
        setIsSearching(true);
        onSearch(searchQuery);
        setIsSearching(false);
      }, 300);

      return () => clearTimeout(timeoutId);
    }, [searchQuery, async, onSearch]);

    const handleSelect = useCallback(
      (option: ComboboxOption) => {
        if (!option.disabled) {
          onChange?.(option.value);
          setIsOpen(false);
          setSearchQuery('');
          setHighlightedIndex(-1);
        }
      },
      [onChange]
    );

    const handleCreateOption = useCallback(() => {
      if (onCreateOption && searchQuery) {
        onCreateOption(searchQuery);
        setIsOpen(false);
        setSearchQuery('');
        setHighlightedIndex(-1);
      }
    }, [onCreateOption, searchQuery]);

    const handleClear = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange?.(undefined);
        setSearchQuery('');
        setHighlightedIndex(-1);
      },
      [onChange]
    );

    const handleOpen = useCallback(() => {
      if (!disabled) {
        setIsOpen(true);
        setTimeout(() => inputRef.current?.focus(), 50);
      }
    }, [disabled]);

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (!isOpen) return;

        const totalOptions = filteredOptions.length + (canCreateOption ? 1 : 0);

        switch (e.key) {
          case 'ArrowDown':
            e.preventDefault();
            setHighlightedIndex((prev) => (prev < totalOptions - 1 ? prev + 1 : 0));
            break;
          case 'ArrowUp':
            e.preventDefault();
            setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : totalOptions - 1));
            break;
          case 'Enter':
            e.preventDefault();
            if (highlightedIndex >= 0) {
              if (canCreateOption && highlightedIndex === filteredOptions.length) {
                handleCreateOption();
              } else if (filteredOptions[highlightedIndex]) {
                handleSelect(filteredOptions[highlightedIndex]);
              }
            }
            break;
          case 'Escape':
            setIsOpen(false);
            setSearchQuery('');
            setHighlightedIndex(-1);
            break;
        }
      },
      [isOpen, filteredOptions, canCreateOption, highlightedIndex, handleSelect, handleCreateOption]
    );

    const renderIcon = useCallback((icon: React.ReactNode | LucideIcon) => {
      if (!icon) return null;
      return typeof icon === 'function'
        ? React.createElement(icon as LucideIcon, { className: 'w-4 h-4 shrink-0' })
        : icon;
    }, []);

    const getGroupLabel = useCallback((group: string) => {
      switch (group) {
        case 'recent':
          return t('components.combobox.recentSearches');
        case 'favorites':
          return 'Favoriler';
        case 'results':
          return t('components.combobox.searchResults');
        default:
          return group;
      }
    }, [t]);

    return (
      <div className={cn('w-full space-y-2', className)} ref={containerRef}>
        {label && (
          <div className="flex items-center justify-between">
            <label
              htmlFor={comboboxId}
              className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200"
            >
              {label}
            </label>
            {async && isSearching && (
              <div className="flex items-center gap-1 text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Arıyor...</span>
              </div>
            )}
          </div>
        )}

        <div className="relative">
          {/* Trigger Button */}
          <motion.button
            type="button"
            disabled={disabled}
            onClick={handleOpen}
            className={cn(
              comboboxVariants({ variant: hasError ? 'default' : variant, size }),
              hasError && 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
            )}
            whileHover={!disabled ? { scale: 1.01 } : undefined}
            whileTap={!disabled ? { scale: 0.99 } : undefined}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            aria-invalid={hasError}
          >
            <div className="flex items-center gap-2 truncate">
              {selectedOption?.icon && renderIcon(selectedOption.icon)}
              <span className={cn(!selectedOption && 'text-mtu-gray-400 dark:text-mtu-gray-500')}>
                {selectedOption?.label || finalPlaceholder}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {clearable && selectedOption && (
                <motion.button
                  type="button"
                  onClick={handleClear}
                  title="Seçimi temizle"
                  aria-label="Seçimi temizle"
                  className="p-1 rounded-lg hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800 transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <X className="h-3 w-3 text-mtu-gray-400" />
                </motion.button>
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
          {(isOpen) && !hasError && (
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
                  onClick={() => {
                    setIsOpen(false);
                    setSearchQuery('');
                    setHighlightedIndex(-1);
                  }}
                />

                {/* Dropdown */}
                <motion.div
                  initial={{ opacity: 0, y: -12, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className={cn(
                    'absolute z-50 w-full mt-2',
                    'backdrop-blur-lg',
                    'bg-white/95 dark:bg-mtu-navy-900/95',
                    'border border-mtu-gray-200/50 dark:border-white/20',
                    'rounded-2xl shadow-2xl shadow-mtu-navy-500/10',
                    'overflow-hidden'
                  )}
                >
                  {/* Search Input */}
                  <div className="p-4 border-b border-mtu-gray-100 dark:border-mtu-navy-700">
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2">
                        {loading || isSearching ? (
                          <Loader2 className="w-4 h-4 animate-spin text-mtu-turquoise-500" />
                        ) : (
                          <Search className="w-4 h-4 text-mtu-gray-400" />
                        )}
                      </div>
                      <input
                        ref={inputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={finalSearchPlaceholder}
                        className={cn(
                          'w-full pl-10 pr-4 py-3',
                          'text-sm rounded-xl',
                          'bg-mtu-gray-50 dark:bg-mtu-navy-800',
                          'border border-mtu-gray-200 dark:border-mtu-navy-600',
                          'focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
                          'text-mtu-navy-900 dark:text-white',
                          'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
                          'transition-all duration-200'
                        )}
                        autoFocus
                      />
                    </div>
                  </div>

                  {/* Options List */}
                  <div
                    className="max-h-64 overflow-y-auto"
                    style={{ maxHeight }}
                  >
                    {loading || isSearching ? (
                      <div className="px-4 py-8 text-center">
                        <Loader2 className="w-6 h-6 animate-spin text-mtu-turquoise-500 mx-auto mb-2" />
                        <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                          {loading ? t('common.loading') : t('common.search')}
                        </p>
                      </div>
                    ) : filteredOptions.length === 0 && !canCreateOption ? (
                      <div className="px-4 py-8 text-center">
                        <Search className="w-8 h-8 text-mtu-gray-300 dark:text-mtu-gray-600 mx-auto mb-2" />
                        <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                          {finalEmptyMessage}
                        </p>
                      </div>
                    ) : (
                      <>
                        {Object.entries(groupedOptions).map(([group, groupOptions]) => (
                          <div key={group}>
                            {group !== 'results' && (
                              <div className="px-4 py-2 bg-mtu-gray-50/50 dark:bg-mtu-navy-800/50 border-b border-mtu-gray-100 dark:border-mtu-navy-700">
                                <h3 className="text-xs font-semibold text-mtu-gray-600 dark:text-mtu-gray-400 uppercase tracking-wide">
                                  {getGroupLabel(group)}
                                </h3>
                              </div>
                            )}

                            {groupOptions.map((option, _index) => {
                              const isSelected = option.value === value;
                              const isHighlighted = highlightedIndex === filteredOptions.indexOf(option);

                              return (
                                <motion.button
                                  key={option.id}
                                  type="button"
                                  disabled={option.disabled}
                                  onClick={() => handleSelect(option)}
                                  onMouseEnter={() => setHighlightedIndex(filteredOptions.indexOf(option))}
                                  className={cn(
                                    'w-full px-4 py-3 text-left',
                                    'flex items-center gap-3',
                                    'transition-all duration-200',
                                    'text-mtu-navy-900 dark:text-white',
                                    'hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-navy-800/50',
                                    'focus:bg-mtu-turquoise-50/50 dark:focus:bg-mtu-navy-800/50',
                                    option.disabled && 'opacity-50 cursor-not-allowed',
                                    isSelected && 'bg-mtu-turquoise-100/70 dark:bg-mtu-turquoise-900/30',
                                    isHighlighted && !isSelected && 'bg-mtu-gray-100 dark:bg-mtu-navy-800'
                                  )}
                                  whileHover={!option.disabled ? { x: 2 } : undefined}
                                >
                                  <div className="shrink-0">
                                    {option.icon ? renderIcon(option.icon) : (
                                      <div className="w-4 h-4 rounded border-2 border-mtu-gray-300 dark:border-mtu-gray-600" />
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <p className="text-sm font-medium truncate">
                                        {option.label}
                                      </p>
                                      {isSelected && (
                                        <motion.div
                                          initial={{ scale: 0 }}
                                          animate={{ scale: 1 }}
                                          className="w-4 h-4 rounded-full bg-mtu-turquoise-500 flex items-center justify-center"
                                        >
                                          <Check className="w-2.5 h-2.5 text-white" />
                                        </motion.div>
                                      )}
                                    </div>
                                    {option.description && (
                                      <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                                        {option.description}
                                      </p>
                                    )}
                                  </div>
                                </motion.button>
                              );
                            })}
                          </div>
                        ))}

                        {/* Create option */}
                        {canCreateOption && (
                          <motion.button
                            type="button"
                            onClick={handleCreateOption}
                            onMouseEnter={() => setHighlightedIndex(filteredOptions.length)}
                            className={cn(
                              'w-full px-4 py-3 text-left',
                              'flex items-center gap-3',
                              'transition-all duration-200',
                              'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
                              'hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-900/20',
                              'border-t border-mtu-gray-100 dark:border-mtu-navy-700',
                              highlightedIndex === filteredOptions.length && 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/20'
                            )}
                            whileHover={{ x: 2 }}
                          >
                            <Plus className="w-4 h-4 shrink-0" />
                            <span className="text-sm">
                              {finalCreateOptionMessage.replace('{label}', searchQuery)}
                            </span>
                          </motion.button>
                        )}
                      </>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="px-4 py-3 bg-mtu-gray-50/30 dark:bg-mtu-navy-800/30 border-t border-mtu-gray-100 dark:border-mtu-navy-700">
                    <div className="flex items-center justify-between text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                      <span>↑↓ ile gezinin, Enter ile seçin</span>
                      <span>ESC ile kapatın</span>
                    </div>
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

Combobox.displayName = 'Combobox';