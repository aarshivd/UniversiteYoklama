'use client';

import { forwardRef, useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Loader2, History, TrendingUp } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SearchSuggestion {
  id: string | number;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  type?: 'recent' | 'trending' | 'result';
}

export interface SearchInputProps {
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
  debounceMs?: number;
  minChars?: number;
  variant?: 'default' | 'filled' | 'glass' | 'hero';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value = '',
      onChange,
      onSearch,
      onSelect,
      suggestions = [],
      placeholder = 'Ara...',
      label,
      error,
      loading = false,
      disabled = false,
      showClearButton = true,
      debounceMs = 300,
      minChars = 2,
      variant = 'default',
      size = 'md',
      className,
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = useState(false);
    const [localValue, setLocalValue] = useState(value);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const containerRef = useRef<HTMLDivElement>(null);
    const debounceRef = useRef<number | null>(null);

    const showSuggestions =
      isFocused && localValue.length >= minChars && suggestions.length > 0;

    // Debounced search
    useEffect(() => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      debounceRef.current = setTimeout(() => {
        if (localValue.length >= minChars) {
          onSearch?.(localValue);
        }
      }, debounceMs);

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
    }, [onChange]);

    const handleSelect = useCallback(
      (suggestion: SearchSuggestion) => {
        setLocalValue(suggestion.label);
        onChange?.(suggestion.label);
        onSelect?.(suggestion);
        setIsFocused(false);
      },
      [onChange, onSelect]
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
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
            break;
        }
      },
      [showSuggestions, suggestions, highlightedIndex, handleSelect]
    );

    const sizeClasses = {
      sm: 'h-9 text-xs pl-9 pr-8',
      md: 'h-10 text-sm pl-10 pr-9',
      lg: 'h-12 text-base pl-11 pr-10',
      xl: 'h-14 text-lg pl-12 pr-11',
    };

    const iconSizeClasses = {
      sm: 'w-4 h-4 left-2.5',
      md: 'w-4 h-4 left-3',
      lg: 'w-5 h-5 left-3.5',
      xl: 'w-6 h-6 left-4',
    };

    const variantClasses = {
      default: cn(
        'bg-white border border-mtu-gray-300',
        'focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
        'dark:bg-mtu-navy-900 dark:border-mtu-navy-700'
      ),
      filled: cn(
        'bg-mtu-gray-100 border-transparent',
        'focus:bg-white focus:border-mtu-turquoise-500 focus:ring-2 focus:ring-mtu-turquoise-500/20',
        'dark:bg-mtu-navy-800'
      ),
      glass: cn(
        'glass border-white/20',
        'focus:border-mtu-turquoise-400 focus:ring-2 focus:ring-mtu-turquoise-400/20',
        'text-white placeholder:text-white/60'
      ),
      hero: cn(
        'bg-white/10 backdrop-blur-xl border border-white/20',
        'focus:bg-white/20 focus:border-white/40 focus:ring-2 focus:ring-white/20',
        'text-white placeholder:text-white/60',
        'shadow-2xl'
      ),
    };

    const getSuggestionIcon = (type?: string) => {
      switch (type) {
        case 'recent':
          return <History className="w-4 h-4 shrink-0 text-mtu-gray-400" />;
        case 'trending':
          return <TrendingUp className="w-4 h-4 shrink-0 text-mtu-orange-500" />;
        default:
          return <Search className="w-4 h-4 shrink-0 text-mtu-gray-400" />;
      }
    };

    return (
      <div className={cn('w-full space-y-1.5', className)} ref={containerRef}>
        {label && (
          <label className="block text-sm font-medium text-mtu-navy-900 dark:text-white">
            {label}
          </label>
        )}

        <div className="relative">
          {/* Search Icon */}
          <div
            className={cn(
              'absolute top-1/2 -translate-y-1/2 pointer-events-none',
              iconSizeClasses[size],
              variant === 'glass' || variant === 'hero'
                ? 'text-white/60'
                : 'text-mtu-gray-400'
            )}
          >
            {loading ? (
              <Loader2 className="w-full h-full animate-spin" />
            ) : (
              <Search className="w-full h-full" />
            )}
          </div>

          {/* Input */}
          <input
            ref={ref}
            type="text"
            value={localValue}
            onChange={handleChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className={cn(
              'w-full rounded-xl',
              'transition-all duration-200',
              'focus:outline-none',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              sizeClasses[size],
              variantClasses[variant]
            )}
          />

          {/* Clear Button */}
          {showClearButton && localValue && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Temizle"
              title="Temizle"
              className={cn(
                'absolute right-3 top-1/2 -translate-y-1/2',
                'p-1 rounded-full transition-colors',
                variant === 'glass' || variant === 'hero'
                  ? 'text-white/60 hover:text-white hover:bg-white/20'
                  : 'text-mtu-gray-400 hover:text-mtu-gray-600 hover:bg-mtu-gray-100'
              )}
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Suggestions Dropdown */}
          <AnimatePresence>
            {showSuggestions && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
                className={cn(
                  'absolute top-full left-0 right-0 mt-2 z-50',
                  'bg-white dark:bg-mtu-navy-900',
                  'border border-mtu-gray-200 dark:border-mtu-navy-700',
                  'rounded-xl shadow-xl overflow-hidden'
                )}
              >
                <div className="max-h-80 overflow-y-auto">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={suggestion.id}
                      type="button"
                      onClick={() => handleSelect(suggestion)}
                      onMouseEnter={() => setHighlightedIndex(index)}
                      className={cn(
                        'w-full px-4 py-3 text-left',
                        'flex items-center gap-3',
                        'transition-colors duration-150',
                        highlightedIndex === index
                          ? 'bg-mtu-turquoise-50 dark:bg-mtu-navy-800'
                          : 'hover:bg-mtu-gray-50 dark:hover:bg-mtu-navy-800'
                      )}
                    >
                      {suggestion.icon || getSuggestionIcon(suggestion.type)}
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
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {error && (
          <p className="text-xs text-red-500">{error}</p>
        )}
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
