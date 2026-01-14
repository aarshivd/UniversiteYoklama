'use client';

import React, { useState, useRef, useEffect, useCallback, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check } from 'lucide-react';
import cn from 'classnames';

import { GlassCard } from '../GlassCard';
import { Icon } from '../../atoms/Icon';
import { Button } from '../../atoms/Button';

export interface DropdownOption {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
  group?: string;
}

export interface DropdownProps {
  options: DropdownOption[];
  value?: string | string[];
  onChange?: (value: string | string[]) => void;
  placeholder?: string;
  multiple?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  className?: string;
  label?: string;
  error?: string;
  required?: boolean;
}

export const Dropdown = forwardRef<HTMLDivElement, DropdownProps>(
  (
    {
      options,
      value,
      onChange,
      placeholder = 'Select an option...',
      multiple = false,
      disabled = false,
      searchable = false,
      className,
      label,
      error,
      required,
      ...props
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const selectedValues = Array.isArray(value) ? value : value ? [value] : [];
    const selectedOptions = options.filter((opt) => selectedValues.includes(opt.value));

    const filteredOptions = searchable
      ? options.filter((opt) =>
          opt.label.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : options;

    const groupedOptions = filteredOptions.reduce(
      (acc, opt) => {
        const group = opt.group || 'default';
        if (!acc[group]) acc[group] = [];
        acc[group].push(opt);
        return acc;
      },
      {} as Record<string, DropdownOption[]>
    );

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (
          containerRef.current &&
          !containerRef.current.contains(event.target as Node)
        ) {
          setIsOpen(false);
          setSearchQuery('');
        }
      };

      if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
      }
    }, [isOpen]);

    useEffect(() => {
      if (isOpen && searchable && inputRef.current) {
        inputRef.current.focus();
      }
    }, [isOpen, searchable]);

    const handleSelect = useCallback(
      (optionValue: string) => {
        if (multiple) {
          const newValues = selectedValues.includes(optionValue)
            ? selectedValues.filter((v) => v !== optionValue)
            : [...selectedValues, optionValue];
          onChange?.(newValues);
        } else {
          onChange?.(optionValue);
          setIsOpen(false);
          setSearchQuery('');
        }
      },
      [multiple, selectedValues, onChange]
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
          setIsOpen(false);
          setSearchQuery('');
        }
      },
      []
    );

    const displayText =
      selectedOptions.length === 0
        ? placeholder
        : multiple
          ? `${selectedOptions.length} selected`
          : selectedOptions[0]?.label || placeholder;

    return (
      <div
        ref={containerRef}
        className={cn('relative w-full', className)}
        {...props}
      >
        {label && (
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {label}
            {required && <span className="text-gold-500 ml-1">*</span>}
          </label>
        )}

        <div className="relative">
          <button
            ref={ref as React.RefObject<HTMLButtonElement>}
            type="button"
            onClick={() => !disabled && setIsOpen(!isOpen)}
            disabled={disabled}
            onKeyDown={handleKeyDown}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-invalid={error ? 'true' : undefined}
            className={cn(
              'w-full flex items-center justify-between gap-2 px-4 py-2.5',
              'backdrop-blur-md bg-white/10 dark:bg-black/20',
              'border border-white/20 dark:border-white/10 rounded-lg',
              'text-left text-sm text-gray-900 dark:text-white',
              'focus:outline-none focus:ring-2 focus:ring-turquoise-500',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              error && 'border-red-500',
              isOpen && 'ring-2 ring-turquoise-500'
            )}
          >
            <span className={cn('truncate', selectedOptions.length === 0 && 'text-gray-500')}>
              {displayText}
            </span>
            <Icon
              icon={ChevronDown}
              size="sm"
              className={cn('transition-transform', isOpen && 'rotate-180')}
            />
          </button>

          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="absolute top-full left-0 right-0 z-50 mt-2"
                role="listbox"
              >
                <GlassCard variant="strong" padding="none" className="max-h-64 overflow-y-auto">
                  {searchable && (
                    <div className="p-2 border-b border-white/10">
                      <input
                        ref={inputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search..."
                        className="w-full px-3 py-2 bg-white/10 dark:bg-black/20 border border-white/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-turquoise-500"
                      />
                    </div>
                  )}

                  {Object.entries(groupedOptions).map(([group, groupOptions]) => (
                    <div key={group}>
                      {group !== 'default' && (
                        <div className="px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                          {group}
                        </div>
                      )}
                      {groupOptions.map((option) => {
                        const isSelected = selectedValues.includes(option.value);
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => !option.disabled && handleSelect(option.value)}
                            disabled={option.disabled}
                            role="option"
                            aria-selected={isSelected}
                            className={cn(
                              'w-full flex items-center gap-3 px-4 py-2.5',
                              'hover:bg-white/10 dark:hover:bg-black/20',
                              'focus:outline-none focus:bg-white/10 dark:focus:bg-black/20',
                              'transition-colors text-left',
                              option.disabled && 'opacity-50 cursor-not-allowed',
                              isSelected && 'bg-turquoise-500/10'
                            )}
                          >
                            {option.icon && (
                              <Icon icon={option.icon} size="sm" className="text-turquoise-500 flex-shrink-0" />
                            )}
                            <span className="flex-1 text-sm text-gray-900 dark:text-white">
                              {option.label}
                            </span>
                            {isSelected && (
                              <Icon icon={Check} size="sm" className="text-turquoise-500 flex-shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}

                  {filteredOptions.length === 0 && (
                    <div className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                      No options found
                    </div>
                  )}
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {error && (
          <p className="mt-1 text-sm text-red-500 dark:text-red-400" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Dropdown.displayName = 'Dropdown';

export default Dropdown;