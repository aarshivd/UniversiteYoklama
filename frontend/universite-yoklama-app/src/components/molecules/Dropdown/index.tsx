'use client';


import { useState, useRef, useEffect, useCallback, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, Search } from 'lucide-react';
import { cn } from '@/utils/cn';

import { GlassCard } from '../GlassCard';
import { Button } from '../../atoms/Button';
import { Input } from '../../atoms/Input';
import { Label } from '../../atoms/Label';
import { Icon } from '../../atoms/Icon';

export interface DropdownOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
  readonly icon?: React.ComponentType<{ className?: string }>;
  readonly group?: string;
}

export interface DropdownProps {
  readonly options: readonly DropdownOption[];
  readonly value?: string | string[];
  readonly onChange?: (value: string | string[]) => void;
  readonly placeholder?: string;
  readonly multiple?: boolean;
  readonly disabled?: boolean;
  readonly searchable?: boolean;
  readonly className?: string;
  readonly label?: string;
  readonly error?: string;
  readonly required?: boolean;
}

export const Dropdown = forwardRef<HTMLButtonElement, DropdownProps>(
  (
    {
      options,
      value,
      onChange,
      placeholder = 'Bir seçenek seçin...',
      multiple = false,
      disabled = false,
      searchable = false,
      className,
      label,
      error,
      required,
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
          ? `${selectedOptions.length} seçildi`
          : selectedOptions[0]?.label || placeholder;

    return (
      <div
        ref={containerRef}
        className={cn('relative w-full', className)}
      >
        {label && (
          <Label
            required={required}
            error={!!error}
            className="mb-2"
          >
            {label}
          </Label>
        )}

        <div className="relative">
          <Button
            ref={ref}
            variant="glass"
            size="md"
            onClick={() => !disabled && setIsOpen(!isOpen)}
            disabled={disabled}
            onKeyDown={handleKeyDown}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-invalid={error ? 'true' : undefined}
            fullWidth
            ripple={false}
            className={cn(
              'justify-between font-normal',
              error && 'border-red-500 focus:ring-red-500',
              isOpen && 'ring-2 ring-mtu-turquoise-500'
            )}
          >
            <span className={cn('truncate', selectedOptions.length === 0 && 'text-white/60')}>
              {displayText}
            </span>
            <Icon
              icon={ChevronDown}
              size="sm"
              className={cn('transition-transform', isOpen && 'rotate-180')}
              aria-hidden="true"
            />
          </Button>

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
                      <Input
                        ref={inputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Ara..."
                        variant="glass"
                        inputSize="sm"
                        leftIcon={Search}
                      />
                    </div>
                  )}

                  {Object.entries(groupedOptions).map(([group, groupOptions]) => (
                    <div key={group}>
                      {group !== 'default' && (
                        <div className="px-4 py-2 text-xs font-semibold text-mtu-gray-500 dark:text-mtu-gray-400 uppercase">
                          {group}
                        </div>
                      )}
                      {groupOptions.map((option) => {
                        const isSelected = selectedValues.includes(option.value);
                        return (
                          <Button
                            key={option.value}
                            variant="ghost"
                            size="sm"
                            onClick={() => !option.disabled && handleSelect(option.value)}
                            disabled={option.disabled}
                            fullWidth
                            ripple={false}
                            role="option"
                            aria-selected={isSelected}
                            className={cn(
                              'justify-start gap-3 px-4 py-2.5 rounded-none font-normal',
                              'hover:bg-white/10 focus:bg-white/10',
                              'text-white',
                              isSelected && 'bg-mtu-turquoise-500/10'
                            )}
                          >
                            {option.icon && (
                              <Icon
                                icon={option.icon}
                                size="sm"
                                color="turquoise"
                                aria-hidden="true"
                              />
                            )}
                            <span className="flex-1 text-left">
                              {option.label}
                            </span>
                            {isSelected && (
                              <Icon
                                icon={Check}
                                size="sm"
                                color="turquoise"
                                aria-hidden="true"
                              />
                            )}
                          </Button>
                        );
                      })}
                    </div>
                  ))}

                  {filteredOptions.length === 0 && (
                    <div className="px-4 py-8 text-center text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                      Seçenek bulunamadı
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

