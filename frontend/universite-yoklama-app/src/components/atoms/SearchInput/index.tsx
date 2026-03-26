'use client';


import React, { forwardRef, useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva } from 'class-variance-authority';
import { Search, X, Loader2, History, TrendingUp, Sparkles, AlertCircle, type LucideIcon } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/utils/cn';

export interface SearchSuggestion {
  id: string | number;
  label: string;
  description?: string;
  icon?: React.ReactNode | LucideIcon;
  type?: 'recent' | 'trending' | 'result';
  category?: string;
}

export interface SearchInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange' | 'onSelect'> {
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  onSelect?: (suggestion: SearchSuggestion) => void;
  suggestions?: SearchSuggestion[];
  placeholder?: string;
  label?: string;
  error?: string;
  loading?: boolean;
  disabled?: boolean;
  showClearButton?: boolean;
  showLiveIndicator?: boolean;
  debounceMs?: number;
  minChars?: number;
  variant?: 'default' | 'filled' | 'glass' | 'hero';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const searchInputVariants = cva(
  [
    'w-full rounded-xl',
    'flex items-center gap-2',
    'transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-0',
    'disabled:opacity-50 disabled:cursor-not-allowed',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-white border border-mtu-gray-300',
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
        hero: [
          'backdrop-blur-xl',
          'bg-white/10 border border-white/20',
          'text-white placeholder:text-white/60',
          'hover:bg-white/20 hover:border-white/40',
          'focus:bg-white/20 focus:border-white/40 focus:ring-white/20',
          'shadow-2xl shadow-mtu-navy-500/10',
        ].join(' '),
      },
      size: {
        sm: 'h-9 text-xs px-9',
        md: 'h-10 text-sm px-10',
        lg: 'h-12 text-base px-11',
        xl: 'h-14 text-lg px-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value = '',
      onChange,
      onSearch,
      onSelect,
      suggestions = [],
      placeholder,
      label,
      error,
      loading = false,
      disabled = false,
      showClearButton = true,
      showLiveIndicator = true,
      debounceMs = 300,
      minChars = 2,
      variant = 'default',
      size = 'md',
      className,
      ...props
    },
    ref
  ) => {
    const { t } = useTranslation();
    const finalPlaceholder = placeholder || t('components.searchInput.placeholder');
    const [isFocused, setIsFocused] = useState(false);
    const [localValue, setLocalValue] = useState(value);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const [isSearching, setIsSearching] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Update local value when prop changes
    useEffect(() => {
      setLocalValue(value);
    }, [value]);

    const showSuggestions = isFocused && localValue.length >= minChars && suggestions.length > 0;
    const hasError = !!error;

    // Group suggestions by category
    const groupedSuggestions = useMemo(() => {
      const groups: Record<string, SearchSuggestion[]> = {};
      suggestions.forEach((suggestion) => {
        const category = suggestion.category || suggestion.type || 'results';
        if (!groups[category]) groups[category] = [];
        groups[category].push(suggestion);
      });
      return groups;
    }, [suggestions]);

    // Debounced search with loading state
    useEffect(() => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      if (localValue.length >= minChars) {
        setIsSearching(true);

        debounceRef.current = setTimeout(async () => {
          try {
            await onSearch?.(localValue);
          } finally {
            setIsSearching(false);
          }
        }, debounceMs);
      } else {
        setIsSearching(false);
      }

      return () => {
        if (debounceRef.current) {
          clearTimeout(debounceRef.current);
        }
      };
    }, [localValue, minChars, debounceMs, onSearch]);

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;
        setLocalValue(newValue);
        onChange?.(newValue);
        setHighlightedIndex(-1);
      },
      [onChange]
    );

    const handleClear = useCallback(() => {
      setLocalValue('');
      onChange?.('');
      setHighlightedIndex(-1);
    }, [onChange]);

    const handleSelect = useCallback(
      (suggestion: SearchSuggestion) => {
        setLocalValue(suggestion.label);
        onChange?.(suggestion.label);
        onSelect?.(suggestion);
        setIsFocused(false);
        setHighlightedIndex(-1);
      },
      [onChange, onSelect]
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!showSuggestions) return;

        switch (e.key) {
          case 'ArrowDown':
            e.preventDefault();
            setHighlightedIndex((prev) =>
              prev < suggestions.length - 1 ? prev + 1 : 0
            );
            break;
          case 'ArrowUp':
            e.preventDefault();
            setHighlightedIndex((prev) =>
              prev > 0 ? prev - 1 : suggestions.length - 1
            );
            break;
          case 'Enter':
            e.preventDefault();
            if (highlightedIndex >= 0 && suggestions[highlightedIndex]) {
              handleSelect(suggestions[highlightedIndex]);
            }
            break;
          case 'Escape':
            setIsFocused(false);
            setHighlightedIndex(-1);
            break;
        }
      },
      [showSuggestions, suggestions, highlightedIndex, handleSelect]
    );

    const iconSizeClasses = {
      sm: 'w-4 h-4',
      md: 'w-4 h-4',
      lg: 'w-5 h-5',
      xl: 'w-6 h-6',
    };

    const getSuggestionIcon = (suggestion: SearchSuggestion) => {
      if (suggestion.icon) {
        return typeof suggestion.icon === 'function'
          ? React.createElement(suggestion.icon as LucideIcon, { className: 'w-4 h-4 shrink-0' })
          : suggestion.icon;
      }

      switch (suggestion.type) {
        case 'recent':
          return <History className="w-4 h-4 shrink-0 text-mtu-gray-400" />;
        case 'trending':
          return <TrendingUp className="w-4 h-4 shrink-0 text-mtu-orange-500" />;
        default:
          return <Search className="w-4 h-4 shrink-0 text-mtu-gray-400" />;
      }
    };

    const getCategoryLabel = (category: string) => {
      switch (category) {
        case 'recent':
          return t('components.searchInput.recentSearches');
        case 'trending':
          return 'Trend Olan';
        case 'results':
          return t('components.searchInput.searchResults');
        default:
          return category;
      }
    };

    return (
      <div className={cn('w-full space-y-1.5', className)} ref={containerRef}>
        {label && (
          <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
            {label}
          </label>
        )}

        <div className="relative">
          {/* Search Icon with Loading Animation */}
          <div className={cn(
            'absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10',
            variant === 'glass' || variant === 'hero' ? 'text-white/60' : 'text-mtu-gray-400'
          )}>
            <AnimatePresence mode="wait">
              {loading || isSearching ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0, rotate: -180 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  exit={{ opacity: 0, rotate: 180 }}
                  transition={{ duration: 0.2 }}
                >
                  <Loader2 className={cn(iconSizeClasses[size], 'animate-spin')} />
                </motion.div>
              ) : (
                <motion.div
                  key="search"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.2 }}
                >
                  <Search className={iconSizeClasses[size]} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Live Search Indicator */}
          {showLiveIndicator && isSearching && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="absolute right-12 top-1/2 -translate-y-1/2"
            >
              <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-mtu-turquoise-500/10 text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                <Sparkles className="w-3 h-3 animate-pulse" />
                <span className="text-xs font-medium">{t('common.search')}</span>
              </div>
            </motion.div>
          )}

          {/* Input */}
          <input
            ref={ref}
            type="text"
            value={localValue}
            onChange={handleChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
            onKeyDown={handleKeyDown}
            placeholder={finalPlaceholder}
            disabled={disabled}
            className={cn(
              searchInputVariants({ variant: hasError ? 'default' : variant, size }),
              hasError && 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
            )}
            {...(props as Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange' | 'onSelect'>)}
          />

          {/* Clear Button */}
          <AnimatePresence>
            {showClearButton && localValue && (
              <motion.button
                type="button"
                onClick={handleClear}
                aria-label={t('common.clear')}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className={cn(
                  'absolute right-3 top-1/2 -translate-y-1/2',
                  'p-1 rounded-full transition-all duration-200',
                  'hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-800',
                  variant === 'glass' || variant === 'hero'
                    ? 'text-white/60 hover:text-white hover:bg-white/20'
                    : 'text-mtu-gray-400 hover:text-mtu-gray-600'
                )}
              >
                <X className="w-4 h-4" />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Suggestions Dropdown */}
          <AnimatePresence>
            {showSuggestions && (
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.95 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className={cn(
                  'absolute top-full left-0 right-0 mt-2 z-50',
                  'backdrop-blur-lg',
                  'bg-white/95 dark:bg-mtu-navy-900/95',
                  'border border-mtu-gray-200/50 dark:border-white/20',
                  'rounded-2xl shadow-2xl shadow-mtu-navy-500/10',
                  'overflow-hidden'
                )}
              >
                <div className="max-h-80 overflow-y-auto">
                  {Object.entries(groupedSuggestions).map(([category, categorySuggestions]) => (
                    <div key={category}>
                      <div className="px-4 py-2 bg-mtu-gray-50/50 dark:bg-mtu-navy-800/50 border-b border-mtu-gray-100 dark:border-mtu-navy-700">
                        <h3 className="text-xs font-semibold text-mtu-gray-600 dark:text-mtu-gray-400 uppercase tracking-wide">
                          {getCategoryLabel(category)}
                        </h3>
                      </div>
                      {categorySuggestions.map((suggestion, _index) => {
                        const globalIndex = suggestions.findIndex(s => s.id === suggestion.id);
                        const isHighlighted = highlightedIndex === globalIndex;

                        return (
                          <motion.button
                            key={suggestion.id}
                            type="button"
                            onClick={() => handleSelect(suggestion)}
                            onMouseEnter={() => setHighlightedIndex(globalIndex)}
                            className={cn(
                              'w-full px-4 py-3 text-left',
                              'flex items-center gap-3',
                              'transition-all duration-200',
                              isHighlighted
                                ? 'bg-mtu-turquoise-100/70 dark:bg-mtu-turquoise-900/30'
                                : 'hover:bg-mtu-gray-50 dark:hover:bg-mtu-navy-800/50'
                            )}
                            whileHover={{ x: 2 }}
                          >
                            <div className="shrink-0">
                              {getSuggestionIcon(suggestion)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">
                                {suggestion.label}
                              </p>
                              {suggestion.description && (
                                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                                  {suggestion.description}
                                </p>
                              )}
                            </div>
                            {isHighlighted && (
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="w-2 h-2 rounded-full bg-mtu-turquoise-500"
                              />
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Footer */}
                <div className="px-4 py-3 bg-mtu-gray-50/30 dark:bg-mtu-navy-800/30 border-t border-mtu-gray-100 dark:border-mtu-navy-700">
                  <div className="flex items-center justify-between text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                    <span>↑↓ ile gezinin, Enter ile seçin</span>
                    <span>ESC ile kapatın</span>
                  </div>
                </div>
              </motion.div>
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
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';