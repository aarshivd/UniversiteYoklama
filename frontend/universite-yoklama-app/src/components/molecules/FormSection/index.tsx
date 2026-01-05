import React, { useState, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface FormSectionProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  className?: string;
  id?: string;
}

export function FormSection({
  title,
  description,
  icon,
  children,
  collapsible = false,
  defaultExpanded = true,
  className,
  id,
}: FormSectionProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const generatedId = useId();
  const sectionId = id || generatedId;
  const contentId = `${sectionId}-content`;
  const headerId = `${sectionId}-header`;

  const headerContent = (
    <div className="flex items-center gap-3 flex-1">
      {icon && (
        <div className="shrink-0 text-mtu-turquoise-600">
          {icon}
        </div>
      )}
      <div>
        <h3 className="text-base font-semibold text-mtu-navy-900 dark:text-white">
          {title}
        </h3>
        {description && (
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">
            {description}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className={cn(
      'rounded-xl border border-mtu-gray-200 dark:border-mtu-navy-700',
      'bg-white dark:bg-mtu-navy-900',
      'overflow-hidden',
      className
    )}>
      {/* Header */}
      {collapsible ? (
        <button
          type="button"
          id={headerId}
          className={cn(
            'w-full px-6 py-4',
            'flex items-center justify-between',
            'text-left',
            'hover:bg-mtu-gray-50 dark:hover:bg-mtu-navy-800/50 transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-inset focus:ring-mtu-turquoise-500',
            isExpanded && 'border-b border-mtu-gray-200 dark:border-mtu-navy-800'
          )}
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded ? 'true' : 'false'}
          aria-controls={contentId}
        >
          {headerContent}
          <motion.div
            animate={{ rotate: isExpanded ? 0 : -90 }}
            transition={{ duration: 0.2 }}
            className="text-mtu-gray-400 shrink-0 ml-2"
            aria-hidden="true"
          >
            <ChevronDown className="h-5 w-5" />
          </motion.div>
        </button>
      ) : (
        <div
          id={headerId}
          className={cn(
            'px-6 py-4',
            'border-b border-mtu-gray-200 dark:border-mtu-navy-800',
            'flex items-center justify-between'
          )}
        >
          {headerContent}
        </div>
      )}

      {/* Content */}
      <AnimatePresence initial={false}>
        {(!collapsible || isExpanded) && (
          <motion.div
            id={contentId}
            role={collapsible ? 'region' : undefined}
            aria-labelledby={collapsible ? headerId : undefined}
            initial={collapsible ? { height: 0, opacity: 0 } : false}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="p-6 space-y-4">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
