'use client';


import { useState, useCallback, useMemo, forwardRef } from 'react';
import type { ComponentType, KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

import { SearchInput } from '../../atoms/SearchInput';
import { GlassCard } from '../GlassCard';
import { Icon } from '../../atoms/Icon';

export interface SearchSuggestion {
  id: string;
  label: string;
  description?: string;
  category?: string;
  icon?: ComponentType<{ className?: string }>;
}

export interface SearchBarProps {
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (query: string) => void;
  onSelect?: (suggestion: SearchSuggestion) => void;
  suggestions?: SearchSuggestion[];
  placeholder?: string;
  isLoading?: boolean;
  debounceMs?: number;
  className?: string;
  showSuggestions?: boolean;
  maxSuggestions?: number;
}

export const SearchBar = forwardRef<HTMLDivElement, SearchBarProps>(
  (
    {
      value = '',
      onChange,
      onSearch,
      onSelect,
      suggestions = [],
      placeholder = 'Search...',
      isLoading = false,
      debounceMs = 300,
      className,
      showSuggestions = true,
      maxSuggestions = 5,
      ...props
    },
    ref
  ) => {
    const [localValue, setLocalValue] = useState(value);
    const [isFocused, setIsFocused] = useState(false);
    const [debounceTimer, setDebounceTimer] = useState<number | null>(null);

    const filteredSuggestions = useMemo(() => {
      if (!localValue || !showSuggestions) return [];
      return suggestions
        .filter((s) =>
          s.label.toLowerCase().includes(localValue.toLowerCase()) ||
          s.description?.toLowerCase().includes(localValue.toLowerCase())
        )
        .slice(0, maxSuggestions);
    }, [localValue, suggestions, showSuggestions, maxSuggestions]);

    const handleChange = useCallback(
      (newValue: string) => {
        setLocalValue(newValue);
        onChange?.(newValue);

        if (debounceTimer) {
          clearTimeout(debounceTimer);
        }

        const timer = window.setTimeout(() => {
          onSearch?.(newValue);
        }, debounceMs);

        setDebounceTimer(timer);
      },
      [onChange, onSearch, debounceMs, debounceTimer]
    );

    const handleClear = useCallback(() => {
      setLocalValue('');
      onChange?.('');
      onSearch?.('');
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    }, [onChange, onSearch, debounceTimer]);

    const handleSelect = useCallback(
      (suggestion: SearchSuggestion) => {
        setLocalValue(suggestion.label);
        onSelect?.(suggestion);
        setIsFocused(false);
      },
      [onSelect]
    );

    const handleKeyDown = useCallback(
      (e: KeyboardEvent) => {
        if (e.key === 'Enter' && localValue) {
          onSearch?.(localValue);
          setIsFocused(false);
        } else if (e.key === 'Escape') {
          setIsFocused(false);
        }
      },
      [localValue, onSearch]
    );

    return (
      <div ref={ref} className={cn('relative w-full', className)} {...props}>
        <div className="relative">
          <SearchInput
            value={localValue}
            onChange={handleChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full"
            aria-label="Search"
            aria-expanded={isFocused && filteredSuggestions.length > 0}
            aria-controls="search-suggestions"
          />

          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
              >
                <Icon icon={Loader2} size="sm" className="animate-spin text-turquoise-500" />
              </motion.div>
            )}

            {localValue && !isLoading && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={handleClear}
                type="button"
                aria-label="Clear search"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 focus:outline-none focus:ring-2 focus:ring-turquoise-500 rounded"
              >
                <Icon icon={X} size="sm" />
              </motion.button>
            )}
          </div>
        </div>

        <AnimatePresence>
          {isFocused && filteredSuggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="absolute top-full left-0 right-0 z-50 mt-2"
              id="search-suggestions"
              role="listbox"
            >
              <GlassCard variant="strong" padding="none" className="max-h-64 overflow-y-auto">
                {filteredSuggestions.map((suggestion, index) => (
                  <motion.button
                    key={suggestion.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => handleSelect(suggestion)}
                    type="button"
                    role="option"
                    className="w-full text-left px-4 py-3 hover:bg-white/10 dark:hover:bg-black/20 transition-colors focus:outline-none focus:bg-white/10 dark:focus:bg-black/20 flex items-center gap-3"
                  >
                    {suggestion.icon && (
                      <Icon icon={suggestion.icon} size="sm" className="text-turquoise-500 flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {suggestion.label}
                      </p>
                      {suggestion.description && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {suggestion.description}
                        </p>
                      )}
                    </div>
                    {suggestion.category && (
                      <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0">
                        {suggestion.category}
                      </span>
                    )}
                  </motion.button>
                ))}
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

SearchBar.displayName = 'SearchBar';

export default SearchBar;

